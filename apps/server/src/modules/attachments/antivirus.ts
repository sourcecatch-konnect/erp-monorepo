import { createConnection } from "node:net";
import { once } from "node:events";
import type { Readable } from "node:stream";

const DEFAULT_HOST = "clamav";
const DEFAULT_PORT = 3310;
const MAX_REPLY_BYTES = 4096;
const SCAN_TIMEOUT_MS = 120_000;

export class AntivirusUnavailableError extends Error {
  constructor(message = "Antivirus scanner is unavailable") {
    super(message);
    this.name = "AntivirusUnavailableError";
  }
}

/** Stream an object to clamd using its bounded INSTREAM TCP protocol. */
export const scanStream = async (
  input: Readable,
  host = process.env.CLAMAV_HOST || DEFAULT_HOST,
  port = Number(process.env.CLAMAV_PORT || DEFAULT_PORT),
): Promise<"CLEAN" | "INFECTED"> => {
  const socket = createConnection({ host, port });
  socket.setTimeout(SCAN_TIMEOUT_MS);

  let reply = Buffer.alloc(0);
  socket.on("data", (chunk: Buffer) => {
    if (reply.length + chunk.length > MAX_REPLY_BYTES) {
      socket.destroy(new AntivirusUnavailableError("Invalid scanner response"));
      return;
    }
    reply = Buffer.concat([reply, chunk]);
  });

  const socketError = new Promise<never>((_, reject) => {
    socket.once("error", (error) => reject(new AntivirusUnavailableError(error.message)));
    socket.once("timeout", () => {
      socket.destroy();
      reject(new AntivirusUnavailableError("Antivirus scan timed out"));
    });
  });

  try {
    await Promise.race([once(socket, "connect"), socketError]);
    await writeSocket(socket, Buffer.from("zINSTREAM\0"), socketError);

    for await (const value of input) {
      const chunk = Buffer.isBuffer(value) ? value : Buffer.from(value);
      if (chunk.length === 0) continue;
      const size = Buffer.allocUnsafe(4);
      size.writeUInt32BE(chunk.length);
      await writeSocket(socket, Buffer.concat([size, chunk]), socketError);
    }

    await writeSocket(socket, Buffer.alloc(4), socketError);
    socket.end();
    await Promise.race([once(socket, "close"), socketError]);

    const response = reply.toString("utf8").replaceAll("\0", "").trim();
    if (/FOUND(?:\s|$)/i.test(response)) return "INFECTED";
    if (/: OK$/.test(response) || response === "stream: OK") return "CLEAN";
    throw new AntivirusUnavailableError("Antivirus scanner returned an invalid result");
  } catch (error) {
    input.destroy();
    socket.destroy();
    if (error instanceof AntivirusUnavailableError) throw error;
    throw new AntivirusUnavailableError();
  }
};

const writeSocket = async (
  socket: ReturnType<typeof createConnection>,
  data: Buffer,
  socketError: Promise<never>,
): Promise<void> => {
  const didWrite = socket.write(data);
  if (!didWrite) await Promise.race([once(socket, "drain"), socketError]);
};
