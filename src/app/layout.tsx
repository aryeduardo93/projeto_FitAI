import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "fitAI",
  description: "Treinos e evolução com inteligência artificial.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className="dark">
      <body>{children}</body>
    </html>
  );
}
