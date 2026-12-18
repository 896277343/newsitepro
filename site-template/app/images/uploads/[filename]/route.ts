import { NextRequest, NextResponse } from "next/server";
import { readUploadedMedia } from "@/lib/cms/storage";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  const media = readUploadedMedia(filename);
  if (!media) {
    return new NextResponse("Not found", { status: 404 });
  }
  return new NextResponse(new Uint8Array(media.buffer), {
    status: 200,
    headers: {
      "Content-Type": media.contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
