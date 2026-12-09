import type { ReactNode } from "react";
import { Footer } from "./Footer";
import { Logo } from "./icons";

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <>
      <div className="hero band legal-top">
        <div className="wrap">
          <header className="topbar">
            <a className="logo" href="/">
              <Logo />
              Fineoption
            </a>
            <a className="btn lime push" href="/#outil">
              Retour au site
            </a>
          </header>
        </div>
      </div>
      <main className="band">
        <article className="legal">
          <h1>{title}</h1>
          <p className="cap">Dernière mise à jour&nbsp;: {updated}</p>
          <p className="todo-note">
            Modèle à compléter : remplace chaque passage entre crochets avant d’ouvrir le site au public, et fais relire
            ce texte par un professionnel si tu as un doute.
          </p>
          {children}
        </article>
      </main>
      <Footer />
    </>
  );
}

/** Passage à compléter, bien visible. */
export function Todo({ children }: { children: ReactNode }) {
  return <span className="todo">[{children}]</span>;
}
