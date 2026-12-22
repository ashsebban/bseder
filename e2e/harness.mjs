// Starts the production build of the app for the browser tests in this folder.
//
// The app runs on plain HTTP behind a small HTTPS wrapper, because in production mode it only
// accepts the login cookie over HTTPS. The wrapper also plays the part of Railway's edge: it
// sets X-Real-IP (the visitor's address) from the test's own `x-test-ip` header, so a test can
// act as visitors at different addresses.
import { spawn, execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { createServer as createHttpsServer } from "node:https";
import { request as httpRequest } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { connect } from "node:net";
import { PrismaClient } from "@prisma/client";

const APP_PORT = Number(process.env.E2E_APP_PORT ?? 3130);
const HTTPS_PORT = Number(process.env.E2E_HTTPS_PORT ?? 3443);
export const BASE = `https://localhost:${HTTPS_PORT}`;
export const DEFAULT_IP = "198.51.100.10";

// These tests delete every user. Refuse any database whose name doesn't say it is a test one.
export function testDatabaseUrl() {
  const url = process.env.E2E_DATABASE_URL;
  if (!url) throw new Error("Set E2E_DATABASE_URL to a throwaway MySQL database, e.g. mysql://u:p@localhost:3306/bseder_test");
  const name = new URL(url).pathname.slice(1);
  if (!/test/i.test(name)) throw new Error(`Refusing to run: database "${name}" does not have "test" in its name, and these tests delete all users.`);
  return url;
}

export async function startApp() {
  const databaseUrl = testDatabaseUrl();
  // An app left running from an earlier run would answer instead of this build, so the
  // tests would check old code without saying so. Refuse instead.
  const leftover = await new Promise((resolve) => {
    const socket = connect(APP_PORT, "127.0.0.1", () => { socket.destroy(); resolve(true); });
    socket.on("error", () => resolve(false));
  });
  if (leftover) throw new Error(`Something is already running on port ${APP_PORT}. Stop it (e.g. an app left from an earlier test run) and try again.`);
  const dir = mkdtempSync(join(tmpdir(), "bseder-e2e-"));
  execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", join(dir, "key.pem"), "-out", join(dir, "cert.pem"), "-days", "1", "-subj", "/CN=localhost"], { stdio: "ignore" });

  const proxy = createHttpsServer({ key: readFileSync(join(dir, "key.pem")), cert: readFileSync(join(dir, "cert.pem")) }, (req, res) => {
    const headers = { ...req.headers, "x-real-ip": req.headers["x-test-ip"] || DEFAULT_IP, "x-forwarded-proto": "https" };
    delete headers["x-test-ip"];
    const upstream = httpRequest({ host: "127.0.0.1", port: APP_PORT, path: req.url, method: req.method, headers }, (r) => {
      res.writeHead(r.statusCode ?? 502, r.headers);
      r.pipe(res);
    });
    upstream.on("error", () => { res.writeHead(502); res.end(); });
    req.pipe(upstream);
  });
  await new Promise((resolve) => proxy.listen(HTTPS_PORT, resolve));

  const app = spawn("npx", ["--no-install", "next", "start", "-p", String(APP_PORT)], {
    env: {
      ...process.env,
      NODE_ENV: "production",
      NEXT_DIST_DIR: ".next-prod",
      DATABASE_URL: databaseUrl,
      AUTH_SECRET: "e2e-only-secret-not-used-anywhere-else",
      AUTH_URL: BASE,
      NEXTAUTH_URL: BASE,
      AUTH_TRUST_HOST: "true",
    },
    stdio: ["ignore", "pipe", "pipe"],
    detached: true,
  });
  let log = "";
  app.stdout.on("data", (d) => { log += d; });
  app.stderr.on("data", (d) => { log += d; });

  for (let i = 0; ; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${APP_PORT}/api/health`);
      if (res.ok) break;
    } catch {}
    if (i > 120) throw new Error(`The app did not start. Did you run "npm run build" first?\n${log}`);
    await new Promise((r) => setTimeout(r, 500));
  }

  const db = new PrismaClient({ datasources: { db: { url: databaseUrl } } });
  return {
    db,
    async stop() {
      await db.$disconnect();
      try { process.kill(-app.pid); } catch {}
      await new Promise((resolve) => proxy.close(resolve));
    },
  };
}

// The id Next.js gave a server action in this build, so a test can call it the way a browser can.
export function serverActionId(name) {
  const manifest = JSON.parse(readFileSync(".next-prod/server/server-reference-manifest.json", "utf8"));
  for (const [id, entry] of Object.entries(manifest.node ?? {})) if (entry.exportedName === name) return id;
  throw new Error(`No server action named ${name} in this build`);
}
