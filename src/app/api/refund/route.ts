import { NextResponse } from "next/server";
import { verifyToken } from "@/lib/token";

export const runtime = "nodejs";

// Reembolso MANUAL por decisão de Micaela (18 dez 2026): sem tesouraria
// na Stripe para reembolsos automáticos. Este endpoint apenas regista o
// pedido (log estruturado) e devolve validação manual — nunca cria
// refunds na Stripe. O processamento é feito manualmente pela equipa.
export async function POST(req: Request) {
  try {
    const { token } = (await req.json()) as { token: string };
    const caseToken = verifyToken(token);
    console.log(JSON.stringify({
      event: "refund_manual_request",
      caseRef: caseToken.caseRef,
      orderNumber: caseToken.orderNumber,
      paidAmountCents: caseToken.paidAmountCents,
      at: new Date().toISOString(),
    }));
    return NextResponse.json({
      status: "manual_review",
      message:
        "O seu pedido de reembolso ficou registado. Vamos processá-lo manualmente e confirmamos por email assim que estiver feito.",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro inesperado";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
