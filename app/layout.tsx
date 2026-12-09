import type { Metadata } from "next";
import { Zen_Kaku_Gothic_New } from "next/font/google";
import "./globals.css";
import { FeedbackProvider } from "@/components/Feedback";

// Gótica arredondada de leitura próxima à usada nos jogos (sem usar a fonte oficial)
const ui = Zen_Kaku_Gothic_New({ subsets: ["latin"], weight: ["400", "500", "700", "900"], variable: "--font-ui" });

export const metadata: Metadata = {
  title: "Pokédex — Caderno de Campo",
  description: "Pokédex inspirada em Pokémon Legends: Arceus, com sprites de cada jogo.",
  icons: { icon: "/pokeball.ico" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={ui.variable}>
      <body><FeedbackProvider>{children}</FeedbackProvider></body>
    </html>
  );
}
