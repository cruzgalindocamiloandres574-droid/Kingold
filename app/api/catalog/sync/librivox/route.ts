import { NextRequest, NextResponse } from "next/server";
import { getTrustedInternalSiteOrigin } from "@/lib/internal-site-origin";

export const runtime = "nodejs";
export const maxDuration = 60;

// Vercel Cron invokes scheduled routes with GET. Keep POST support for
// compatibility with other callers; both methods share the same authorization.
async function handleLibriVoxCron(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization");
  if (!secret || authorization !== `Bearer ${secret}`) {
    // Record only presence/configuration booleans; never log credentials.
    console.warn("[librivox-cron] invocation rejected", {
      method: request.method,
      cronSecretConfigured: Boolean(secret),
      authorizationHeaderPresent: Boolean(authorization),
      at: new Date().toISOString(),
    });
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  console.info("[librivox-cron] invocation accepted", {
    method: request.method,
    at: new Date().toISOString(),
  });
  try {
    const trustedOrigin = getTrustedInternalSiteOrigin(
      process.env.VERCEL_URL,
      process.env.NEXT_PUBLIC_SITE_URL,
    );
    if (!trustedOrigin) {
      console.error("[librivox-cron] no trusted internal deployment origin is configured");
      return NextResponse.json(
        { error: "The LibriVox catalog sync has no trusted deployment origin." },
        { status: 503 },
      );
    }
    const destination = new URL("/api/catalog/sync?source=librivox", trustedOrigin);
    const upstream = await fetch(destination, {
      method: "GET",
      headers: {
        authorization: `Bearer ${secret}`,
        accept: "application/json",
      },
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(55_000),
    });
    const body = await upstream.text();
    console.info("[librivox-cron] importer response", {
      status: upstream.status,
      bodyBytes: new TextEncoder().encode(body).length,
    });
    return new NextResponse(body, {
      status: upstream.status,
      headers: {
        "content-type": upstream.headers.get("content-type") || "application/json",
        "cache-control": "no-store",
      },
    });
  } catch (error) {
    console.error("[librivox-cron] importer request failed", {
      errorName: error instanceof Error ? error.name : "UnknownError",
      at: new Date().toISOString(),
    });
    return NextResponse.json(
      { error: "The LibriVox catalog sync could not reach the importer." },
      { status: 502 },
    );
  }
}

export async function GET(request: NextRequest) {
  return handleLibriVoxCron(request);
}

export async function POST(request: NextRequest) {
  return handleLibriVoxCron(request);
}
