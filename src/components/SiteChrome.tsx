"use client";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export default function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const campanha = pathname === "/campanha" || pathname?.startsWith("/campanha/");
  return (
    <>
      <div className="announcement">
        {campanha
          ? "Boas festas — campanha de Fim de Ano E-com.casa: 50% em tudo."
          : "Boas festas — estamos a resolver as encomendas afetadas. Escolha até 23 de dezembro, vale até 24 de dezembro às 23h59 (Lisboa)."}
      </div>
      <header className="site-header">
        <a className="wordmark" href="https://www.e-com.casa">
          <span className="house-mark" aria-hidden>⌂</span> E-com.casa
        </a>
        <span className="header-note">{campanha ? "Campanha de Fim de Ano" : "Resolução de encomendas"}</span>
      </header>
      <main>{children}</main>
      <footer className="site-footer">
        <p className="wordmark light">E-com.casa</p>
        <p>
          Dúvidas? Escreva-nos para{" "}
          <a href="mailto:support@e-com.casa">support@e-com.casa</a>
          {campanha ? "." : " com a referência do seu caso."}
        </p>
        <p className="footer-small">
          {campanha
            ? "MGJ EXPERT LTD · Campanha de Fim de Ano. Preços e condições na página da campanha."
            : "MGJ EXPERT LTD · O vale é utilizável até 24 de dezembro de 2026 às 23h59 (Lisboa). A expiração do vale não apaga o seu direito ao reembolso — fale connosco."}
        </p>
      </footer>
    </>
  );
}
