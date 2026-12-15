const http = require("http");
const net = require("net");
const dns = require("dns");
const { WebSocketServer } = require("ws");

const PORT = process.env.PORT || 3000;
const UUID = (process.env.UUID || "706c43c5-87fe-4492-8dca-e427305d7807").replace(/-/g, "").toLowerCase();
const WS_PATH = process.env.WS_PATH || "/ws971";

const server = http.createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end("ok\n");
});
const wss = new WebSocketServer({ server, path: WS_PATH });

wss.on("connection", (ws) => {
  let target = null;
  let headerDone = false;
  ws.on("message", (data) => {
    const buf = Buffer.isBuffer(data) ? data : Buffer.from(data);
    if (headerDone) {
      if (target && !target.destroyed) target.write(buf);
      return;
    }
    try {
      if (buf.length < 18) return ws.close();
      const version = buf[0];
      const uuid = buf.subarray(1, 17).toString("hex");
      if (uuid !== UUID) return ws.close();
      let off = 17;
      const addonLen = buf[off++];
      off += addonLen;
      const cmd = buf[off++];
      if (cmd !== 1) return ws.close(); // TCP only
      const port = buf.readUInt16BE(off); off += 2;
      const addrType = buf[off++];
      let host;
      if (addrType === 1) { host = [...buf.subarray(off, off + 4)].join("."); off += 4; }
      else if (addrType === 2) { const len = buf[off++]; host = buf.subarray(off, off + len).toString(); off += len; }
      else if (addrType === 3) {
        const parts = [];
        for (let i = 0; i < 8; i++) parts.push(buf.readUInt16BE(off + i * 2).toString(16));
        host = parts.join(":"); off += 16;
      } else return ws.close();
      const payload = buf.subarray(off);
      headerDone = true;
      target = net.connect({port, host, family:4, lookup:(h,o,cb)=>{const r=new dns.Resolver();r.setServers(["1.1.1.1","8.8.8.8"]);r.resolve4(h,(e,a)=>e?cb(e):cb(null,a[0],4))}}, () => {
        ws.send(Buffer.from([version, 0]));
        if (payload.length) target.write(payload);
      });
      target.on("data", (chunk) => { if (ws.readyState === 1) ws.send(chunk); });
      target.on("error", () => ws.close());
      target.on("close", () => ws.close());
    } catch (e) { ws.close(); }
  });
  ws.on("close", () => { if (target) target.destroy(); });
  ws.on("error", () => { if (target) target.destroy(); });
});

server.listen(PORT, "0.0.0.0", () => console.log("listening", PORT));
