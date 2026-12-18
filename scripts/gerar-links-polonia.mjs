#!/usr/bin/env node
// Gera links únicos assinados da campanha Polónia (vale 2×, PLN→EUR
// à taxa fixa 4.4434). NÃO envia emails: imprime CSV em stdout.
// Uso:
//   LINK_SIGNING_SECRET=... NEXT_PUBLIC_SITE_URL=https://resolucao.e-com.casa \
//     node scripts/gerar-links-polonia.mjs polonia-126.csv > links-polonia.csv
// Expiração: POLONIA_EXPIRA_EM (ISO 8601) ou, por omissão,
// 24 dez 2026 23:59:59 Europe/Lisbon (= 23:59:59Z, Lisboa=UTC no inverno).
// CSV de entrada: caseRef,nome,email,valor_pln
//   caseRef opcional (derivado do email); valor_pln = pago em PLN (ex.: 196.00).
// CSV de clientes e links NUNCA entram no repo.
import { createHash, createHmac } from "node:crypto";
import { readFileSync } from "node:fs";

const RATE = 4.4434;
const secret = process.env.LINK_SIGNING_SECRET;
const base = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
if (!secret) { console.error("Defina LINK_SIGNING_SECRET"); process.exit(1); }
const file = process.argv[2];
if (!file) { console.error("Uso: node scripts/gerar-links-polonia.mjs <lista.csv>"); process.exit(1); }

const expiresAt = process.env.POLONIA_EXPIRA_EM
  ? Date.parse(process.env.POLONIA_EXPIRA_EM)
  : Date.parse("2026-12-24T23:59:59Z");
if (!Number.isFinite(expiresAt)) { console.error("POLONIA_EXPIRA_EM inválido (ISO 8601)"); process.exit(1); }

function parseCsv(text) {
  const rows = [];
  let row = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { row.push(field); field = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some((c) => c.trim())) rows.push(row);
      row = [];
    } else field += ch;
  }
  row.push(field);
  if (row.some((c) => c.trim())) rows.push(row);
  return rows;
}

const rows = parseCsv(readFileSync(file, "utf8"));
const header = rows[0].map((h) => h.trim().toLowerCase());
console.log("caseRef,nome,email,valor_pln,vale_eur,expira_em,url");
for (const cols of rows.slice(1)) {
  const row = Object.fromEntries(header.map((h, i) => [h, (cols[i] ?? "").trim()]));
  const paidPln = Number((row.valor_pln || "").replace(",", "."));
  if (!row.email || !Number.isFinite(paidPln) || paidPln <= 0) {
    console.error(`Linha inválida ignorada: ${cols.join(",")}`);
    continue;
  }
  const caseRef = row.caseref ||
    "POL-" + createHash("sha256").update(row.email.toLowerCase()).digest("hex").slice(0, 8).toUpperCase();
  const voucherCents = Math.round(((paidPln * 2) / RATE) * 100);
  const payload = {
    t: "polonia",
    c: caseRef,
    v: voucherCents,
    p: Math.round(paidPln * 100),
    ...(row.nome ? { n: row.nome } : {}),
    m: row.email,
    e: Math.floor(expiresAt / 1000),
  };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = createHmac("sha256", secret).update(body).digest("base64url");
  const csvCell = (v) => (/[",]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  console.log(
    [caseRef, row.nome, row.email, paidPln.toFixed(2), (voucherCents / 100).toFixed(2),
     new Date(expiresAt).toISOString(), `${base}/p/${body}.${sig}`]
      .map(csvCell).join(","),
  );
}
