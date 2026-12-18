import { eur } from "./format";

// Template do email de resolução: HTML com botão + alternativa em texto.
// Remetente/reply-to: support@e-com.casa. Sem envio aqui — quem envia
// (Resend/Gmail) usa subject/html/text devolvidos por buildResolutionEmail.

export interface ResolutionEmailInput {
  name?: string;
  caseRef: string;
  orderNumber: string;
  paidAmountCents: number;
  url: string; // link curto /r/<token>
}

export interface ResolutionEmail {
  from: string;
  replyTo: string;
  subject: string;
  html: string;
  text: string;
}

const esc = (v: string) =>
  v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
   .replace(/"/g, "&quot;");

export function buildResolutionEmail(input: ResolutionEmailInput): ResolutionEmail {
  const paid = eur(input.paidAmountCents);
  const voucher = eur(input.paidAmountCents * 2);
  const greeting = input.name ? `Olá ${input.name},` : "Olá,";
  const subject = `A resolução da sua encomenda ${input.orderNumber} — reembolso ou vale de ${voucher}`;

  const text = [
    greeting,
    "",
    "Boas festas. Pedimos desculpa: nos últimos meses, problemas logísticos e de aprovisionamento fizeram com que algumas encomendas aparecessem como «entregues» sem terem chegado. A sua foi uma delas, e queremos resolver.",
    "",
    `Caso ${input.caseRef} · Encomenda ${input.orderNumber} · Valor pago ${paid}`,
    "",
    "Escolha uma das opções:",
    `1) Reembolso integral de ${paid}, para o método de pagamento original.`,
    `2) Vale de compra de ${voucher} (o dobro), utilizável até 24 de dezembro às 23h59 (Lisboa) numa seleção de produtos, incluindo painéis ripados e acessórios de instalação.`,
    "",
    "Faça a sua escolha até 23 de dezembro aqui:",
    input.url,
    "",
    "Se escolher o vale: o transporte é sempre cobrado à parte (standard 6,90 €, rápida 9,90 €, expressa 14,90 €), fora do vale — vê o total antes de pagar, sem surpresas. As entregas são feitas depois do Natal, conforme a modalidade e a zona, e confirmamos a expedição real por email.",
    "",
    "A expiração do vale não apaga o seu direito ao reembolso. Dúvidas? Responda a este email ou escreva para support@e-com.casa com a referência do seu caso.",
    "",
    "Com estima,",
    "Equipa E-com.casa",
    "MGJ EXPERT LTD",
  ].join("\n");

  const html = `<!doctype html>
<html lang="pt-PT"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#f7f3ef;font-family:Inter,Arial,sans-serif;color:#201a17">
<div style="max-width:600px;margin:0 auto;padding:24px 16px">
  <div style="background:#201a17;color:#f7f3ef;text-align:center;font-size:13px;padding:10px;border-radius:12px 12px 0 0">Boas festas — estamos a resolver as encomendas afetadas</div>
  <div style="background:#fdfbf9;border:1px solid #e0d6cb;border-top:0;border-radius:0 0 12px 12px;padding:28px 24px">
    <p style="font-family:Georgia,serif;font-size:26px;font-weight:700;margin:0 0 16px"><span style="color:#5b6236">⌂</span> E-com.casa</p>
    <p>${esc(greeting)}</p>
    <p>Pedimos desculpa: nos últimos meses, problemas logísticos e de aprovisionamento fizeram com que algumas encomendas aparecessem como «entregues» sem terem chegado. A sua foi uma delas, e queremos resolver.</p>
    <p style="background:#efe7de;border-radius:10px;padding:12px 16px;font-size:14px">Caso <strong>${esc(input.caseRef)}</strong> · Encomenda <strong>${esc(input.orderNumber)}</strong> · Valor pago <strong>${paid}</strong></p>
    <p><strong>Escolha uma das opções:</strong></p>
    <p>1) <strong>Reembolso integral de ${paid}</strong>, para o método de pagamento original.<br>
    2) <strong>Vale de compra de ${voucher}</strong> (o dobro), utilizável até <strong>24 de dezembro às 23h59 (Lisboa)</strong> numa seleção de produtos, incluindo painéis ripados e acessórios de instalação.</p>
    <p style="text-align:center;margin:28px 0">
      <a href="${esc(input.url)}" style="display:inline-block;background:#5b6236;color:#ffffff;text-decoration:none;font-weight:700;font-size:17px;padding:16px 36px;border-radius:999px">Escolher a minha resolução</a>
    </p>
    <p style="font-size:13px;color:#62574f;text-align:center">Faça a sua escolha até 23 de dezembro.<br>Se o botão não funcionar, copie este endereço para o navegador:<br><a href="${esc(input.url)}" style="color:#8a5a2b;word-break:break-all">${esc(input.url)}</a></p>
    <p style="font-size:14px">Se escolher o vale: o <strong>transporte é sempre cobrado à parte</strong> (standard 6,90&nbsp;€, rápida 9,90&nbsp;€, expressa 14,90&nbsp;€), fora do vale — vê o total antes de pagar, sem surpresas. As entregas são feitas depois do Natal, conforme a modalidade e a zona, e confirmamos a expedição real por email.</p>
    <p style="font-size:14px">A expiração do vale não apaga o seu direito ao reembolso. Dúvidas? Responda a este email ou escreva para <a href="mailto:support@e-com.casa" style="color:#8a5a2b">support@e-com.casa</a> com a referência do seu caso.</p>
    <p>Com estima,<br>Equipa E-com.casa</p>
  </div>
  <p style="text-align:center;font-size:12px;color:#62574f;margin-top:16px">MGJ EXPERT LTD · E-com.casa</p>
</div>
</body></html>`;

  return {
    from: "E-com.casa <support@e-com.casa>",
    replyTo: "support@e-com.casa",
    subject,
    html,
    text,
  };
}
