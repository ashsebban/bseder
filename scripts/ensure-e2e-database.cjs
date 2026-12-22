const url = new URL(process.env.DATABASE_URL ?? "mysql://localhost/missing");
if (url.protocol !== "mysql:" || !["localhost", "127.0.0.1", "mysql"].includes(url.hostname) || !/^\/[a-zA-Z0-9_]+_e2e$/.test(url.pathname)) {
  throw new Error("E2E migrations and tests require a disposable local MySQL database named *_e2e.");
}
