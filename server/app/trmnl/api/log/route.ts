import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  const text = await request.text();
  let body: unknown = text;
  try {
    body = JSON.parse(text);
  } catch {}
  logDevice(request, { body });
  return NextResponse.json({ status: 200 });
}

export async function GET(request: NextRequest) {
  logDevice(request, { params: Object.fromEntries(request.nextUrl.searchParams) });
  return NextResponse.json({ status: 200 });
}

function logDevice(request: NextRequest, report: object) {
  const mac = request.headers.get("id");
  console.log("[device-log]", JSON.stringify({ mac, ...report }, null, 2));
}
