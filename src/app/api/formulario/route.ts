import { NextResponse } from "next/server";

export const runtime = "nodejs";

interface FormBody {
  nome: string;
  email: string;
  orderNumber?: string;
  tracking?: string;
  paidAmount: string;
  paymentMethod: string;
  choice: "reembolso" | "vale";
  proofNote?: string;
}

// Casos sem correspondência automática: validação manual por email.
export async function POST(req: Request) {
  const body = (await req.json()) as FormBody;
  if (!body.nome?.trim() || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(body.email ?? "")) {
    return NextResponse.json(
      { error: "Indique nome e email válidos." },
      { status: 400 },
    );
  }
  const text = [
    "Novo pedido de resolução (validação manual)",
    `Nome: ${body.nome}`,
    `Email: ${body.email}`,
    `Encomenda: ${body.orderNumber || "—"}`,
    `Rastreio: ${body.tracking || "—"}`,
    `Valor pago: ${body.paidAmount || "—"}`,
    `Método de pagamento: ${body.paymentMethod || "—"}`,
    `Escolha: ${body.choice === "vale" ? "Vale em dobro" : "Reembolso integral"}`,
    `Comprovativo: ${body.proofNote || "a enviar por email"}`,
  ].join("\n");

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.log(JSON.stringify({ kind: "formulario_demo", text }));
    return NextResponse.json({
      status: "demo",
      message:
        "Modo de demonstração: RESEND_API_KEY não configurada, o pedido foi apenas registado em log.",
    });
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: "E-com.casa <support@e-com.casa>",
      to: ["support@e-com.casa"],
      reply_to: body.email,
      subject: `Resolução — validação manual (${body.orderNumber || "sem EC-"})`,
      text,
    }),
  });
  if (!res.ok) {
    return NextResponse.json(
      { error: "Não foi possível enviar. Escreva-nos para support@e-com.casa." },
      { status: 502 },
    );
  }
  return NextResponse.json({
    status: "received",
    message:
      "Pedido recebido. Vamos validar a sua compra e responder por email com o próximo passo.",
  });
}
