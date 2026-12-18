import type { ShippingMethod } from "./catalog";
export { SHOWCASE_SLUGS } from "./offer-pricing";

// Wszystko, co widzi klient, po polsku: nazwy produktów, dostawa, kwoty.
export function eurPl(cents: number): string {
  return (cents / 100).toLocaleString("pl-PL", { style: "currency", currency: "EUR" });
}
export function plnPl(grosze: number): string {
  return (grosze / 100).toLocaleString("pl-PL", { style: "currency", currency: "PLN" });
}

export const SHIPPING_PL: Record<ShippingMethod, { label: string; estimate: string }> = {
  standard: { label: "Standardowa", estimate: "do 14 dni" },
  rapida: { label: "Szybka", estimate: "do 7 dni" },
  expressa: { label: "Ekspresowa", estimate: "do 3 dni" },
};

export const PRODUCT_NAMES_PL: Record<string, string> = {
  "nuralta-painel-ripado-decorativo": "Panel dekoracyjny lamelowy Nuralta",
  "odem-painel-ripado-ps-anti-humidade": "Panel lamelowy PS odporny na wilgoć, drewno 160×2800",
  "odem-painel-ripado-ps-anti-humidade-160x2800mm-branco-pintavel": "Panel lamelowy PS odporny na wilgoć, biały do malowania 160×2800",
  "odem-painel-ripado-ps-anti-humidade-160x2800mm-madeira-fundo-preto": "Panel lamelowy PS odporny na wilgoć, drewno na czarnym tle 160×2800",
  "odem-painel-ripado-ps-anti-humidade-160x2800mm-madeira-fundo-preto-copy": "Panel lamelowy PS odporny na wilgoć, dąb 160×2800",
  "odem-painel-ripado-ps-anti-humidade-200x2800mm-branco-pintavel": "Panel lamelowy PS odporny na wilgoć, biały zakrzywiony 200×2800",
  "woodupp-akupixel-acoustic-panel-natural-wood-classic-oak-black-felt-60-x-60-cm": "Akupixel panel akustyczny, dąb klasyczny 60×60",
  "odem-painel-ripado-acustico-carvalho-negro": "Decowall Black Oak — czarny dąb",
  "odem-painel-ripado-acustico-carvalho-rustico": "Decowall Smoked Oak — dąb rustykalny",
  "odem-painel-ripado-acustico-odem-decowall-60x60cm": "Decowall panel lamelowy akustyczny 60×60",
  "odem-painel-ripado-acustico-odem-decowall-branco-60x240cm": "Decowall biały 60×240",
  "odem-painel-ripado-acustico-odem-decowall-cinza-60x240cm": "Decowall szary 60×240",
  "odem-painel-ripado-acustico-odem-decowall-preto-60x240cm": "Decowall czarny 60×240",
  "odem-painel-ripado-acustico-odem-decowall-verde-60x240cm": "Decowall zielony 60×240",
  "odem-painel-ripado-acustico-teka": "Decowall teak",
  "odem-painel-ripado-acustico-carvalho": "Decowall dąb",
  "woodupp-akupanel-acoustic-panel-wood-like-southern-oak-grey-felt-240-x-60-cm": "Akupanel Southern Oak 240×60",
  "odem-painel-ripado-wpc-exterior-copy": "Panel lamelowy WPC teak",
  "odem-painel-ripado-wpc-exterior-copy-2": "Panel lamelowy WPC szary",
  "odem-painel-ripado-wpc-exterior-copy-3": "Panel lamelowy WPC ciemnobrązowy",
  "odem-terminal-para-painel-ripado-wpc": "Listwa końcowa do panelu WPC",
  "odem-terminal-externo-para-painel-ripado-wpc": "Narożnik zewnętrzny do panelu WPC",
  "wiz-a60-rgb-comando": "Żarówka WiZ A60 RGB + pilot",
  "ikea-fado-candeeiro-mesa-branco": "FADO lampa stołowa biała",
  "fado-wiz-a60-rgb-comando": "Zestaw FADO + WiZ A60 RGB + pilot",
  "calex-calex-ceiling-light-30cm-12w-600lm-2700k-walnut": "Calex plafon orzechowy 30 cm",
  "calex-calex-modena-wall-light-26cm-black": "Calex Modena kinkiet ścienny",
  "calex-calex-smart-led-strip-3m-rgbic": "Calex taśma LED Smart 3 m RGBIC",
  "calex-bundle-product-8": "Calex szynoprzewód z reflektorami",
  "vibesdelmundo-fazar-pouf": "Puf Fazar",
  "vibesdelmundo-mateu-coffee-table": "Stolik kawowy Mateu",
  "nuralta-kit-instalacao-completo": "Kompletny zestaw montażowy",
  "nuralta-cola-montagem-500g": "Klej montażowy 500 g",
  "nuralta-estilete-retratil": "Nóż wysuwany",
  "nuralta-aplicador-cola-reutilizavel": "Aplikator kleju wielokrotnego użytku",
  "nuralta-fita-led-rgb-3m": "Taśma LED RGB 3 m",
};

export function productNamePl(slug: string, fallback: string): string {
  return PRODUCT_NAMES_PL[slug] ?? fallback;
}
