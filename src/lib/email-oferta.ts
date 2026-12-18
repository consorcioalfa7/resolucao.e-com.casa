import { eur } from "./format";

// Email da campanha "Paga 1, leva 2 — 24H" (recuperação honesta).
// Quem recebe tentou pagar e o pagamento NÃO foi concluído: o texto diz
// isso claramente, sem reembolso, sem vale, sem taxas. Sem envio aqui —
// quem envia (Resend via Composio) usa subject/html/text devolvidos.
export interface OfferEmailInput {
  name?: string;
  caseRef: string;
  orderNumber?: string;
  attemptedAmountCents?: number;
  url: string; // link curto /o/<token>
  expiresAt: number; // epoch ms (envio + 24H)
}

export interface OfferEmail {
  from: string;
  replyTo: string;
  subject: string;
  html: string;
  text: string;
}

const esc = (v: string) =>
  v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
   .replace(/"/g, "&quot;");

export function offerDeadlineLabel(expiresAt: number): string {
  return new Date(expiresAt).toLocaleString("pt-PT", {
    timeZone: "Europe/Lisbon",
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function buildOfferEmail(input: OfferEmailInput): OfferEmail {
  const firstName = (input.name ?? "").trim().split(" ")[0];
  const greeting = firstName ? `Olá ${firstName},` : "Olá,";
  const deadline = offerDeadlineLabel(input.expiresAt);
  const subject = `🎄 Paga 1, leva 2 em tudo — só 24H, termina ${deadline} (Lisboa)`;
  const attempted = input.attemptedAmountCents
    ? ` (encomenda ${input.orderNumber ?? ""}, ${eur(input.attemptedAmountCents)})`.replace("  ", " ")
    : input.orderNumber
      ? ` (encomenda ${input.orderNumber})`
      : "";

  const text = [
    greeting,
    "",
    `Boas festas. Tentou concluir uma compra connosco${attempted} e o pagamento não foi concluído — não lhe foi cobrado nada. Nos últimos meses tivemos problemas logísticos na loja; estamos a regularizar e queremos reconquistar a sua confiança.`,
    "",
    "PAGA 1, LEVA 2 — EM TODOS OS PRODUTOS, SÓ 24H",
    "Por cada artigo que pagar, o segundo, igual ou de menor valor, é oferta. Lâmpadas WiZ RGB, candeeiro FADO, fitas LED, pouf, mesa e painéis ripados incluídos. Misture como quiser: o desconto entra automaticamente no carrinho.",
    "",
    `A oferta termina ${deadline} (hora de Lisboa). O seu link pessoal:`,
    input.url,
    "",
    "Encomendas dentro das 24H entram em produção e expedição prioritárias, para entrega ainda este ano nas modalidades rápida e expressa, conforme a zona. O transporte é sempre cobrado à parte (standard 6,90 €, rápida 9,90 €, expressa 14,90 €) e vê o total antes de pagar, sem surpresas.",
    "",
    `Dúvidas? Responda a este email ou escreva para support@e-com.casa com a referência ${input.caseRef}.`,
    "",
    "Boas festas,",
    "Equipa E-com.casa",
    "MGJ EXPERT LTD",
  ].join("\n");

  const html = `<!doctype html>
<html lang="pt-PT"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#f7f3ef;font-family:Inter,Arial,sans-serif;color:#201a17">
<div style="max-width:600px;margin:0 auto;padding:24px 16px">
  <div style="background:linear-gradient(135deg,#3f4624,#5b6236 55%,#8a5a2b);color:#fdfbf9;text-align:center;font-size:14px;font-weight:700;letter-spacing:.04em;padding:12px;border-radius:12px 12px 0 0">🎄 Boas festas — paga 1, leva 2 em tudo, só 24H</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background:#201a17">
    <tr>
      <td width="50%" style="padding:0"><a href="${esc(input.url)}"><img src="https://resolucao.e-com.casa/images/offers/fado/kit-apresentacao-v2.png" alt="Candeeiro FADO com lâmpada WiZ RGB" width="300" style="display:block;width:100%;height:220px;object-fit:cover;border:0"></a></td>
      <td width="50%" style="padding:0"><a href="${esc(input.url)}"><img src="https://resolucao.e-com.casa/images/offers/ripado/decowall-teka.jpg" alt="Painel ripado Decowall Teka" width="300" style="display:block;width:100%;height:220px;object-fit:cover;border:0"></a></td>
    </tr>
    <tr>
      <td style="background:#454b28;color:#f7f3ef;text-align:center;font-size:13px;font-weight:700;padding:8px 4px">💡 Lâmpadas e luz de Natal</td>
      <td style="background:#8a5a2b;color:#fdfbf9;text-align:center;font-size:13px;font-weight:700;padding:8px 4px">🪵 Painéis ripados</td>
    </tr>
  </table>
  <div style="background:#fdfbf9;border:1px solid #e0d6cb;border-top:0;border-radius:0 0 12px 12px;padding:28px 24px">
    <p style="font-family:Georgia,serif;font-size:26px;font-weight:700;margin:0 0 16px"><span style="color:#5b6236">⌂</span> E-com.casa</p>
    <p>${esc(greeting)}</p>
    <p>Boas festas. Tentou concluir uma compra connosco${esc(attempted)} e o pagamento <strong>não foi concluído — não lhe foi cobrado nada</strong>. Nos últimos meses tivemos problemas logísticos na loja; estamos a regularizar e queremos reconquistar a sua confiança.</p>
    <div style="background:linear-gradient(180deg,#fdf6ec,#f2f3e9);border:1px solid #d9c39a;border-radius:12px;padding:18px;text-align:center">
      <p style="font-family:Georgia,serif;font-size:30px;font-weight:700;margin:0;color:#7a2e2e">Paga 1, leva 2</p>
      <p style="margin:8px 0 0">Em <strong>todos os produtos</strong>: lâmpadas WiZ RGB, candeeiro FADO, fitas LED, pouf, mesa e painéis ripados. O segundo artigo, igual ou de menor valor, é oferta — aplicado automaticamente no carrinho.</p>
      <p style="margin:10px 0 0;font-weight:700">⏳ Termina ${esc(deadline)} (Lisboa)</p>
    </div>
    <p style="text-align:center;margin:28px 0">
      <a href="${esc(input.url)}" style="display:inline-block;background:#7a2e2e;color:#ffffff;text-decoration:none;font-weight:700;font-size:17px;padding:16px 36px;border-radius:999px">Aproveitar paga 1, leva 2</a>
    </p>
    <p style="font-size:13px;color:#62574f;text-align:center">Se o botão não funcionar, copie este endereço para o navegador:<br><a href="${esc(input.url)}" style="color:#8a5a2b;word-break:break-all">${esc(input.url)}</a></p>
    <p style="font-size:14px">Encomendas dentro das 24H entram em <strong>produção e expedição prioritárias</strong>, para entrega ainda este ano nas modalidades rápida e expressa, conforme a zona. O <strong>transporte é sempre cobrado à parte</strong> (standard 6,90&nbsp;€, rápida 9,90&nbsp;€, expressa 14,90&nbsp;€) e vê o total antes de pagar, sem surpresas.</p>
    <p style="font-size:14px">Dúvidas? Responda a este email ou escreva para <a href="mailto:support@e-com.casa" style="color:#8a5a2b">support@e-com.casa</a> com a referência <strong>${esc(input.caseRef)}</strong>.</p>
    <p>Boas festas,<br>Equipa E-com.casa</p>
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
