import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Resolução da sua encomenda — E-com.casa",
  description:
    "Escolha entre reembolso integral ou vale de compra em dobro. E-com.casa.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-PT">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <div className="announcement">
          Boas festas — estamos a resolver as encomendas afetadas. Escolha até
          23 de dezembro, vale até 24 de dezembro às 23h59 (Lisboa).
        </div>
        <header className="site-header">
          <a className="wordmark" href="https://www.e-com.casa">
            <span className="house-mark" aria-hidden>
              ⌂
            </span>{" "}
            E-com.casa
          </a>
          <span className="header-note">Resolução de encomendas</span>
        </header>
        <main>{children}</main>
        <footer className="site-footer">
          <p className="wordmark light">E-com.casa</p>
          <p>
            Dúvidas? Escreva-nos para{" "}
            <a href="mailto:support@e-com.casa">support@e-com.casa</a> com a
            referência do seu caso.
          </p>
          <p className="footer-small">
            MGJ EXPERT LTD · O vale é utilizável até 24 de dezembro de 2026 às
            23h59 (Lisboa). A expiração do vale não apaga o seu direito ao
            reembolso — fale connosco.
          </p>
        </footer>
      </body>
    </html>
  );
}
