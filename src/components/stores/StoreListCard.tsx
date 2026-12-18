import { IoLogoWhatsapp, IoStorefrontOutline } from "react-icons/io5";
import { SixButton } from "@/components/ui/six/SixButton";

interface StoreListItem {
  id: string;
  name: string;
  slug: string;
  city: string;
  address: string;
  country: string;
  phone: string;
}

interface Props {
  store: StoreListItem;
}

export function StoreListCard({ store }: Props) {
  const phoneDigits = store.phone?.replace(/\D/g, "");
  const whatsappUrl = phoneDigits ? `https://wa.me/${phoneDigits}` : null;

  return (
    <article className="rounded-[1.5rem] bg-six-surface p-4 shadow-six-soft">
      <p className="font-label text-[11px] text-six-mag">
        {store.city}, {store.country}
      </p>
      <h3 className="mt-1 text-xl font-extrabold leading-tight tracking-[-0.03em]">
        {store.name}
      </h3>
      <p className="mt-1 text-sm text-six-mut">{store.address}</p>
      {store.phone ? (
        <p className="mt-0.5 font-label text-xs text-six-mut">{store.phone}</p>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        <SixButton
          href={`/tiendas/${store.slug}`}
          title={`Ver detalles de ${store.name}`}
          variant="dark"
          size="sm"
          icon={<IoStorefrontOutline />}
        >
          Ver sede
        </SixButton>
        {whatsappUrl ? (
          <SixButton
            href={whatsappUrl}
            external
            title={`Contactar a ${store.name} por WhatsApp`}
            variant="whatsapp"
            size="sm"
            icon={<IoLogoWhatsapp />}
          >
            WhatsApp
          </SixButton>
        ) : null}
      </div>
    </article>
  );
}
