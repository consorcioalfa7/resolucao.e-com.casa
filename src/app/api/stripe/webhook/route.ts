import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";

export const runtime = "nodejs";

// Sem DB: o estado vive nos metadados Stripe; aqui só registamos log
// estruturado de cada evento verificado.
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "webhook não configurado" }, { status: 500 });
  }
  const signature = req.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "sem assinatura" }, { status: 400 });
  }
  const payload = await req.text();
  try {
    const event = getStripe().webhooks.constructEvent(payload, signature, secret);
    const object = event.data.object as {
      id?: string;
      amount?: number;
      amount_received?: number;
      metadata?: Record<string, string>;
    };
    console.log(
      JSON.stringify({
        kind: "stripe_webhook",
        type: event.type,
        id: object.id,
        caseRef: object.metadata?.caseRef ?? null,
        orderNumber: object.metadata?.orderNumber ?? null,
        amount: object.amount_received ?? object.amount ?? null,
        at: new Date().toISOString(),
      }),
    );
    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ error: "assinatura inválida" }, { status: 400 });
  }
}
