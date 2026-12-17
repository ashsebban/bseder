import { NextResponse } from "next/server";
// Shared passcode access is retired. The visualizer requires an active administrator.
export async function POST() {
  return new NextResponse(null, { status: 404 });
}
