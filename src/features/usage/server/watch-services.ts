import { subscribe } from "node:diagnostics_channel";
import { didFail, isOurselves, serviceAt } from "../lib/names";
import { count } from "./counter";

interface Sent { origin?: string | URL }
interface Answer { statusCode: number; headers?: (Buffer | string)[] }

/**
 * Counts each request our server really sends to an outside service. Node announces them itself, so answers
 * that Next.js had saved aren't counted, just as the service doesn't count them against our limit.
 */
export function watchServices() {
  // Never named or counted: see directory-source.ts and isPrivate.
  const secret = [process.env.MIKVAH_SEARCH_URL, process.env.MIKVAH_DETAILS_URL].flatMap(url => { try { return [new URL(url!).hostname]; } catch { return []; } });
  const started = new WeakMap<object, number>();
  const finish = (request: Sent, failed: boolean) => {
    const at = started.get(request);
    if (at === undefined) return;
    started.delete(request);
    let url: URL;
    try { url = new URL(String(request.origin)); } catch { return; }
    if (secret.includes(url.hostname) || isOurselves(url, process.env.PORT, process.env.AUTH_URL ?? process.env.NEXTAUTH_URL)) return;
    const service = serviceAt(url.hostname);
    if (service) count("service", service, { failed, ms: performance.now() - at });
  };
  subscribe("undici:request:create", message => { started.set((message as { request: Sent }).request, performance.now()); });
  subscribe("undici:request:headers", message => {
    const { request, response } = message as { request: Sent; response: Answer };
    finish(request, didFail(response.statusCode, response.headers?.map(String)));
  });
  subscribe("undici:request:error", message => finish((message as { request: Sent }).request, true));
}
