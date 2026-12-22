"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReadonlyURLSearchParams } from "next/navigation";
import clsx from "clsx";
import { FiEdit, FiPlus, FiSearch } from "react-icons/fi";
import { IoTrashOutline } from "react-icons/io5";
import {
  deleteCardAction,
  getAdminCardsAction,
  type getAdminCardPropertiesAction,
} from "@/actions/cards/admin-cards.action";
import {
  adminCardClass,
  adminFieldClass,
  adminGhostButtonClass,
} from "@/components/admin/ui/admin-styles";
import { PaginationLine } from "@/components/ui/pagination/paginationLine";
import { useAlertConfirmationStore, useToastStore, useUIStore } from "@/store";
import { resolveCardImageUrl } from "@/utils/card-image";
import { AdminCardsExport } from "./AdminCardsExport";

type Properties = Awaited<ReturnType<typeof getAdminCardPropertiesAction>>;
type AdminCardListItem = Awaited<
  ReturnType<typeof getAdminCardsAction>
>["cards"][number];

type Props = {
  properties: Properties;
};

type StatusFilter = "active" | "deleted" | "all";
type ImageFilter = "all" | "missing";

const PAGE_SIZE = 20;
const ROTATION_OPTIONS = Array.from({ length: 11 }, (_, index) => index);
const EMPTY_SEARCH_PARAMS = new URLSearchParams() as ReadonlyURLSearchParams;

export const AdminCardsManager = ({ properties }: Props) => {
  const router = useRouter();
  const showToast = useToastStore((state) => state.showToast);
  const showLoading = useUIStore((state) => state.showLoading);
  const hideLoading = useUIStore((state) => state.hideLoading);
  const openConfirmation = useAlertConfirmationStore(
    (state) => state.openAlertConfirmation,
  );

  const [cards, setCards] = useState<AdminCardListItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState("");
  const [debouncedText, setDebouncedText] = useState("");
  const [productId, setProductId] = useState("");
  const [rarityId, setRarityId] = useState("");
  const [typeId, setTypeId] = useState("");
  const [archetypeId, setArchetypeId] = useState("");
  const [keywordId, setKeywordId] = useState("");
  const [rotation, setRotation] = useState("");
  const [status, setStatus] = useState<StatusFilter>("active");
  const [image, setImage] = useState<ImageFilter>("all");

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedText(text), 300);
    return () => clearTimeout(timeout);
  }, [text]);

  useEffect(() => {
    setCurrentPage(1);
  }, [
    debouncedText,
    productId,
    rarityId,
    typeId,
    archetypeId,
    keywordId,
    rotation,
    status,
    image,
  ]);

  const filters = useMemo(
    () => ({
      text: debouncedText.trim() || undefined,
      productId: productId || undefined,
      rarityId: rarityId || undefined,
      typeId: typeId || undefined,
      archetypeId: archetypeId || undefined,
      keywordId: keywordId || undefined,
      rotation: rotation ? Number(rotation) : undefined,
      status,
      image,
    }),
    [
      debouncedText,
      productId,
      rarityId,
      typeId,
      archetypeId,
      keywordId,
      rotation,
      status,
      image,
    ],
  );

  const loadCards = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getAdminCardsAction({
        ...filters,
        page: currentPage,
        take: PAGE_SIZE,
      });
      setCards(result.cards);
      setTotalCount(result.totalCount);
      setTotalPages(result.totalPages);
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : "No se pudieron cargar las cartas",
        "error",
      );
    } finally {
      setLoading(false);
    }
  }, [currentPage, filters, showToast]);

  useEffect(() => {
    void loadCards();
  }, [loadCards]);

  const handleDelete = (card: AdminCardListItem) => {
    openConfirmation({
      text: "Desactivar carta",
      description: `La carta ${card.code} dejara de aparecer en vistas publicas, pero no se borrara de la base de datos.`,
      action: async () => {
        showLoading("Desactivando carta...");
        try {
          await deleteCardAction({ cardId: card.id });
          return true;
        } finally {
          hideLoading();
        }
      },
      onSuccess: () => {
        showToast("Carta desactivada", "success");
        void loadCards();
      },
      onError: () => {
        hideLoading();
        showToast("No se pudo desactivar la carta", "error");
      },
    });
  };

  const resetFilters = () => {
    setText("");
    setDebouncedText("");
    setProductId("");
    setRarityId("");
    setTypeId("");
    setArchetypeId("");
    setKeywordId("");
    setRotation("");
    setStatus("active");
    setImage("all");
  };

  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-six-ink">
            Cartas
          </h1>
          <p className="mt-0.5 text-sm text-six-mut">
            Gestiona cartas individuales, imágenes y estado de publicación.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <AdminCardsExport filters={filters} properties={properties} />
          <Link
            href="/admin/cartas/crear-carta"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-six-vio px-3 text-sm font-semibold text-white transition hover:bg-six-vio/90"
          >
            <FiPlus className="h-4 w-4" />
            Crear carta
          </Link>
        </div>
      </header>

      <div
        className={clsx(
          adminCardClass,
          "flex flex-wrap items-center gap-2 rounded-xl p-1.5",
        )}
      >
        <div className="relative min-w-[14rem] flex-[2]">
          <FiSearch className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-six-mut" />
          <input
            type="search"
            aria-label="Buscar carta"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Buscar por nombre, código, numeración o efecto"
            className={clsx(adminFieldClass, "pl-8")}
          />
        </div>

        <Select value={productId} onChange={setProductId} label="Producto">
          <option value="">Todos los productos</option>
          {properties.products.map((product) => (
            <option key={product.id} value={product.id}>
              {product.code} - {product.name}
            </option>
          ))}
        </Select>

        <Select value={rarityId} onChange={setRarityId} label="Rareza">
          <option value="">Todas las rarezas</option>
          {properties.rarities.map((rarity) => (
            <option key={rarity.id} value={rarity.id}>
              {rarity.name}
            </option>
          ))}
        </Select>

        <Select value={typeId} onChange={setTypeId} label="Tipo">
          <option value="">Todos los tipos</option>
          {properties.types.map((type) => (
            <option key={type.id} value={type.id}>
              {type.name}
            </option>
          ))}
        </Select>

        <Select
          value={status}
          onChange={(value) => setStatus(value as StatusFilter)}
          label="Estado"
          active={status !== "active"}
        >
          <option value="active">Activas</option>
          <option value="deleted">Desactivadas</option>
          <option value="all">Todos los estados</option>
        </Select>

        <Select value={archetypeId} onChange={setArchetypeId} label="Arquetipo">
          <option value="">Todos los arquetipos</option>
          {properties.archetypes.map((archetype) => (
            <option key={archetype.id} value={archetype.id}>
              {archetype.name}
            </option>
          ))}
        </Select>

        <Select value={keywordId} onChange={setKeywordId} label="Keyword">
          <option value="">Todas las keywords</option>
          {properties.keywords.map((keyword) => (
            <option key={keyword.id} value={keyword.id}>
              {keyword.name}
            </option>
          ))}
        </Select>

        <Select value={rotation} onChange={setRotation} label="Rotación">
          <option value="">Toda rotación</option>
          {ROTATION_OPTIONS.map((item) => (
            <option key={item} value={String(item)}>
              {item}
            </option>
          ))}
        </Select>

        <Select
          value={image}
          onChange={(value) => setImage(value as ImageFilter)}
          label="Imagen"
          active={image !== "all"}
        >
          <option value="all">Con y sin imagen</option>
          <option value="missing">Sin imagen</option>
        </Select>
        <p className="ml-auto whitespace-nowrap px-1 text-xs tabular-nums text-six-mut">
          {loading ? "Cargando..." : `${totalCount} cartas`}
        </p>
        <button
          type="button"
          onClick={resetFilters}
          className={adminGhostButtonClass}
        >
          Limpiar
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-six-surface dark:border-tournament-dark-border">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-six-paper font-label text-[11px] uppercase tracking-[0.08em] text-six-mut dark:border-tournament-dark-border">
              <tr>
                <th className="px-4 py-3">Carta</th>
                <th className="px-4 py-3">Código</th>
                <th className="px-4 py-3">Producto</th>
                <th className="px-4 py-3">Rareza</th>
                <th className="px-4 py-3">Coste</th>
                <th className="px-4 py-3">Rotación</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {cards.map((card) => {
                const imageSrc = resolveCardImageUrl({
                  imageUrl: card.imageUrl,
                  code: card.code,
                  idd: card.idd,
                });
                return (
                  <tr
                    key={card.id}
                    className="border-b border-slate-200 dark:border-tournament-dark-border text-six-ink last:border-b-0"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-16 w-12 overflow-hidden rounded border border-slate-200 bg-six-ink/5 dark:border-tournament-dark-border dark:bg-white/5">
                          {imageSrc ? (
                            <Image
                              src={imageSrc}
                              alt={card.name}
                              width={96}
                              height={132}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span className="flex h-full w-full items-center justify-center text-[10px] text-six-mut">
                              Sin img
                            </span>
                          )}
                        </div>
                        <div>
                          <Link
                            href={`/admin/cartas/${card.id}`}
                            className="font-semibold text-six-ink underline-offset-4 transition hover:text-six-vio hover:underline"
                          >
                            {card.name}
                          </Link>
                          <p className="text-xs text-six-mut">{card.idd}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs">{card.code}</td>
                    <td className="px-4 py-3 text-xs">{card.product.code}</td>
                    <td className="px-4 py-3 text-xs">
                      {card.rarities.map((rarity) => rarity.name).join(", ") ||
                        "-"}
                    </td>
                    <td className="px-4 py-3 text-xs">{card.cost}</td>
                    <td className="px-4 py-3 text-xs">{card.rotation}</td>
                    <td className="px-4 py-3 text-xs">
                      <span
                        className={clsx(
                          "inline-flex rounded-full px-2 py-1 font-semibold ring-1 ring-inset",
                          card.status === "deleted"
                            ? "bg-red-50 text-red-700 ring-red-200 dark:bg-red-900/30 dark:text-red-200 dark:ring-red-500/30"
                            : "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-200 dark:ring-emerald-500/30",
                        )}
                      >
                        {card.status === "deleted" ? "Desactivada" : "Activa"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-2">
                        <button
                          type="button"
                          title="Editar"
                          onClick={() =>
                            router.push(`/admin/cartas/${card.id}`)
                          }
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-six-mut transition hover:bg-six-ink/10 dark:border-tournament-dark-border dark:hover:bg-white/10"
                        >
                          <FiEdit className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          title="Desactivar"
                          disabled={card.status === "deleted"}
                          onClick={() => handleDelete(card)}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-500 text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-red-400 dark:text-red-300 dark:hover:bg-red-500/10"
                        >
                          <IoTrashOutline size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!loading && cards.length === 0 && (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-10 text-center text-sm text-six-mut"
                  >
                    No hay cartas para mostrar.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <PaginationLine
        totalPages={totalPages}
        currentPage={currentPage}
        pathname="/admin/cartas"
        searchParams={EMPTY_SEARCH_PARAMS}
        onPageChange={setCurrentPage}
      />
    </section>
  );
};

const Select = ({
  label,
  value,
  onChange,
  active,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  // Resalta el filtro cuando no está en su valor por defecto.
  active?: boolean;
  children: React.ReactNode;
}) => (
  <select
    aria-label={label}
    value={value}
    onChange={(event) => onChange(event.target.value)}
    className={clsx(
      adminFieldClass,
      "min-w-[9.5rem] flex-1 sm:w-auto sm:max-w-[13rem]",
      (active ?? value !== "") && "border-six-vio text-six-vio",
    )}
  >
    {children}
  </select>
);
