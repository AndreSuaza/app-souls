import { ConfirmationModalHost } from "@/components/ui/modal/ConfirmationModalHost";
import { SiteFooter } from "@/components/ui/footer/SiteFooter";
import { Sidebar } from "@/components/ui/sidebar/Sidebar";
import { TopMenu } from "@/components/ui/top-menu/TopMenu";
import moment from "moment";
import "moment/locale/es";

export default function SixLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  moment.locale("es");
  return (
    <>
      {/* Los avisos y la pantalla de carga ya los pone el layout raíz. */}
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-full focus:bg-six-yel focus:px-5 focus:py-3 focus:text-sm focus:font-bold focus:text-six-night"
      >
        Saltar al contenido
      </a>
      <ConfirmationModalHost />
      <TopMenu />
      <Sidebar />
      {/* Cada página trae su propio <main>; aquí solo va el ancla del salto. */}
      <div id="contenido">{children}</div>
      <SiteFooter />
    </>
  );
}
