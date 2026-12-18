import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin";
import { listResolutionRows, rowsToCsv } from "@/lib/admin-data";

export const runtime = "nodejs";

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "não autorizado" }, { status: 401 });
  }
  const csv = rowsToCsv(await listResolutionRows());
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="resolucao-contabilidade.csv"',
    },
  });
}
