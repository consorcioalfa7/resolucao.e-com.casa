import { eurPl, plnPl } from "./polonia";

// Email kampanii Polska: pełna transparentność, odpowiedzialność za
// usługodawcę płatniczego, konto zamknięte, zwrot na razie niemożliwy,
// bon 2× zapłaconej kwoty (PLN→EUR), dostawa zawsze płatna i widoczna.
export interface PoloniaEmailInput {
  name?: string;
  caseRef: string;
  paidPlnCents?: number;
  voucherCents: number;
  url: string;
  expiresAt: number;
}

export interface PoloniaEmail {
  from: string;
  replyTo: string;
  subject: string;
  html: string;
  text: string;
}

const esc = (v: string) =>
  v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
   .replace(/"/g, "&quot;");

export function poloniaDeadlineLabel(expiresAt: number): string {
  return new Date(expiresAt).toLocaleString("pl-PL", {
    timeZone: "Europe/Lisbon",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function buildPoloniaEmail(input: PoloniaEmailInput): PoloniaEmail {
  const firstName = (input.name ?? "").trim().split(" ")[0];
  const greeting = firstName ? `Dzień dobry ${firstName},` : "Dzień dobry,";
  const deadline = poloniaDeadlineLabel(input.expiresAt);
  const subject =
    "Wesołych Świąt — i przeprosiny od E-com.casa: bon o wartości dwukrotności zakupu";
  const paid = input.paidPlnCents ? ` (${plnPl(input.paidPlnCents)})` : "";
  const voucher = eurPl(input.voucherCents);

  const text = [
    greeting,
    "",
    "Z okazji świąt życzymy wszystkiego dobrego — i jednocześnie szczerze przepraszamy. Zakup dokonany za pośrednictwem naszego usługodawcy płatniczego nie został zrealizowany tak, jak powinien. Odpowiedzialność za działania naszego usługodawcy spoczywa na nas i nie zamierzamy się od niej uchylać.",
    "",
    `Dlatego oferujemy bon zakupowy o wartości ${voucher} — dwukrotności zapłaconej kwoty${paid}, przeliczonej na euro — do wykorzystania w naszym sklepie do ${deadline} (czas Lizbony). Bon można wykorzystywać wielokrotnie do tego terminu.`,
    "",
    "Koszt dostawy jest naliczany osobno i zawsze widoczny przed płatnością: standardowa 6,90 € (do 14 dni), szybka 9,90 € (do 7 dni), ekspresowa 14,90 € (do 3 dni). Bon pokrywa produkty; jeśli koszyk przekracza wartość bonu, dopłacają Państwo tylko różnicę i dostawę.",
    "",
    "Zwrotu środków w tej chwili nie możemy zrealizować, ponieważ konto usługodawcy płatniczego zostało zamknięte. Pracujemy nad rozwiązaniem tej sprawy i poinformujemy o postępach. Bon jest rozwiązaniem dostępnym od razu, bez oczekiwania.",
    "",
    "Państwa osobisty link:",
    input.url,
    "",
    `Pytania? Prosimy odpowiedzieć na ten e-mail lub napisać na support@e-com.casa, podając numer sprawy ${input.caseRef}.`,
    "",
    "Z poważaniem,",
    "Zespół E-com.casa",
    "MGJ EXPERT LTD",
  ].join("\n");

  const html = `<!doctype html>
<html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#f7f3ef;font-family:Inter,Arial,sans-serif;color:#201a17">
<div style="max-width:600px;margin:0 auto;padding:24px 16px">
  <div style="background:linear-gradient(135deg,#3f4624,#5b6236 55%,#8a5a2b);color:#fdfbf9;text-align:center;font-size:14px;font-weight:700;letter-spacing:.04em;padding:12px;border-radius:12px 12px 0 0">🎄 Wesołych Świąt — przeprosiny i bon o wartości dwukrotności zakupu</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background:#201a17">
    <tr>
      <td width="50%" style="padding:0"><a href="${esc(input.url)}"><img src="https://resolucao.e-com.casa/images/offers/fado/kit-apresentacao-v2.png" alt="Lampa FADO z żarówką WiZ RGB" width="300" style="display:block;width:100%;height:220px;object-fit:cover;border:0"></a></td>
      <td width="50%" style="padding:0"><a href="${esc(input.url)}"><img src="https://resolucao.e-com.casa/images/offers/ripado/decowall-teka.jpg" alt="Panel lamelowy Decowall teak" width="300" style="display:block;width:100%;height:220px;object-fit:cover;border:0"></a></td>
    </tr>
    <tr>
      <td style="background:#454b28;color:#f7f3ef;text-align:center;font-size:13px;font-weight:700;padding:8px 4px">💡 Lampy i światło świąteczne</td>
      <td style="background:#8a5a2b;color:#fdfbf9;text-align:center;font-size:13px;font-weight:700;padding:8px 4px">🪵 Panele lamelowe</td>
    </tr>
  </table>
  <div style="background:#ffffff;border:1px solid #e7ded2;border-top:0;border-radius:0 0 12px 12px;padding:28px 24px">
    <p>${esc(greeting)}</p>
    <p>Z okazji świąt życzymy wszystkiego dobrego — i jednocześnie <strong>szczerze przepraszamy</strong>. Zakup dokonany za pośrednictwem naszego usługodawcy płatniczego nie został zrealizowany tak, jak powinien. <strong>Odpowiedzialność za działania naszego usługodawcy spoczywa na nas</strong> i nie zamierzamy się od niej uchylać.</p>
    <div style="background:#f3efe4;border:1px solid #d9cfae;border-radius:10px;padding:16px;text-align:center;margin:20px 0">
      <div style="font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:#6b5d2e">Państwa bon zakupowy</div>
      <div style="font-size:32px;font-weight:800;color:#3f4624">${esc(voucher)}</div>
      <div style="font-size:13px;color:#5c554b">dwukrotność zapłaconej kwoty${esc(paid)}, przeliczona na euro · ważny do ${esc(deadline)} (czas Lizbony) · można wykorzystywać wielokrotnie</div>
    </div>
    <p style="text-align:center;margin:24px 0"><a href="${esc(input.url)}" style="display:inline-block;background:#454b28;color:#ffffff;text-decoration:none;font-weight:700;padding:14px 28px;border-radius:999px">Wykorzystaj bon</a></p>
    <p>Koszt dostawy jest naliczany osobno i <strong>zawsze widoczny przed płatnością</strong>: standardowa <strong>6,90&nbsp;€</strong> (do 14 dni), szybka <strong>9,90&nbsp;€</strong> (do 7 dni), ekspresowa <strong>14,90&nbsp;€</strong> (do 3 dni). Bon pokrywa produkty; jeśli koszyk przekracza wartość bonu, dopłacają Państwo tylko różnicę i dostawę.</p>
    <p>Zwrotu środków w tej chwili nie możemy zrealizować, ponieważ konto usługodawcy płatniczego zostało zamknięte. Pracujemy nad rozwiązaniem tej sprawy i poinformujemy o postępach. Bon jest rozwiązaniem dostępnym od razu, bez oczekiwania.</p>
    <p style="font-size:13px;color:#5c554b">Jeśli przycisk nie działa, prosimy otworzyć ten link:<br><a href="${esc(input.url)}">${esc(input.url)}</a></p>
    <p>Pytania? Prosimy odpowiedzieć na ten e-mail lub napisać na <a href="mailto:support@e-com.casa">support@e-com.casa</a>, podając numer sprawy <strong>${esc(input.caseRef)}</strong>.</p>
    <p>Z poważaniem,<br>Zespół E-com.casa<br><span style="color:#5c554b;font-size:13px">MGJ EXPERT LTD</span></p>
  </div>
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
