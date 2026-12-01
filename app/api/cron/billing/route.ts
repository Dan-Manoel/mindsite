import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json(
    {
      deprecated: true,
      message: "Substituído por /api/cron/invoices-lifecycle (Asaas)",
    },
    { status: 200 }
  );
}
