import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const slug = p.get("slug") || "";
  const t0 = Date.now();
  const out: Record<string, unknown> = { slug, vercel: process.env.VERCEL || null, base: process.env.VERCEL ? "publik" : "127.0.0.1" };
  try {
    const res = await fetch(`https://zone-cinema.xinquins.de5.net/movies/${encodeURIComponent(slug)}/play`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    out.status = res.status;
    out.ok = res.ok;
    const body = await res.text();
    out.body = body.slice(0, 300);
  } catch (e: unknown) {
    out.err = String(e);
  }
  out.ms = Date.now() - t0;
  return NextResponse.json(out);
}
