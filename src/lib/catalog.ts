// Catálogo hardcoded da campanha de resolução. Preços finais em cêntimos.
// Stock > 1000 em todos (confirmado pela operação). Sem base de dados.
export type Category = "ripados" | "casa" | "instalacao";

export interface Product {
  slug: string;
  name: string;
  priceCents: number;
  category: Category;
  image: string | null;
  stock: number;
}

// Imagens locais em public/ — independente da loja (team Vercel pausada).
const img = (path: string) => path;

function p(
  slug: string,
  name: string,
  priceCents: number,
  category: Category,
  image: string | null,
): Product {
  return { slug, name, priceCents, category, image, stock: 1000 };
}

export const PRODUCTS: Product[] = [
  // --- Ripados ---
  p("nuralta-painel-ripado-decorativo", "Painel Ripado Decorativo Nuralta", 990, "ripados",
    "https://www.nuraltainteriores.online/pt/images/img8.webp"),
  p("odem-painel-ripado-ps-anti-humidade", "Painel Ripado PS Anti-Humidade Madeira 160×2800", 1002, "ripados",
    "https://cdn.shopify.com/s/files/1/0332/1711/8340/files/3_dd10a5a3-18f0-41cc-8f5d-4702a4de3805.jpg?v=1786359718"),
  p("odem-painel-ripado-ps-anti-humidade-160x2800mm-branco-pintavel", "Painel Ripado PS Anti-Humidade Branco Pintável 160×2800", 1002, "ripados",
    "https://cdn.shopify.com/s/files/1/0332/1711/8340/files/5_bd5f9816-df4f-4eac-b013-b2b5effee04c.jpg?v=1786365541"),
  p("odem-painel-ripado-ps-anti-humidade-160x2800mm-madeira-fundo-preto", "Painel Ripado PS Anti-Humidade Madeira Fundo Preto 160×2800", 1002, "ripados",
    "https://cdn.shopify.com/s/files/1/0332/1711/8340/files/4_42bf285b-4bbb-43fe-86ef-ec52f1a1b2ab.jpg?v=1786363792"),
  p("odem-painel-ripado-ps-anti-humidade-160x2800mm-madeira-fundo-preto-copy", "Painel Ripado PS Anti-Humidade Carvalho 160×2800", 1002, "ripados",
    "https://cdn.shopify.com/s/files/1/0332/1711/8340/files/2_551ba78d-cd65-4bb6-80d6-b393249740b8.png?v=1786528340"),
  p("odem-painel-ripado-ps-anti-humidade-200x2800mm-branco-pintavel", "Painel Ripado PS Anti-Humidade Branco Curvo 200×2800", 1068, "ripados",
    "https://cdn.shopify.com/s/files/1/0332/1711/8340/files/6_bfcf332d-5d9d-4a71-8e37-985974bab859.jpg?v=1786365862"),
  p("woodupp-akupixel-acoustic-panel-natural-wood-classic-oak-black-felt-60-x-60-cm", "Akupixel Painel Acústico Carvalho Clássico 60×60", 2160, "ripados",
    "https://cdn.shopify.com/s/files/1/0956/1561/5323/files/2001_akupanel_60_original_classicoak_blackfelt_01.jpg?v=1777062015"),
  p("odem-painel-ripado-acustico-carvalho-negro", "Decowall Black Oak — Carvalho Negro", 3420, "ripados",
    "https://cdn.shopify.com/s/files/1/0332/1711/8340/files/9-7.jpg?v=1718721446"),
  p("odem-painel-ripado-acustico-carvalho-rustico", "Decowall Smoked Oak — Carvalho Rústico", 3420, "ripados",
    "https://cdn.shopify.com/s/files/1/0332/1711/8340/files/5-2.jpg?v=1727437521"),
  p("odem-painel-ripado-acustico-odem-decowall-60x60cm", "Decowall Painel Ripado Acústico 60×60", 3762, "ripados",
    "https://cdn.shopify.com/s/files/1/0332/1711/8340/files/Weixin_Image_2025-07-03_110638_524.jpg?v=1751806669"),
  p("odem-painel-ripado-acustico-odem-decowall-branco-60x240cm", "Decowall Branco 60×240", 3780, "ripados",
    "https://cdn.shopify.com/s/files/1/0332/1711/8340/files/bai-2.jpg?v=1754402774"),
  p("odem-painel-ripado-acustico-odem-decowall-cinza-60x240cm", "Decowall Cinza 60×240", 3780, "ripados",
    "https://cdn.shopify.com/s/files/1/0332/1711/8340/files/hui-2.jpg?v=1755082407"),
  p("odem-painel-ripado-acustico-odem-decowall-preto-60x240cm", "Decowall Preto 60×240", 3780, "ripados",
    "https://cdn.shopify.com/s/files/1/0332/1711/8340/files/hei-3.jpg?v=1754401559"),
  p("odem-painel-ripado-acustico-odem-decowall-verde-60x240cm", "Decowall Verde 60×240", 3780, "ripados",
    "https://cdn.shopify.com/s/files/1/0332/1711/8340/files/DEWVR-painelAcustico.png?v=1754404002"),
  p("odem-painel-ripado-acustico-teka", "Decowall Teka", 4140, "ripados",
    "https://cdn.shopify.com/s/files/1/0332/1711/8340/files/ODEM_Painel_Acustico-Teka-4.jpg?v=1751806418"),
  p("odem-painel-ripado-acustico-carvalho", "Decowall Carvalho", 4140, "ripados",
    "https://cdn.shopify.com/s/files/1/0332/1711/8340/files/Odem-Decowall-01-teka.jpg?v=1721925705"),
  p("woodupp-akupanel-acoustic-panel-wood-like-southern-oak-grey-felt-240-x-60-cm", "Akupanel Southern Oak 240×60", 6540, "ripados",
    "https://cdn.shopify.com/s/files/1/0956/1561/5323/files/akupanel_southern_oak_grey_felt_1.jpg?v=1780305609"),
  p("odem-painel-ripado-wpc-exterior-copy", "Painel Ripado WPC Teca", 8136, "ripados",
    "https://cdn.shopify.com/s/files/1/0332/1711/8340/files/6_5e76a2ac-ba48-4293-8149-733cbe679bba.jpg?v=1786372098"),
  p("odem-painel-ripado-wpc-exterior-copy-2", "Painel Ripado WPC Cinza", 8136, "ripados",
    "https://cdn.shopify.com/s/files/1/0332/1711/8340/files/8_bb9d354e-633d-40cf-a2c1-551cd39d4414.jpg?v=1786372098"),
  p("odem-painel-ripado-wpc-exterior-copy-3", "Painel Ripado WPC Castanho Escuro", 8136, "ripados",
    "https://cdn.shopify.com/s/files/1/0332/1711/8340/files/9_74de2047-b4c7-4690-aecc-80c418c41fd0.jpg?v=1786372098"),
  p("odem-terminal-para-painel-ripado-wpc", "Terminal para Painel Ripado WPC", 744, "ripados",
    "https://cdn.shopify.com/s/files/1/0332/1711/8340/files/Slide5_d92805db-1f0d-4e76-b8e1-2b7621d7924b.png?v=1762969142"),
  p("odem-terminal-externo-para-painel-ripado-wpc", "Ângulo Externo para Painel Ripado WPC", 1194, "ripados",
    "https://cdn.shopify.com/s/files/1/0332/1711/8340/files/Slide4_b69bec14-cc8c-4460-a3cb-a0e8c4e36cc0.png?v=1763032254"),
  // --- Casa ---
  p("wiz-a60-rgb-comando", "Lâmpada WiZ A60 RGB + Comando", 540, "casa",
    img("/images/offers/fado/wiz-rgb-comando.png")),
  p("ikea-fado-candeeiro-mesa-branco", "FADO Candeeiro de Mesa Branco", 839, "casa",
    img("/images/offers/fado/product.webp")),
  p("fado-wiz-a60-rgb-comando", "Kit FADO + WiZ A60 RGB + Comando", 1259, "casa",
    img("/images/offers/fado/kit-apresentacao-v2.png")),
  p("calex-calex-ceiling-light-30cm-12w-600lm-2700k-walnut", "Calex Plafonier Nogueira 30 cm", 1499, "casa",
    img("/images/catalog/suppliers/calex-calex-ceiling-light-30cm-12w-600lm-2700k-walnut/0.webp")),
  p("calex-calex-modena-wall-light-26cm-black", "Calex Modena Aplique de Parede", 2099, "casa",
    img("/images/catalog/suppliers/calex-calex-modena-wall-light-26cm-black/0.webp")),
  p("calex-calex-smart-led-strip-3m-rgbic", "Calex Fita LED Smart 3 m RGBIC", 3299, "casa",
    img("/images/catalog/suppliers/calex-calex-smart-led-strip-3m-rgbic/0.webp")),
  p("calex-bundle-product-8", "Calex Tracklight Smart 2 m · 4 spots GU10", 4799, "casa",
    img("/images/catalog/suppliers/calex-bundle-product-8/0.webp")),
  p("vibesdelmundo-fazar-pouf", "Pouf Fazar", 6990, "casa",
    img("/images/catalog/suppliers/vibesdelmundo-fazar-pouf/0.webp")),
  p("vibesdelmundo-mateu-coffee-table", "Mesa de Centro Mateu Teca/Rattan", 11940, "casa",
    img("/images/catalog/suppliers/vibesdelmundo-mateu-coffee-table/0.webp")),
  // --- Instalação ---
  p("nuralta-kit-instalacao-completo", "Kit de Instalação Completo", 1090, "instalacao",
    img("/images/nuralta-accessories/kit-1.png")),
  p("nuralta-cola-montagem-500g", "Cola de Montagem 500 g", 590, "instalacao",
    img("/images/nuralta-accessories/cola-montagem.png")),
  p("nuralta-estilete-retratil", "X-ato Retrátil", 390, "instalacao",
    img("/images/nuralta-accessories/estilete.png")),
  p("nuralta-aplicador-cola-reutilizavel", "Aplicador de Cola Reutilizável", 590, "instalacao",
    img("/images/nuralta-accessories/aplicador-cola.png")),
  p("nuralta-fita-led-rgb-3m", "Fita LED RGB 3 m", 590, "instalacao",
    img("/images/nuralta-accessories/fita-led-1.png")),
];

export const PRODUCT_BY_SLUG = new Map(PRODUCTS.map((prod) => [prod.slug, prod]));

export const KIT_SLUG = "nuralta-kit-instalacao-completo";

export type ShippingMethod = "standard" | "rapida" | "expressa";

export const SHIPPING: Record<
  ShippingMethod,
  { label: string; cents: number; estimate: string }
> = {
  standard: { label: "Standard", cents: 690, estimate: "até 14 dias" },
  rapida: { label: "Rápida", cents: 990, estimate: "até 7 dias" },
  expressa: { label: "Expressa", cents: 1490, estimate: "até 3 dias" },
};

export interface Pack {
  voucherCents: number;
  title: string;
  items: { slug: string; qty: number }[];
}

// Packs ligeiramente acima dos valores típicos de vale: há sempre uma
// pequena diferença a pagar além do transporte.
export const PACKS: Pack[] = [
  {
    voucherCents: 4000,
    title: "Parede ripada essencial",
    items: [{ slug: "odem-painel-ripado-acustico-teka", qty: 1 }],
  },
  {
    voucherCents: 7000,
    title: "Parede Nuralta completa",
    items: [
      { slug: "nuralta-painel-ripado-decorativo", qty: 7 },
      { slug: "nuralta-cola-montagem-500g", qty: 1 },
    ],
  },
  {
    voucherCents: 10000,
    title: "Parede ripada completa",
    items: [
      { slug: "nuralta-painel-ripado-decorativo", qty: 10 },
      { slug: KIT_SLUG, qty: 1 },
    ],
  },
  {
    voucherCents: 15000,
    title: "Sala renovada",
    items: [
      { slug: "vibesdelmundo-mateu-coffee-table", qty: 1 },
      { slug: "odem-painel-ripado-acustico-carvalho-negro", qty: 1 },
    ],
  },
];
