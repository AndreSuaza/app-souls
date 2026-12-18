import "./globals.scss";
import {
  displayFont,
  labelFont,
  titleFont,
} from "@/config/fonts";
import { Provider } from "@/components/ui/providers/Provider";
import { LoadingOverlay } from "@/components/ui/loading/LoadingOverlay";
import { ToastContainer } from "@/components/ui/toast/ToastContainer";
import type { Metadata, Viewport } from "next";
import { GoogleAnalytics } from "@next/third-parties/google";

// Base para resolver las imágenes y enlaces relativos de los metadatos.
export const metadata: Metadata = {
  metadataBase: new URL("https://soulsinxtinction.com"),
  applicationName: "Souls In Xtinction",
};

// Color de la barra del navegador en móvil, según el tema.
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f1fb" },
    { media: "(prefers-color-scheme: dark)", color: "#12061e" },
  ],
};

const themeInitScript = `
(() => {
  try {
    const mode = localStorage.getItem("souls-theme-mode") || "system";
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const shouldUseDark = mode === "dark" || (mode === "system" && prefersDark);
    document.documentElement.classList.toggle("dark", shouldUseDark);
    document.documentElement.dataset.themeMode = mode;
  } catch (error) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const gaId = process.env.NEXT_PUBLIC_GA_ID;

  return (
    <html lang="es" suppressHydrationWarning>
      <body
        className={`${titleFont.variable} ${displayFont.variable} ${labelFont.variable} antialiased`}
      >
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <Provider>
          <LoadingOverlay />
          <ToastContainer />

          {children}
        </Provider>
        {gaId ? <GoogleAnalytics gaId={gaId} /> : null}
      </body>
    </html>
  );
}
