# E-com.casa — Página de Resolução

App separada, do zero, **sem base de dados e sem cupões Stripe**.
A página gere o vale (link único assinado, reutilizável até expirar);
a Stripe só cobra a diferença acima do vale + transporte, com checkout
próprio e Payment Element embutido. O estado vive nos metadados Stripe
(`caseRef`), lido pelo admin e exportado em CSV.

Regras: reembolso integral OU vale de 2× o valor pago; escolha até
23 dez 2026 23h59 (Lisboa), vale até 24 dez 2026 23h59; transporte sempre
cobrado fora do vale (standard €6,90 / rápida €9,90 / expressa €14,90);
total nunca é 0; catálogo hardcoded de 36 produtos (stock > 1000).

## Correr localmente

```bash
npm install
cp .env.example .env.local   # preencher com chaves de TESTE da Stripe
npm run dev                  # http://localhost:3000
npm test
npm run build
```

Links curtos: o email leva `https://resolucao.e-com.casa/r/<token>`
(token v2 compacto, chaves curtas; tokens v1 antigos continuam válidos
em `/resolucao?token=...`). O CSV de casos aceita colunas opcionais
`name,email` para pré-preenchimento; com `chargeId`/`paymentIntentId` e
`STRIPE_SECRET_KEY`, o servidor busca billing/shipping da cobrança
original à Stripe e pré-preenche nome, email, telefone e morada
(editáveis pelo cliente, só dados do próprio caso).

Email profissional: `src/lib/email-template.ts` gera HTML com botão
"Escolher a minha resolução" + alternativa em texto, remetente/reply-to
`support@e-com.casa` (exemplo renderizado em `docs/email-exemplo.html`).
Nada é enviado pela app — quem dispara (Resend/Gmail) usa subject/html/text.

Gerar um link de teste:

```bash
LINK_SIGNING_SECRET=<o mesmo do .env.local> \
NEXT_PUBLIC_SITE_URL=http://localhost:3000 \
node scripts/gerar-links.mjs scripts/casos-exemplo.csv
```

## Variáveis de ambiente

Ver `.env.example`: `STRIPE_SECRET_KEY`,
`NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`,
`LINK_SIGNING_SECRET`, `RESEND_API_KEY`, `ADMIN_PASSWORD`,
`NEXT_PUBLIC_SITE_URL`. Nenhum valor real no repo.

## Entrada em produção

1. Criar repo **privado** novo e fazer push deste código (sem `.env*`,
   sem CSV de casos reais — já estão no `.gitignore`).
2. Ligar o repo a uma **team Vercel operacional** (não a team pausada) e
   apontar o subdomínio `resolucao.e-com.casa` (DNS).
3. Definir as env na Vercel com chaves **live** da conta Stripe que tem as
   cobranças E-com.casa; gerar `LINK_SIGNING_SECRET` e `ADMIN_PASSWORD`
   novos e fortes.
4. Na Stripe, criar webhook para
   `https://resolucao.e-com.casa/api/stripe/webhook` (eventos
   `payment_intent.succeeded`, `payment_intent.payment_failed`,
   `charge.refunded`) e copiar o signing secret para
   `STRIPE_WEBHOOK_SECRET`.
5. Testar primeiro em **modo test** da Stripe: gerar link com
   `scripts/casos-exemplo.csv`, pagar com cartão de teste `4242 4242 4242 4242`,
   confirmar metadados no Dashboard e a linha no `/admin` + CSV.
6. Gerar os links reais a partir do CSV de casos (fora do repo) e colar
   cada URL no email personalizado correspondente. Enviar por prioridade,
   nunca BCC em massa.
7. Lembretes a 21 e 23 dez só para quem não respondeu. Depois de 24 dez,
   manter provisão para reembolsos de quem não usou o vale.

## Estrutura

- `src/lib/catalog.ts` — 36 produtos, transporte, packs (hardcoded)
- `src/lib/pricing.ts` — cálculo do total (servidor manda nos preços)
- `src/lib/token.ts` — link único assinado HMAC v2 compacto (+ v1) e prazos
- `src/app/r/[token]` — rota curta do link do email
- `src/lib/prefill.ts` — pré-preenchimento a partir da cobrança Stripe/token
- `src/lib/email-template.ts` — email HTML com botão + texto
- `src/app/resolucao` — página do cliente (escolha, grelha, checkout)
- `src/app/api/checkout` — PaymentIntent diferença + transporte
- `src/app/api/refund` — reembolso sobre a cobrança original
- `src/app/api/formulario` — casos sem correspondência (Resend)
- `src/app/api/stripe/webhook` — verificação de assinatura + log
- `src/app/admin` — registos Stripe por caseRef + export CSV
- `scripts/gerar-links.mjs` — emite URLs assinados a partir de CSV

## Campanha 50% em tudo por 48H (clientes já reembolsados)

Variante isolada das outras duas: rota `/m/<token>` com token assinado
tipo `metade` (não serve em `/o/` paga-1-leva-2 nem em `/r/` resolução,
e vice-versa), expiração = envio + 48H gravada no token. Mesma montra
de Natal (lâmpadas primeiro, ripados, instalação no fim); desconto de
50% em cada artigo calculado no servidor
(`src/lib/half-pricing.ts`: unidade a pagar = `Math.round(unitCents/2)`,
meio cêntimo arredonda para cima); transporte €6,90/€9,90/€14,90
sempre cobrado fora do desconto; total nunca é 0. Checkout Stripe
embutido em `/api/metade/checkout`, metadata
`campaign: reembolsados-50-48h`.

Email próprio em `src/lib/email-reembolsados.ts` (confirma o reembolso,
5–10 dias úteis, sem obrigação; imagens lâmpada+ripado alojadas no
domínio, as mesmas do email-oferta; exemplo renderizado em
`docs/email-reembolsados-exemplo.html`). Nada é enviado pela app.

Gerar links no momento do envio (janela de 48H), a partir do CSV
privado fora do repo (`caseRef,nome,email,encomenda,reembolsado_eur`;
exemplo fictício em `scripts/exemplo-reembolsados.csv`):

```bash
LINK_SIGNING_SECRET=<segredo> \
NEXT_PUBLIC_SITE_URL=https://resolucao.e-com.casa \
node scripts/gerar-links-reembolsados.mjs reembolsados-12.csv > links-reembolsados.csv
```

O script só imprime em stdout — não grava links nem segredos.
