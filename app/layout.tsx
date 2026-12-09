import type { Metadata } from "next";
import { Cormorant_Garamond, Barlow_Condensed } from "next/font/google";
import "./globals.css";
import { FeedbackProvider } from "@/components/Feedback";

const display = Cormorant_Garamond({ subsets: ["latin"], weight: ["400", "600", "700"], variable: "--font-display" });
const ui = Barlow_Condensed({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-ui" });

export const metadata: Metadata = {
  title: "Pokédex — Caderno de Campo",
  description: "Pokédex inspirada em Pokémon Legends: Arceus, com sprites de cada jogo.",
  icons: { icon: "/pokeball.ico" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${display.variable} ${ui.variable}`}>
      <body><FeedbackProvider>{children}</FeedbackProvider></body>
    </html>
  );
}
