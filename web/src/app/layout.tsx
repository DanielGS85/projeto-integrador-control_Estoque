import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "Kemia · API",
  description: "API de estoque usada pelo aplicativo Kemia.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0a1628" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
