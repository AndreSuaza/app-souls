"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import type { ReadonlyURLSearchParams } from "next/navigation";
import { PaginationLine } from "@/components/ui/pagination/paginationLine";
import { getStoresByDistanceAction } from "@/actions";
import { StoreListCard } from "./StoreListCard";
import { StoresMap } from "./StoresMap";
import { StoresTable } from "./StoresTable";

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
    <section className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      {/* El mapa ocupa todo el ancho y la lista de sedes va debajo. */}
      <div className="relative h-[55vh] min-h-[320px] overflow-hidden rounded-2xl shadow-six-pop lg:h-[60vh]">
        <StoresMap
          center={mapCenter}
          zoom={5}
          markers={data.markers}
          className={`h-full w-full ${isPending ? "opacity-80" : ""}`}
        />
      </div>

      <div className={`mt-6 transition-opacity ${isPending ? "opacity-60" : ""}`}>
        <div className="hidden md:block">
          <StoresTable stores={data.stores} />
        </div>
        <div className="space-y-3 md:hidden">
          {data.stores.map((store) => (
            <StoreListCard key={store.id} store={store} />
          ))}
        </div>
      </div>

      <div className="pt-5">
        <PaginationLine
          totalPages={data.totalPage}
          currentPage={data.currentPage}
          pathname=""
          searchParams={EMPTY_SEARCH_PARAMS}
          onPageChange={handlePageChange}
        />
      </div>
    </section>
  );
}
