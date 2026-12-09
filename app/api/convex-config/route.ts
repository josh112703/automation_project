import { NextResponse } from "next/server";
import { getConvexUrl } from "@/lib/convex-url";

export function GET() {
  try {
    return NextResponse.json({ url: getConvexUrl() });
  } catch {
    return NextResponse.json({ url: null, configured: false });
  }
}
