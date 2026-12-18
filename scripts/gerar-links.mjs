#!/usr/bin/env node
// Gera links únicos assinados a partir de um CSV de casos.
// Uso:
//   LINK_SIGNING_SECRET=... NEXT_PUBLIC_SITE_URL=https://resolucao.e-com.casa \
//     node scripts/gerar-links.mjs casos.csv > links-gerados.csv
// CSV de entrada (cabeçalho): caseRef,orderNumber,paidAmountCents,chargeId,paymentIntentId,name,email (name/email opcionais, pré-preenchem a página)
// O CSV de casos reais NUNCA entra no repo (está no .gitignore).
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";

const secret = process.env.LINK_SIGNING_SECRET;
const base = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
if (!secret) {
  console.error("Defina LINK_SIGNING_SECRET");
  process.exit(1);
}
const file = process.argv[2];
if (!file) {
  console.error("Uso: node scripts/gerar-links.mjs <casos.csv>");
  process.exit(1);
}

const VOUCHER_DEADLINE = Date.UTC(2026, 11, 24, 23, 59, 59);
const lines = readFileSync(file, "utf8").trim().split(/\r?\n/);
const header = lines[0].split(",").map((h) => h.trim());
console.log("caseRef,orderNumber,url");
for (const line of lines.slice(1)) {
  if (!line.trim()) continue;
  const cols = line.split(",").map((c) => c.trim());
  const row = Object.fromEntries(header.map((h, i) => [h, cols[i] ?? ""]));
  // Token v2 compacto (chaves curtas, exp em segundos) + rota curta /r/
  const payload = {
    c: row.caseRef,
    o: row.orderNumber,
    a: Number(row.paidAmountCents),
    ...(row.chargeId ? { ch: row.chargeId } : {}),
    ...(row.paymentIntentId ? { pi: row.paymentIntentId } : {}),
    ...(row.name ? { n: row.name } : {}),
    ...(row.email ? { m: row.email } : {}),
    e: Math.floor(VOUCHER_DEADLINE / 1000),
  };
  if (!payload.c || !payload.o || !(payload.a > 0)) {
    console.error(`Linha inválida ignorada: ${line}`);
    continue;
  }
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = createHmac("sha256", secret).update(body).digest("base64url");
  console.log(`${payload.c},${payload.o},${base}/r/${body}.${sig}`);
}
