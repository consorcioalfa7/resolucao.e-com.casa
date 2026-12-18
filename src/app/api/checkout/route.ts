import { NextResponse } from "next/server";
import { computeTotals, itemsSummary, type CartItem } from "@/lib/pricing";
import { getStripe } from "@/lib/stripe";
import { verifyToken, VOUCHER_DEADLINE } from "@/lib/token";
import { parseDelivery } from "@/lib/delivery";
import type { ShippingMethod } from "@/lib/catalog";

export const runtime = "nodejs";

// Cria PaymentIntent só para diferença acima do vale + transporte.
// O servidor calcula tudo a partir do catálogo hardcoded; o browser
// só manda slugs, quantidades e modalidade.
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      token: string;
      items: CartItem[];
      shippingMethod: ShippingMethod;
      attemptId: string;
      delivery?: unknown;
    };
    const caseToken = verifyToken(body.token);
    if (Date.now() > VOUCHER_DEADLINE) {
      return NextResponse.json(
        { error: "O vale expirou a 24 de dezembro às 23h59." },
        { status: 410 },
      );
    }
    const delivery = parseDelivery(body.delivery);
    const voucherCents = caseToken.paidAmountCents * 2;
    const totals = computeTotals(body.items, voucherCents, body.shippingMethod);
    const stripe = getStripe();
    const intent = await stripe.paymentIntents.create(
      {
        amount: totals.totalCents,
        currency: "eur",
        automatic_payment_methods: { enabled: true },
        receipt_email: delivery.email,
        shipping: {
          name: delivery.name,
          phone: delivery.phone,
          address: {
            line1: delivery.line1,
            line2: delivery.line2,
            postal_code: delivery.postalCode,
            city: delivery.city,
            country: delivery.country,
          },
        },
        description: `Resolução ${caseToken.caseRef} — diferença + transporte`,
        metadata: {
          caseRef: caseToken.caseRef,
          orderNumber: caseToken.orderNumber,
          voucherCents: String(totals.voucherCents),
          productsCents: String(totals.productsCents),
          shippingCents: String(totals.shippingCents),
          shippingMethod: totals.shippingMethod,
          deliveryEmail: delivery.email,
          items: itemsSummary(body.items),
        },
      },
      {
        idempotencyKey: `resolucao-${caseToken.caseRef}-${body.attemptId}`,
      },
    );
    return NextResponse.json({
      clientSecret: intent.client_secret,
      totals,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro inesperado";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
