// Run behind a private TLS reverse proxy on the same host as an updated clamd.
import { createServer } from "node:http";
import { createConnection } from "node:net";
import { createHash } from "node:crypto";
import { authorized } from "../modules/security/monitor.mjs";
import { matches } from "../modules/security/media.mjs";
const secret = process.env.JETGO_SCAN_TOKEN?.trim();
if (!secret || secret.length < 32) throw Error("Missing scanner secret");
function scan(data) {
  return new Promise((resolve, reject) => {
    const socket = createConnection({ host: "127.0.0.1", port: 3310 });
    let output = "";
    const timer = setTimeout(
      () => socket.destroy(Error("Scanner timed out")),
      8000,
    );
    socket.on("connect", () => {
      socket.write("zINSTREAM\0");
      for (let i = 0; i < data.length; i += 65536) {
        const chunk = data.subarray(i, i + 65536),
          length = Buffer.alloc(4);
        length.writeUInt32BE(chunk.length);
        socket.write(length);
        socket.write(chunk);
      }
      socket.write(Buffer.alloc(4));
    });
    socket.on("data", (chunk) => {
      output += chunk.toString("utf8");
      if (output.includes("\0")) {
        resolve(output === "stream: OK\0");
        socket.destroy();
      } else if (output.length > 2048) socket.destroy();
    });
    socket.on("error", reject);
    socket.on("close", () => {
      clearTimeout(timer);
      reject(Error("No scanner verdict"));
    });
  });
}
let working = 0;
createServer(
  { requestTimeout: 12000, headersTimeout: 5000 },
  async (req, res) => {
    if (
      req.method !== "POST" ||
      req.url !== "/scan" ||
      !authorized(req.headers.authorization, secret)
    )
      return res.writeHead(403).end();
    if (working >= 3) return res.writeHead(503).end();
    working++;
    try {
      const mime = req.headers["content-type"],
        limit = (mime === "video/mp4" ? 20 : 5) * 1048576;
      const chunks = [];
      let count = 0;
      for await (const chunk of req) {
        count += chunk.length;
        if (count > limit) return res.writeHead(413).end();
        chunks.push(chunk);
      }
      const data = Buffer.concat(chunks);
      if (!matches(data, mime)) return res.writeHead(415).end();
      const clean = await scan(data);
      res.writeHead(200, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      });
      res.end(
        JSON.stringify({
          clean,
          mime,
          sha256: createHash("sha256").update(data).digest("hex"),
        }),
      );
    } catch {
      res.writeHead(503).end();
    } finally {
      working--;
    }
  },
).listen(9001, "127.0.0.1");
