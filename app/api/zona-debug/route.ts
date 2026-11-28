import { NextResponse } from "next/server";
import { fetchZonaCinemaEmbed } from "@/lib/services/EpisodeService";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const slug = new URL(req.url).searchParams.get("slug") || "";
  const t0 = Date.now();
  let result: { url: string | null; title: string } = { url: null, title: "" };
  let err = "";
  try {
    result = await fetchZonaCinemaEmbed(slug);
  } catch (e: unknown) {
    err = String(e);
  }
  return NextResponse.json({ slug, ms: Date.now() - t0, url: result.url, err, vercel: process.env.VERCEL || null, base: process.env.VERCEL ? "publik" : "127.0.0.1" });
}
