import { Logo } from "./icons";

export function Footer() {
  return (
    <footer className="band foot">
      <div className="wrap">
        <a className="logo" href="/">
          <Logo tone="green" />
          Fineoption
        </a>
        <span>© 2026 Fineoption</span>
        <nav className="foot-links" aria-label="Informations légales">
          <a href="/mentions-legales">Mentions légales</a>
          <a href="/cgv">Conditions générales</a>
          <a href="/confidentialite">Confidentialité</a>
        </nav>
      </div>
    </footer>
  );
}
