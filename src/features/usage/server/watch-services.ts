import { subscribe } from "node:diagnostics_channel";
import { didFail, isOurselves, serviceAt } from "../lib/names";

interface Sent { origin?: string | URL }
type Record = (kind: "service", name: string, more: { failed: boolean; ms: number }) => void;

/**
 * Counts each request our server really sends to an outside service. Node announces them itself, so answers
 * that Next.js had saved aren't counted, just as the service doesn't count them against our limit.
 */
export function watchServices(record: Record) {
  // Never named or counted: see directory-source.ts and isPrivate.
  const secret = [process.env.MIKVAH_SEARCH_URL, process.env.MIKVAH_DETAILS_URL].flatMap(url => { try { return [new URL(url!).hostname]; } catch { return []; } });
  const started = new WeakMap<object, number>();
  let warned = false;
  // What Node announces can change between versions, so a surprise here is noted once and goes no further.
  const listen = (event: string, read: (message: unknown) => void) => subscribe(`undici:request:${event}`, message => {
    try { read(message); } catch (error) {
      if (!warned) console.warn("[usage] couldn't read a request", event, error instanceof Error ? error.message : "");
      warned = true;
    }
  });
  const finish = (request: Sent, failed: boolean) => {
    const at = started.get(request);
    if (at === undefined) return;
    started.delete(request);
    const url = new URL(String(request.origin));
    if (secret.includes(url.hostname) || isOurselves(url, process.env.PORT, process.env.AUTH_URL ?? process.env.NEXTAUTH_URL)) return;
    const service = serviceAt(url.hostname);
    if (service) record("service", service, { failed, ms: performance.now() - at });
  };
  listen("create", message => { started.set((message as { request: Sent }).request, performance.now()); });
  listen("headers", message => {
    const { request, response } = message as { request: Sent; response: { statusCode: number; headers?: unknown } };
    finish(request, didFail(response.statusCode, response.headers));
  });
  listen("error", message => finish((message as { request: Sent }).request, true));
}
