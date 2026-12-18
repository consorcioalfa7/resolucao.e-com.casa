#!/usr/bin/env node
// Gera links únicos assinados a partir de um CSV de casos.
// Uso:
//   LINK_SIGNING_SECRET=... NEXT_PUBLIC_SITE_URL=https://resolucao.e-com.casa \
//     node scripts/gerar-links.mjs casos.csv > links-gerados.csv
// CSV de entrada (cabeçalho): caseRef,orderNumber,paidAmountCents,chargeId,paymentIntentId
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
  const payload = {
    caseRef: row.caseRef,
    orderNumber: row.orderNumber,
    paidAmountCents: Number(row.paidAmountCents),
    ...(row.chargeId ? { chargeId: row.chargeId } : {}),
    ...(row.paymentIntentId ? { paymentIntentId: row.paymentIntentId } : {}),
    exp: VOUCHER_DEADLINE,
  };
  if (!payload.caseRef || !payload.orderNumber || !(payload.paidAmountCents > 0)) {
    console.error(`Linha inválida ignorada: ${line}`);
    continue;
  }
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = createHmac("sha256", secret).update(body).digest("base64url");
  console.log(`${payload.caseRef},${payload.orderNumber},${base}/resolucao?token=${body}.${sig}`);
}
