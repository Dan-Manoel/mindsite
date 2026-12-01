import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { deprecated: true, message: "Gateway migrado para Asaas" },
    { status: 200 }
  );
}

export async function GET() {
  return NextResponse.json(
    { deprecated: true, message: "Gateway migrado para Asaas" },
    { status: 200 }
  );
}
