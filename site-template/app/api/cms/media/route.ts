import { NextRequest, NextResponse } from "next/server";
import { verifyCmsAuth } from "@/lib/cms/auth";
import { getSiteSettings, saveUploadedMedia } from "@/lib/cms/storage";

export async function POST(request: NextRequest) {
  const denied = verifyCmsAuth(request);
  if (denied) return denied;

  const contentType = request.headers.get("content-type") || "";
  try {
    let buffer: Buffer;
    let mimeType = "image/png";
    let originalName = "upload.png";
    let seoName = "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file");
      if (!(file instanceof File)) {
        return NextResponse.json({ error: "Missing `file` field in multipart upload." }, { status: 400 });
      }
      buffer = Buffer.from(await file.arrayBuffer());
      mimeType = file.type || "image/png";
      originalName = file.name || "upload.png";
      const rawSeo = formData.get("seoName");
      seoName = typeof rawSeo === "string" ? rawSeo : "";
    } else {
      const json = (await request.json()) as {
        dataBase64?: string;
        mimeType?: string;
        filename?: string;
        seoName?: string;
      };
      if (!json.dataBase64) {
        return NextResponse.json({ error: "Missing `dataBase64` field." }, { status: 400 });
      }
      const cleaned = json.dataBase64.replace(/^data:[^;]+;base64,/, "");
      buffer = Buffer.from(cleaned, "base64");
      mimeType = json.mimeType || "image/png";
      originalName = json.filename || "upload.png";
      seoName = json.seoName || "";
    }

    const saved = saveUploadedMedia(buffer, mimeType, originalName, seoName);
    const settings = getSiteSettings();
    return NextResponse.json(
      {
        ok: true,
        filename: saved.filename,
        url: saved.url,
        absoluteUrl: `${settings.domain}${saved.url}`,
      },
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Upload failed." },
      { status: 400 }
    );
  }
}
