// Next.js runs this once when the server starts, and calls onRequestError when a page or action crashes.
// It feeds the Usage and Logs tabs in Admin.
import type { Instrumentation } from "next";

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { watchServices } = await import("./src/features/usage/server/watch-services");
    const { count } = await import("./src/features/usage/server/counter");
    watchServices(count);
  }
}

export const onRequestError: Instrumentation.onRequestError = async (error, _request, context) => {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { logCrash } = await import("./src/features/usage/server/counter");
    // The page's pattern, such as /shabbos/parsha/[slug], and never the address someone opened.
    await logCrash(context.routePath, error);
  }
};
