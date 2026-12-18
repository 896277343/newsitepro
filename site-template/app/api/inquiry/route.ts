import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSiteSettings } from "@/lib/cms/storage";

const inquirySchema = z.object({
  name: z.string().trim().max(80).optional().default(""),
  email: z.string().trim().email().max(254),
  company: z.string().trim().max(160).optional().default(""),
  message: z.string().trim().min(5).max(3000),
  website_hp: z.string().max(0).optional().default(""), // Honeypot anti-spam field
});

export async function POST(request: NextRequest) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = inquirySchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please check your inquiry fields." }, { status: 400 });
  }

  const settings = getSiteSettings();
  const endpoint = settings.inquiryEndpointUrl || process.env.INQUIRY_ENDPOINT_URL || "";

  if (!endpoint) {
    console.info("[Inquiry received - no external endpoint configured]", {
      email: parsed.data.email,
      company: parsed.data.company,
      length: parsed.data.message.length,
    });
    return NextResponse.json({ ok: true, forwarded: false });
  }

  try {
    const form = new URLSearchParams();
    form.set("name", parsed.data.name || "Not provided");
    form.set("email", parsed.data.email);
    form.set("company", parsed.data.company);
    form.set("content", parsed.data.message);
    form.set("from_company", settings.legalName);

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) {
      throw new Error(`Upstream inquiry endpoint returned HTTP ${res.status}`);
    }
    return NextResponse.json({ ok: true, forwarded: true });
  } catch (error) {
    console.error("Inquiry forwarding failed:", error);
    return NextResponse.json({ error: "Failed to deliver inquiry." }, { status: 502 });
  }
}
