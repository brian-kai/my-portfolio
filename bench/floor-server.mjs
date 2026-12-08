// The cost floor of a page that must carry a fresh CSP nonce, on this machine: a bare node:http
// server, no framework, sending a saved copy of a rendered page with a new nonce in place of the
// old one on every request. bench/http.mjs --floor starts it with the home page it captured.
//
//   node bench/floor-server.mjs <port> <saved page.html>
import http from "node:http";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";

const [port, page] = process.argv.slice(2);
const html = readFileSync(page, "utf8");
const savedNonce = html.match(/nonce="([^"]+)"/)[1];
const parts = html.split(savedNonce).map((part) => Buffer.from(part));

http
  .createServer((request, response) => {
    const nonce = Buffer.from(randomUUID()).toString("base64");
    const nonceBytes = Buffer.from(nonce);
    const chunks = [parts[0]];
    for (let i = 1; i < parts.length; i++) chunks.push(nonceBytes, parts[i]);
    const body = Buffer.concat(chunks);
    response.writeHead(200, {
      "content-type": "text/html; charset=utf-8",
      "content-length": body.length,
      "content-security-policy": `default-src 'self'; script-src 'self' 'nonce-${nonce}' 'strict-dynamic'; object-src 'none'`,
    });
    response.end(body);
  })
  .listen(Number(port), "127.0.0.1");
