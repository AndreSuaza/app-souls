import { IoLogoWhatsapp, IoStorefrontOutline } from "react-icons/io5";
import { SixLinkCard } from "@/components/ui/six/SixLinkCard";

// Barra de las páginas de producto: dónde comprar y cómo escribirnos.
export function ProductsLayoutBar() {
  return (
    <div className="bg-six-paper font-display text-six-ink">
      <div className="mx-auto w-full max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
        <p className="mb-2.5 text-lg font-extrabold tracking-[-0.03em]">
          ¿Dónde conseguirlo?
        </p>
        <div className="flex flex-col gap-3 sm:flex-row [&>a]:sm:w-[420px]">
          <SixLinkCard
            href="/tiendas"
            title="Centros de Experiencia"
            description="Encuentra la tienda oficial más cercana."
            icon={<IoStorefrontOutline />}
          />
          <SixLinkCard
            href="https://wa.me/573180726340?text=Hola%2C+me+gustar%C3%ADa+conocer+m%C3%A1s+de+sus+productos"
            external
            title="Escríbenos"
            description="Te atendemos por WhatsApp."
            icon={<IoLogoWhatsapp />}
            tone="whatsapp"
          />
        </div>
      </div>
    </div>
  );
}
