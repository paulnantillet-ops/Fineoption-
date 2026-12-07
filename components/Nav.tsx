import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";

export async function Nav() {
  const user = await getCurrentUser();
  return (
    <header className="container nav">
      <Link href="/" className="logo">
        <span className="logo-mark">€</span> FinOptim
      </Link>
      <nav className="nav-links">
        <Link href="/#tarifs" className="btn btn-link">Tarifs</Link>
        {user ? (
          <Link href="/dashboard" className="btn">Ouvrir l&apos;agent</Link>
        ) : (
          <>
            <Link href="/connexion" className="btn btn-link">Connexion</Link>
            <Link href="/inscription" className="btn">Essayer</Link>
          </>
        )}
      </nav>
    </header>
  );
}
