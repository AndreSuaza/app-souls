import { IoLogoWhatsapp, IoStorefrontOutline } from "react-icons/io5";
import { SixButton } from "@/components/ui/six/SixButton";

interface StoreRow {
  id: string;
  name: string;
  slug: string;
  city: string;
  address: string;
  phone: string;
}

interface Props {
  stores: StoreRow[];
}

const headClassName =
  "px-4 py-3 text-left font-label text-[11px] font-normal text-six-mut";

// Tabla de sedes para pantallas medianas en adelante. En móvil se usan
// las tarjetas apiladas de StoreListCard.
export function StoresTable({ stores }: Props) {
  return (
    <div className="overflow-hidden rounded-2xl bg-six-surface shadow-six-soft">
      <table className="w-full border-collapse text-sm">
        <thead className="border-b border-six-ink/10">
          <tr>
            <th scope="col" className={headClassName}>
              Nombre
            </th>
            <th scope="col" className={headClassName}>
              Ciudad
            </th>
            <th scope="col" className={headClassName}>
              Dirección
            </th>
            <th scope="col" className={headClassName}>
              Teléfono
            </th>
            <th scope="col" className={`${headClassName} text-right`}>
              <span className="sr-only">Acciones</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {stores.map((store) => {
            const phoneDigits = store.phone?.replace(/\D/g, "");

            return (
              <tr
                key={store.id}
                className="border-b border-six-ink/5 transition-colors last:border-b-0 hover:bg-six-ink/[0.03]"
              >
                <th
                  scope="row"
                  className="px-4 py-3 text-left text-base font-extrabold tracking-[-0.02em]"
                >
                  {store.name}
                </th>
                <td className="px-4 py-3 text-six-mag">{store.city}</td>
                <td className="px-4 py-3 text-six-mut">{store.address}</td>
                <td className="whitespace-nowrap px-4 py-3 font-label text-xs text-six-mut">
                  {store.phone || "Sin teléfono"}
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <SixButton
                      href={`/tiendas/${store.slug}`}
                      title={`Ver detalles de ${store.name}`}
                      variant="dark"
                      size="sm"
                      icon={<IoStorefrontOutline />}
                    >
                      Ver sede
                    </SixButton>
                    {phoneDigits ? (
                      <SixButton
                        href={`https://wa.me/${phoneDigits}`}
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
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
