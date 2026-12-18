import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { verifyToken } from "@/lib/token";

export const runtime = "nodejs";

// Reembolso integral sobre a cobrança original. Sem chargeId no token,
// não inventamos: fica para validação manual.
export async function POST(req: Request) {
  try {
    const { token } = (await req.json()) as { token: string };
    const caseToken = verifyToken(token);
    if (!caseToken.chargeId && !caseToken.paymentIntentId) {
      return NextResponse.json({
        status: "manual_review",
        message:
          "O seu pedido ficou registado e aguarda validação manual. Entraremos em contacto por email.",
      });
    }
    const stripe = getStripe();
    const chargeId =
      caseToken.chargeId ??
      (await stripe.paymentIntents.retrieve(caseToken.paymentIntentId!))
        .latest_charge;
    if (!chargeId || typeof chargeId !== "string") {
      return NextResponse.json({
        status: "manual_review",
        message:
          "O seu pedido ficou registado e aguarda validação manual. Entraremos em contacto por email.",
      });
    }
    const existing = await stripe.refunds.list({ charge: chargeId, limit: 20 });
    const already = existing.data.find(
      (r) =>
        r.metadata?.caseRef === caseToken.caseRef &&
        (r.status === "succeeded" || r.status === "pending"),
    );
    if (already) {
      return NextResponse.json({
        status: "already_refunded",
        message: "O reembolso deste caso já foi processado.",
      });
    }
    const refund = await stripe.refunds.create(
      {
        charge: chargeId,
        amount: caseToken.paidAmountCents,
        metadata: {
          caseRef: caseToken.caseRef,
          orderNumber: caseToken.orderNumber,
        },
      },
      { idempotencyKey: `resolucao-refund-${caseToken.caseRef}` },
    );
    return NextResponse.json({
      status: "refunded",
      refundId: refund.id,
      message:
        "Reembolso processado para o método de pagamento original. Pode demorar 5–10 dias úteis a aparecer, conforme o banco.",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro inesperado";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
