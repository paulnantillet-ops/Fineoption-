import "@fontsource-variable/inter";
import "@fontsource/inter-tight/600.css";
import "@fontsource/inter-tight/700.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Fineoption : la meilleure option pour chaque dépense",
  description:
    "Dis ce que tu veux faire, ton budget et ta ville. Fineoption cherche les prix du jour, te montre où aller et ce qu’il te restera.",
};

export const viewport: Viewport = {
  themeColor: "#00463c",
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
