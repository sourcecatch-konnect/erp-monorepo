import { randomUUID } from "node:crypto";
import type { CreateAttachmentInput } from "@skerp/validators/attachments";
import { db } from "../../../prisma/prisma.js";
import {
  AppError,
  BadRequestError,
  ConflictError,
  NotFoundError,
} from "../../lib/error.js";
import {
  deleteObject,
  getObjectStream,
  headObject,
  presignDownload,
  presignUpload,
} from "../../lib/s3.js";
import { AntivirusUnavailableError, scanStream } from "./antivirus.js";

const DEFAULT_MAX_SIZE = 10 * 1024 * 1024; // 10 MB
const DEFAULT_ALLOWED_MIME = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "application/pdf",
  // Voice notes. MediaRecorder gives webm/opus on Chrome and Firefox,
  // mp4/aac on Safari; ogg and mpeg cover older Android browsers.
  "audio/webm",
  "audio/ogg",
  "audio/mp4",
  "audio/mpeg",
];

const maxSizeBytes = (): number =>
  Number(process.env.ATTACHMENT_MAX_SIZE_BYTES || DEFAULT_MAX_SIZE);

const allowedMimes = (): string[] => {
  const raw = process.env.ATTACHMENT_ALLOWED_MIME;
  if (!raw) return DEFAULT_ALLOWED_MIME;
  return raw
    .split(",")
    .map((m) => m.trim().toLowerCase())
    .filter(Boolean);
};

const sanitizeName = (name: string): string =>
  name.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(0, 200);

const buildKey = (input: CreateAttachmentInput): string =>
  `attachments/${sanitizeName(input.entityType)}/${sanitizeName(
    input.entityId,
  )}/${randomUUID()}-${sanitizeName(input.originalName)}`;

/** Per-call override of the env-wide size and type limits. */
export type AttachmentLimits = {
  maxBytes?: number;
  mimes?: readonly string[];
};

/**
 * Validate the request, create the PENDING row, and return a presigned PUT URL.
 * The browser uploads straight to S3 — bytes never pass through this server.
 */
export const createAttachment = async (
  input: CreateAttachmentInput,
  userId: string,
  limits: AttachmentLimits = {},
  branchId: string | null = null,
) => {
  const maxBytes = limits.maxBytes ?? maxSizeBytes();
  if (input.sizeBytes > maxBytes) {
    throw new BadRequestError(
      `File exceeds the ${maxBytes} byte limit`,
      "FILE_TOO_LARGE",
    );
  }
  if (!(limits.mimes ?? allowedMimes()).includes(input.mime.toLowerCase())) {
    throw new BadRequestError(
      `File type "${input.mime}" is not allowed`,
      "MIME_NOT_ALLOWED",
    );
  }

  const s3Key = buildKey(input);

  const attachment = await db.attachment.create({
    data: {
      entityType: input.entityType,
      entityId: input.entityId,
      branchId,
      s3Key,
      originalName: input.originalName,
      mime: input.mime,
      sizeBytes: input.sizeBytes,
      uploadedBy: userId,
    },
  });

  const uploadUrl = await presignUpload(s3Key, input.mime);

  return { attachment, uploadUrl };
};

/**
 * Confirm the browser PUT landed, validate its stored metadata, and scan its bytes. The file remains unavailable unless the scanner returns CLEAN. */
export const completeUpload = async (id: string) => {
  const attachment = await db.attachment.findFirst({
    where: { id, deletedAt: null },
  });
  if (!attachment) throw new NotFoundError("Attachment not found");

  // Confirm the object actually landed in S3 (throws if missing).
  const head = await headObject(attachment.s3Key).catch(() => null);
  if (!head) {
    throw new BadRequestError(
      "Uploaded object not found in storage",
      "UPLOAD_NOT_FOUND",
    );
  }

  const maxBytes = maxSizeBytes();
  const actualMime = head.contentType?.split(";")[0]?.trim().toLowerCase();
  const allowed = allowedMimes();
  if (head.size > maxBytes || (actualMime && !allowed.includes(actualMime))) {
    await deleteObject(attachment.s3Key).catch(() => undefined);
    await db.attachment.update({
      where: { id },
      data: {
        uploaded: true,
        sizeBytes: head.size,
        antivirusStatus: "FAILED",
        scanError:
          head.size > maxBytes
            ? "Uploaded file exceeds the configured size limit"
            : "Uploaded file type does not match an allowed type",
      },
    });
    throw new BadRequestError(
      "Uploaded file failed storage validation",
      "UPLOAD_VALIDATION_FAILED",
    );
  }

  const uploaded = await db.attachment.update({
    where: { id },
    data: {
      uploaded: true,
      sizeBytes: head.size || attachment.sizeBytes,
      antivirusStatus: "PENDING",
      scanError: null,
    },
  });

  try {
    const result = await scanStream(await getObjectStream(attachment.s3Key));
    if (result === "INFECTED") {
      await db.attachment.update({
        where: { id },
        data: { antivirusStatus: "INFECTED", scanError: "Malware detected" },
      });
      await deleteObject(attachment.s3Key).catch(() => undefined);
      throw new ConflictError(
        "Uploaded file failed the malware scan",
        "ATTACHMENT_INFECTED",
      );
    }

    return db.attachment.update({
      where: { id },
      data: { antivirusStatus: "CLEAN", scanError: null },
    });
  } catch (error) {
    if (error instanceof ConflictError) throw error;
    const message =
      error instanceof AntivirusUnavailableError
        ? "Antivirus scanner is unavailable; file remains quarantined"
        : "Antivirus scan could not be completed; file remains quarantined";
    await db.attachment.update({
      where: { id: uploaded.id },
      data: { antivirusStatus: "PENDING", scanError: message },
    });
    throw new AppError(message, 503, "ANTIVIRUS_UNAVAILABLE");
  }
};

export const listByEntity = (entityType: string, entityId: string) =>
  db.attachment.findMany({
    where: { entityType, entityId, deletedAt: null },
    orderBy: { uploadedAt: "desc" },
  });

export const getAttachment = async (id: string) => {
  const attachment = await db.attachment.findFirst({
    where: { id, deletedAt: null },
  });
  if (!attachment) throw new NotFoundError("Attachment not found");
  return attachment;
};

/** Presigned GET URL — refused unless the file passed the antivirus scan. */
export const getDownloadUrl = async (id: string): Promise<string> => {
  const attachment = await getAttachment(id);
  if (attachment.antivirusStatus !== "CLEAN") {
    throw new ConflictError(
      `File is not available for download (status: ${attachment.antivirusStatus})`,
      "ATTACHMENT_NOT_CLEAN",
    );
  }
  return presignDownload(attachment.s3Key, attachment.originalName);
};

/** Soft-delete the row and remove the underlying S3 object. */
export const removeAttachment = async (id: string) => {
  const attachment = await getAttachment(id);

  await deleteObject(attachment.s3Key).catch((error) => {
    console.error(
      "[attachments] Failed to delete S3 object:",
      attachment.s3Key,
      error,
    );
  });

  await db.attachment.update({
    where: { id },
    data: { deletedAt: new Date() },
  });
};
