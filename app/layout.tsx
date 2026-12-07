import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FinOptim — L'agent IA qui optimise chaque dépense",
  description:
    "Abonnement mensuel à un agent IA qui trouve les meilleures offres pour vos courses, vacances, achats et décisions financières.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
