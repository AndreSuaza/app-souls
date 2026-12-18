import { IoLogoWhatsapp, IoStorefrontOutline } from "react-icons/io5";
import { SixButton } from "@/components/ui/six/SixButton";

// Barra de las páginas de producto: dónde comprar y cómo escribirnos.
export function ProductsLayoutBar() {
  return (
    <div className="bg-six-paper font-display text-six-ink">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-center gap-x-4 gap-y-2 px-4 py-3 sm:justify-end sm:px-6 lg:px-8">
        <p className="text-sm font-bold tracking-tight">¿Dónde conseguirlo?</p>
        <SixButton
          href="/tiendas"
          title="Ver hobby centers oficiales"
          size="sm"
          icon={<IoStorefrontOutline />}
        >
          Hobby Centers
        </SixButton>
        <SixButton
          href="https://wa.me/573180726340?text=Hola%2C+me+gustar%C3%ADa+conocer+m%C3%A1s+de+sus+productos"
          external
          title="Contactar por WhatsApp"
          variant="whatsapp"
          size="sm"
          icon={<IoLogoWhatsapp />}
        >
          Escríbenos
        </SixButton>
      </div>
    </div>
  );
}
