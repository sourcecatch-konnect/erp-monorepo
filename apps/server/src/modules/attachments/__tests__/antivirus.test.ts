import { createServer, type Server } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { AntivirusUnavailableError, scanStream } from "../antivirus.js";
import { Readable } from "node:stream";

const servers: Server[] = [];

const mockClamd = async (reply: string) => {
  const server = createServer((socket) => {
    let payload = Buffer.alloc(0);
    socket.on("data", (chunk) => {
      payload = Buffer.concat([payload, chunk]);
      const commandEnd = payload.indexOf(0);
      if (commandEnd < 0 || payload.subarray(0, commandEnd).toString() !== "zINSTREAM") {
        return;
      }

      let offset = commandEnd + 1;
      while (payload.length >= offset + 4) {
        const size = payload.readUInt32BE(offset);
        offset += 4;
        if (size === 0) {
          socket.end(Buffer.from(`${reply}\0`));
          return;
        }
        if (payload.length < offset + size) return;
        offset += size;
      }
    });
  });
  servers.push(server);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("No test port");
  return address.port;
};

afterEach(async () => {
  await Promise.all(
    servers.splice(0).map(
      (server) => new Promise<void>((resolve) => server.close(() => resolve())),
    ),
  );
});

describe("ClamAV INSTREAM integration", () => {
  it("accepts a clean result after streaming file bytes", async () => {
    const port = await mockClamd("stream: OK");
    await expect(
      scanStream(Readable.from([Buffer.from("safe"), Buffer.from(" file")]), "127.0.0.1", port),
    ).resolves.toBe("CLEAN");
  });

  it("reports malware as infected", async () => {
    const port = await mockClamd("stream: Eicar-Test-Signature FOUND");
    await expect(
      scanStream(Readable.from([Buffer.from("test")]), "127.0.0.1", port),
    ).resolves.toBe("INFECTED");
  });

  it("fails closed when the scanner is unreachable", async () => {
    await expect(
      scanStream(Readable.from([Buffer.from("test")]), "127.0.0.1", 1),
    ).rejects.toBeInstanceOf(AntivirusUnavailableError);
  });
});
