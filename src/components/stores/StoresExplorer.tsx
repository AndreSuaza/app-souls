"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import type { ReadonlyURLSearchParams } from "next/navigation";
import { PaginationLine } from "@/components/ui/pagination/paginationLine";
import { getStoresByDistanceAction } from "@/actions";
import { StoreListCard } from "./StoreListCard";
import { StoresMap } from "./StoresMap";

interface StoreItem {
  id: string;
  name: string;
  slug: string;
  city: string;
  address: string;
  country: string;
  phone: string;
  lat: number;
  lgn: number;
  url: string;
  distanceKm: number;
}

interface StoresData {
  stores: StoreItem[];
  markers: StoreItem[];
  totalCount: number;
  perPage: number;
  totalPage: number;
  currentPage: number;
}

interface Props {
  initialData: StoresData;
  initialPosition: { lat: number; lng: number };
}

const EMPTY_SEARCH_PARAMS = new URLSearchParams() as ReadonlyURLSearchParams;
const COLOMBIA_CENTER = { lat: 4.5709, lng: -74.2973 };

export function StoresExplorer({ initialData, initialPosition }: Props) {
  const [data, setData] = useState<StoresData>(initialData);
  const [position, setPosition] = useState(initialPosition);
  const [mapCenter] = useState(COLOMBIA_CENTER);
  const [isPending, startTransition] = useTransition();
  const lastPositionRef = useRef(initialPosition);

  const loadStores = useCallback(
    (page: number, nextPosition: { lat: number; lng: number }) => {
      startTransition(async () => {
        const result = await getStoresByDistanceAction({
          lat: nextPosition.lat,
          lng: nextPosition.lng,
          page,
          perPage: initialData.perPage,
        });
        setData(result);
      });
    },
    [initialData.perPage, startTransition],
  );

  useEffect(() => {
    if (!navigator.geolocation) return;

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };

        // Evita reordenar si la ubicación es casi igual al fallback.
        const deltaLat = Math.abs(next.lat - lastPositionRef.current.lat);
        const deltaLng = Math.abs(next.lng - lastPositionRef.current.lng);
        if (deltaLat < 0.0001 && deltaLng < 0.0001) return;

        lastPositionRef.current = next;
        setPosition(next);
        loadStores(1, next);
      },
      () => {
        // Si el usuario niega permisos, se mantiene el fallback inicial.
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }, [loadStores]);

  const handlePageChange = (page: number) => {
    loadStores(page, position);
  };

  return (
    <section className="mx-auto w-full max-w-[1400px] px-3 py-8 sm:px-6 lg:px-8 lg:py-10">
      <div>
        {/* En escritorio la lista se desplaza por dentro y el mapa queda fijo al lado. */}
        <div className="grid gap-5 lg:h-[calc(100vh-110px)] lg:min-h-[560px] lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <aside className="order-2 flex flex-col overflow-hidden lg:order-1 lg:min-h-0">
            <div className="flex-1 overflow-y-auto px-1 pb-4 lg:pr-3">
              <div className="space-y-3">
                {data.stores.map((store) => (
                  <StoreListCard key={store.id} store={store} />
                ))}
              </div>
            </div>

            <div className="pt-2">
              <PaginationLine
                totalPages={data.totalPage}
                currentPage={data.currentPage}
                pathname=""
                searchParams={EMPTY_SEARCH_PARAMS}
                onPageChange={handlePageChange}
              />
            </div>
          </aside>

          <div className="relative order-1 h-[60vh] overflow-hidden rounded-[2rem] shadow-six-pop lg:order-2 lg:h-full">
            <StoresMap
              center={mapCenter}
              zoom={5}
              markers={data.markers}
              className={`h-full w-full ${isPending ? "opacity-80" : ""}`}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
