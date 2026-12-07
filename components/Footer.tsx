export function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <p>
          © {new Date().getFullYear()} FinOptim. FinOptim est un outil d&apos;information et d&apos;aide à la décision ; il ne
          constitue pas un conseil en investissement personnalisé au sens de la réglementation (CIF). Les performances passées ne
          préjugent pas des performances futures. Tout investissement comporte un risque de perte en capital.
        </p>
      </div>
    </footer>
  );
}
