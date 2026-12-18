import { NextResponse } from "next/server";
import { itemsSummary, type CartItem } from "@/lib/pricing";
import { computeHalfTotals } from "@/lib/half-pricing";
import { getStripe } from "@/lib/stripe";
import { verifyHalfToken } from "@/lib/half-token";
import { parseDelivery } from "@/lib/delivery";
import type { ShippingMethod } from "@/lib/catalog";

export const runtime = "nodejs";

// Checkout da campanha "50% em tudo por 48H" (clientes já reembolsados).
// O servidor verifica o token assinado (tipo "metade", inclui a
// expiração de 48H) e calcula tudo a partir do catálogo hardcoded;
// o browser só manda slugs, quantidades, modalidade e dados de entrega.
// Transporte sempre cobrado fora do desconto: total nunca é 0.
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      token: string;
      items: CartItem[];
      shippingMethod: ShippingMethod;
      attemptId: string;
      delivery?: unknown;
    };
    if (!body.attemptId || typeof body.attemptId !== "string") {
      throw new Error("Tentativa de checkout inválida");
    }
    const half = verifyHalfToken(body.token);
    const delivery = parseDelivery(body.delivery);
    const totals = computeHalfTotals(body.items, body.shippingMethod);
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
        description: `50% em tudo 48H ${half.caseRef} — produtos a metade + transporte`,
        metadata: {
          campaign: "reembolsados-50-48h",
          caseRef: half.caseRef,
          orderNumber: half.orderNumber ?? "",
          refundedCents: String(half.refundedAmountCents ?? 0),
          productsCents: String(totals.productsCents),
          discountCents: String(totals.discountCents),
          payableProductsCents: String(totals.payableProductsCents),
          shippingCents: String(totals.shippingCents),
          shippingMethod: totals.shippingMethod,
          deliveryEmail: delivery.email,
          items: itemsSummary(body.items),
        },
      },
      { idempotencyKey: `metade-${half.caseRef}-${body.attemptId}` },
    );
    return NextResponse.json({ clientSecret: intent.client_secret, totals });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro inesperado";
    const status = message.includes("terminou") ? 410 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
