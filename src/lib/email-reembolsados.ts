import { eur } from "./format";
import { offerDeadlineLabel } from "./email-oferta";

// Email da campanha "50% em tudo por 48H" para clientes JÁ reembolsados.
// Confirma o reembolso (sem prometer data bancária além dos 5–10 dias
// úteis) e convida, sem obrigação, com 50% em todos os produtos.
// Imagens lâmpada + ripado alojadas no domínio, as mesmas do email-oferta.
// Sem envio aqui — quem envia usa subject/html/text devolvidos.
export interface RefundedHalfEmailInput {
  name?: string;
  caseRef: string;
  orderNumber?: string;
  refundedAmountCents?: number;
  url: string; // link curto /m/<token>
  expiresAt: number; // epoch ms (envio + 48H)
}

export interface RefundedHalfEmail {
  from: string;
  replyTo: string;
  subject: string;
  html: string;
  text: string;
}

const esc = (v: string) =>
  v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
   .replace(/"/g, "&quot;");

export function buildRefundedHalfEmail(
  input: RefundedHalfEmailInput,
): RefundedHalfEmail {
  const firstName = (input.name ?? "").trim().split(" ")[0];
  const greeting = firstName ? `Olá ${firstName},` : "Olá,";
  const deadline = offerDeadlineLabel(input.expiresAt);
  const subject =
    "O seu reembolso está feito — e um convite de boas festas: 50% em tudo por 48H";
  const refundRef = input.orderNumber
    ? ` da sua encomenda ${input.orderNumber}`
    : "";
  const refundValue = input.refundedAmountCents
    ? ` (${eur(input.refundedAmountCents)})`
    : "";

  const text = [
    greeting,
    "",
    `Confirmamos: o reembolso${refundRef}${refundValue} foi processado para o método de pagamento original. Pode demorar 5–10 dias úteis a aparecer, conforme o banco. Pedimos desculpa, outra vez, pelo transtorno.`,
    "",
    "50% DE DESCONTO EM TUDO — SÓ 48H",
    "Queremos reconquistar a sua confiança. Como gesto de boas festas, oferecemos-lhe 50% de desconto em todos os produtos da nossa seleção — lâmpadas WiZ RGB, candeeiro FADO, fitas LED, pouf, mesa e painéis ripados — através do seu link pessoal. O desconto entra automaticamente no carrinho, em cada artigo.",
    "",
    `A oferta termina ${deadline} (hora de Lisboa). O seu link pessoal:`,
    input.url,
    "",
    "O transporte é cobrado à parte (standard 6,90 €, rápida 9,90 €, expressa 14,90 €) e vê o total antes de pagar, sem surpresas. Encomendas dentro das 48H entram em produção e expedição prioritárias, para entrega ainda este ano nas modalidades rápida e expressa, conforme a zona.",
    "",
    "Sem qualquer obrigação — se preferir não comprar, o reembolso fica na mesma feito.",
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
  <div style="background:linear-gradient(135deg,#3f4624,#5b6236 55%,#8a5a2b);color:#fdfbf9;text-align:center;font-size:14px;font-weight:700;letter-spacing:.04em;padding:12px;border-radius:12px 12px 0 0">🎄 Boas festas — reembolso feito e 50% em tudo, só 48H</div>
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
    <p>Confirmamos: o <strong>reembolso${esc(refundRef)}${esc(refundValue)} foi processado</strong> para o método de pagamento original. Pode demorar <strong>5–10 dias úteis</strong> a aparecer, conforme o banco. Pedimos desculpa, outra vez, pelo transtorno.</p>
    <div style="background:linear-gradient(180deg,#fdf6ec,#f2f3e9);border:1px solid #d9c39a;border-radius:12px;padding:18px;text-align:center">
      <p style="font-family:Georgia,serif;font-size:30px;font-weight:700;margin:0;color:#7a2e2e">50% em tudo</p>
      <p style="margin:8px 0 0">Queremos reconquistar a sua confiança: <strong>metade do preço em todos os produtos</strong> — lâmpadas WiZ RGB, candeeiro FADO, fitas LED, pouf, mesa e painéis ripados. O desconto entra automaticamente no carrinho, em cada artigo.</p>
      <p style="margin:10px 0 0;font-weight:700">⏳ Termina ${esc(deadline)} (Lisboa) — 48H</p>
    </div>
    <p style="text-align:center;margin:28px 0">
      <a href="${esc(input.url)}" style="display:inline-block;background:#7a2e2e;color:#ffffff;text-decoration:none;font-weight:700;font-size:17px;padding:16px 36px;border-radius:999px">Ver produtos com 50%</a>
    </p>
    <p style="font-size:13px;color:#62574f;text-align:center">Se o botão não funcionar, copie este endereço para o navegador:<br><a href="${esc(input.url)}" style="color:#8a5a2b;word-break:break-all">${esc(input.url)}</a></p>
    <p style="font-size:14px">O <strong>transporte é cobrado à parte</strong> (standard 6,90&nbsp;€, rápida 9,90&nbsp;€, expressa 14,90&nbsp;€) e vê o total antes de pagar, sem surpresas. Encomendas dentro das 48H entram em <strong>produção e expedição prioritárias</strong>, para entrega ainda este ano nas modalidades rápida e expressa, conforme a zona.</p>
    <p style="font-size:14px"><strong>Sem qualquer obrigação</strong> — se preferir não comprar, o reembolso fica na mesma feito.</p>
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
