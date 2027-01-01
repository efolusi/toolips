// The mail host of the test network that recorded-runs.mjs makes: a mail server that greets, answers EHLO and starts
// TLS, and a web server with an empty page. It takes no mail and sends none.
//
//   node scripts/test-network-host.mjs <certificate> <key>
//
// It listens on the ports of HOST_PORTS, prints "ready", and ends when its standard input closes.

import { readFileSync } from "node:fs";
import { createServer as createWebServer } from "node:http";
import { createServer } from "node:net";
import { TLSSocket } from "node:tls";
import { fileURLToPath } from "node:url";

/** The name the mail server greets with, and the name in its certificate (RFC 2606 keeps it for documentation). */
export const MAIL_NAME = "mail.example.com";
export const HOST_PORTS = { mail: [25, 587], web: [80] };

/** The longest line a client may send before the connection is closed. */
const MAX_LINE = 1000;

/** Answer the SMTP commands on `socket`. `tls` is the certificate and key; `secure` says that TLS has started. */
function converse(socket, tls, secure) {
  const say = (line) => socket.write(`${line}\r\n`);
  let waiting = "";
  socket.on("error", () => socket.destroy());
  const read = (chunk) => {
    waiting += chunk.toString("latin1");
    for (let end = waiting.indexOf("\n"); end >= 0; end = waiting.indexOf("\n")) {
      const word = waiting.slice(0, end).trim().split(" ")[0].toUpperCase();
      waiting = waiting.slice(end + 1);
      if (word === "EHLO") {
        say(`250-${MAIL_NAME}`);
        if (!secure) say("250-STARTTLS");
        say("250 8BITMIME");
      } else if (word === "STARTTLS" && !secure) {
        socket.removeListener("data", read);
        say("220 Ready to start TLS");
        converse(new TLSSocket(socket, { isServer: true, ...tls }), tls, true);
        return;
      } else if (word === "QUIT") {
        say("221 Bye");
        socket.end();
        return;
      } else if (word === "RSET" || word === "NOOP") say("250 OK");
      else say("502 This server takes no mail");
    }
    if (waiting.length > MAX_LINE) socket.destroy();
  };
  socket.on("data", read);
}

/** The mail server, not listening yet. */
export function mailServer(tls) {
  return createServer((socket) => {
    socket.write(`220 ${MAIL_NAME} ESMTP\r\n`);
    converse(socket, tls, false);
  });
}

async function main() {
  const [cert, key] = process.argv.slice(2);
  if (!cert || !key) {
    console.error("usage: node scripts/test-network-host.mjs <certificate> <key>");
    process.exit(2);
  }
  const tls = { cert: readFileSync(cert), key: readFileSync(key) };
  const servers = [
    ...HOST_PORTS.mail.map((port) => ({ port, server: mailServer(tls) })),
    ...HOST_PORTS.web.map((port) => ({ port, server: createWebServer((_request, response) => response.end()) })),
  ];
  for (const { port, server } of servers) {
    await new Promise((listening, failed) => {
      server.once("error", failed);
      server.listen(port, "0.0.0.0", () => listening(undefined));
    });
  }
  process.stdin.on("end", () => process.exit(0));
  process.stdin.resume();
  console.log("ready");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
