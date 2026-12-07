import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FinOptim — Votre agent IA pour chaque décision financière",
  description:
    "Abonnement mensuel à un agent IA qui chiffre et compare vos options : épargne, crédit, immobilier, dettes, budget.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
