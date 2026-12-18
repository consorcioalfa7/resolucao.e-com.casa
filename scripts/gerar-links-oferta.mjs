#!/usr/bin/env node
// Gera links únicos assinados da campanha "Paga 1, leva 2 — 24H".
// Uso:
//   LINK_SIGNING_SECRET=... NEXT_PUBLIC_SITE_URL=https://resolucao.e-com.casa \
//     node scripts/gerar-links-oferta.mjs lista.csv > links-oferta.csv
// Expiração: OFERTA_EXPIRA_EM (ISO 8601) ou, por omissão, agora + 24H.
// Gerar os links no momento do envio para a janela ser mesmo 24H.
// CSV de entrada (cabeçalho): nome,email,encomenda,valor
//   nome/email/encomenda opcionais (saudação e prefill);
//   valor = valor tentado em EUR (ex.: 50 ou 50.00), opcional.
// O CSV de clientes reais NUNCA entra no repo (está no .gitignore).
import { createHash, createHmac } from "node:crypto";
import { readFileSync } from "node:fs";

const secret = process.env.LINK_SIGNING_SECRET;
const base = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
if (!secret) {
  console.error("Defina LINK_SIGNING_SECRET");
  process.exit(1);
}
const file = process.argv[2];
if (!file) {
  console.error("Uso: node scripts/gerar-links-oferta.mjs <lista.csv>");
  process.exit(1);
}

const expiresAt = process.env.OFERTA_EXPIRA_EM
  ? Date.parse(process.env.OFERTA_EXPIRA_EM)
  : Date.now() + 24 * 60 * 60 * 1000;
if (!Number.isFinite(expiresAt)) {
  console.error("OFERTA_EXPIRA_EM inválido (use ISO 8601)");
  process.exit(1);
}

// Parser CSV mínimo com aspas (nomes podem conter vírgulas).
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
console.log("caseRef,nome,email,encomenda,expira_em,url");
for (const cols of rows.slice(1)) {
  const row = Object.fromEntries(header.map((h, i) => [h, (cols[i] ?? "").trim()]));
  if (!row.email && !row.nome) {
    console.error(`Linha sem email nem nome ignorada: ${cols.join(",")}`);
    continue;
  }
  const caseRef =
    "OFE-" +
    createHash("sha256")
      .update(`${row.email}|${row.encomenda}`)
      .digest("hex")
      .slice(0, 8)
      .toUpperCase();
  const attemptedCents = row.valor
    ? Math.round(Number(row.valor.replace(",", ".")) * 100)
    : 0;
  // Mesmo formato de src/lib/offer-token.ts (tipo "bogo", exp em segundos).
  const payload = {
    t: "bogo",
    c: caseRef,
    ...(row.encomenda ? { o: row.encomenda } : {}),
    ...(attemptedCents > 0 ? { a: attemptedCents } : {}),
    ...(row.nome ? { n: row.nome } : {}),
    ...(row.email ? { m: row.email } : {}),
    e: Math.floor(expiresAt / 1000),
  };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = createHmac("sha256", secret).update(body).digest("base64url");
  const csvCell = (v) => (/[",]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  console.log(
    [caseRef, row.nome, row.email, row.encomenda, new Date(expiresAt).toISOString(),
     `${base}/o/${body}.${sig}`].map(csvCell).join(","),
  );
}
