import fs from "node:fs";
import path from "node:path";
import { connection, NextResponse } from "next/server";

/**
 * Dynamic asset probe for optional user-supplied `public/images/qr.png`.
 * Returns HTTP 204 when absent so the 3D card falls back cleanly without
 * emitting browser console 404 noise, and streams the PNG automatically once added.
 */
export async function GET(): Promise<NextResponse> {
  await connection();
  const qrPath = path.join(process.cwd(), "public", "images", "qr.png");
  if (!fs.existsSync(qrPath)) {
    return new NextResponse(null, {
      status: 204,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const bytes = fs.readFileSync(qrPath);
  return new NextResponse(bytes, {
    status: 200,
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "no-store",
    },
  });
}
