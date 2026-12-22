// Minimal static file server for test fixtures — no new dependency, just
// Node's built-in http/fs. Exists so E2E tests that need a real http://
// origin (popup.js refuses to inject on file:// pages, and file:// iframes
// each get a unique opaque origin that would misrepresent true
// same-origin behavior) are self-contained: no manually-started server
// required to reproduce a test run.
const http = require("http");
const fs = require("fs");
const path = require("path");

const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };

function startStaticServer(rootDir, port) {
  const server = http.createServer((req, res) => {
    const reqPath = decodeURIComponent(req.url.split("?")[0]);
    const filePath = path.join(rootDir, reqPath === "/" ? "/index.html" : reqPath);
    if (!filePath.startsWith(rootDir)) { res.writeHead(403); res.end(); return; }
    fs.readFile(filePath, (err, data) => {
      if (err) { res.writeHead(404); res.end("Not found"); return; }
      res.writeHead(200, { "Content-Type": MIME[path.extname(filePath)] || "application/octet-stream" });
      res.end(data);
    });
  });
  return new Promise((resolve, reject) => {
    server.on("error", reject);
    server.listen(port, "127.0.0.1", () => resolve(server));
  });
}

module.exports = { startStaticServer };
