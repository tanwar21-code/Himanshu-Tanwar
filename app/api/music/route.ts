import { connection, NextResponse } from "next/server";
import { discoverMusicTracks } from "@/lib/music";

export async function GET() {
  await connection();
  const tracks = discoverMusicTracks();
  return NextResponse.json(
    { tracks },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}
