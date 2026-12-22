"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { IoAddCircleOutline, IoTrashOutline } from "react-icons/io5";
import clsx from "clsx";
import { deleteProductAction } from "@/actions";
import { PaginationLine } from "@/components/ui/pagination/paginationLine";
import { useAlertConfirmationStore, useToastStore, useUIStore } from "@/store";
import type { AdminProductListItem } from "@/interfaces";
import {
  adminCardClass,
  adminFieldClass,
} from "@/components/admin/ui/admin-styles";
import { AdminProductsSearch } from "./AdminProductsSearch";
import { toProductImageUrl } from "@/utils/asset-path";

type Props = {
  products: AdminProductListItem[];
  onDeleted?: (id: string) => void;
};

type OrderFilter = "recent" | "old";
type VisibilityFilter = "all" | "visible" | "hidden";

const PAGE_SIZE = 10;

const resolveProductImage = (value?: string | null) => {
  if (!value) return null;
  if (value.startsWith("http") || value.startsWith("/")) return value;
  const assetCandidate = value.includes("/") ? value : `products/${value}.webp`;
  const resolved = toProductImageUrl(assetCandidate);
  if (resolved.startsWith("http") || resolved.startsWith("/")) return resolved;
  return `/products/${value}.webp`;
};

export const AdminProductsList = ({ products, onDeleted }: Props) => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const openConfirmation = useAlertConfirmationStore(
    (state) => state.openAlertConfirmation,
  );
  const showToast = useToastStore((state) => state.showToast);
  const showLoading = useUIStore((state) => state.showLoading);
  const hideLoading = useUIStore((state) => state.hideLoading);
  const [inputValue, setInputValue] = useState("");
  const [query, setQuery] = useState("");
  const prevQueryRef = useRef(query);
  const [orderFilter, setOrderFilter] = useState<OrderFilter>("recent");
  const [visibilityFilter, setVisibilityFilter] =
    useState<VisibilityFilter>("all");
  const filtersRef = useRef({
    order: orderFilter,
    visibility: visibilityFilter,
  });

  const pageParam = Number(searchParams.get("page") ?? 1);
  const currentPage = isNaN(pageParam) || pageParam < 1 ? 1 : pageParam;

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    const list = products.filter((product) => {
      if (!term) return true;
      return (
        product.name.toLowerCase().includes(term) ||
        product.code.toLowerCase().includes(term) ||
        product.releaseDate.toLowerCase().includes(term)
      );
    });

    const visibilityFiltered = list.filter((product) => {
      if (visibilityFilter === "all") return true;
      return visibilityFilter === "visible" ? product.show : !product.show;
    });

    // El índice define el orden real, por eso lo usamos como criterio de "reciente".
    const sorted = [...visibilityFiltered].sort((a, b) =>
      orderFilter === "recent" ? b.index - a.index : a.index - b.index,
    );

    return sorted;
  }, [products, query, orderFilter, visibilityFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setQuery(inputValue);
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [inputValue]);

  useEffect(() => {
    if (prevQueryRef.current === query) return;
    prevQueryRef.current = query;

    const params = new URLSearchParams(searchParams);
    params.set("page", "1");
    router.replace(`${pathname}?${params.toString()}`);
  }, [query, pathname, router, searchParams]);

  useEffect(() => {
    if (
      filtersRef.current.order === orderFilter &&
      filtersRef.current.visibility === visibilityFilter
    ) {
      return;
    }
    filtersRef.current = {
      order: orderFilter,
      visibility: visibilityFilter,
    };

    const params = new URLSearchParams(searchParams);
    params.set("page", "1");
    router.replace(`${pathname}?${params.toString()}`);
  }, [orderFilter, visibilityFilter, pathname, router, searchParams]);

  useEffect(() => {
    if (currentPage > totalPages) {
      const params = new URLSearchParams(searchParams);
      params.set("page", totalPages.toString());
      router.replace(`${pathname}?${params.toString()}`);
    }
  }, [currentPage, totalPages, pathname, router, searchParams]);

  const paginated = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, currentPage]);

  const handleDelete = (id: string) => {
    openConfirmation({
      text: "¿Deseas eliminar este producto?",
      description: "Esta acción no se puede deshacer.",
      action: async () => {
        showLoading("Eliminando producto...");
        await deleteProductAction(id);
        hideLoading();
        return true;
      },
      onSuccess: () => {
        showToast("Producto eliminado", "success");
        onDeleted?.(id);
      },
      onError: () => {
        hideLoading();
        showToast("No se pudo eliminar el producto", "error");
      },
    });
  };

  const handleRowClick = (id: string) => {
    router.push(`/admin/productos/${id}`);
  };

  return (
    <div className="space-y-4">
      <div
        className={clsx(
          adminCardClass,
          "flex flex-wrap items-center gap-2 rounded-xl p-1.5",
        )}
      >
        <AdminProductsSearch
          query={inputValue}
          totalCount={filtered.length}
          onChange={setInputValue}
          action={
            <Link
              href="/admin/productos/crear-producto"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-six-vio px-3 text-sm font-semibold text-white transition hover:bg-six-vio/90"
            >
              <IoAddCircleOutline className="h-4 w-4" />
              Crear producto
            </Link>
          }
        >
          <select
            aria-label="Orden por fecha"
            value={orderFilter}
            onChange={(event) =>
              setOrderFilter(event.target.value as OrderFilter)
            }
            className={clsx(
              adminFieldClass,
              "min-w-[8rem] flex-1 sm:w-auto sm:max-w-[11rem] sm:flex-none",
            )}
          >
            <option value="recent">Más recientes</option>
            <option value="old">Más antiguos</option>
          </select>
          <select
            aria-label="Visibilidad"
            value={visibilityFilter}
            onChange={(event) =>
              setVisibilityFilter(event.target.value as VisibilityFilter)
            }
            className={clsx(
              adminFieldClass,
              "min-w-[8rem] flex-1 sm:w-auto sm:max-w-[11rem] sm:flex-none",
              visibilityFilter !== "all" && "border-six-vio text-six-vio",
            )}
          >
            <option value="all">Visibles y ocultos</option>
            <option value="visible">Visible</option>
            <option value="hidden">Oculto</option>
          </select>
        </AdminProductsSearch>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-six-surface p-6 text-center text-sm text-six-mut dark:border-tournament-dark-border">
          No hay productos para mostrar.
        </div>
      ) : (
        <>
          <div className="hidden md:block rounded-2xl border border-slate-200 bg-six-surface dark:border-tournament-dark-border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-six-paper font-label text-[11px] uppercase tracking-[0.08em] text-six-mut dark:border-tournament-dark-border">
                  <tr>
                    <th className="px-4 py-3">Producto</th>
                    <th className="px-4 py-3">Código</th>
                    <th className="px-4 py-3">Lanzamiento</th>
                    <th className="px-4 py-3">Índice</th>
                    <th className="px-4 py-3">Visible</th>
                    <th className="px-4 py-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.map((product) => {
                    const imageSrc = resolveProductImage(product.imageUrl);

                    return (
                      <tr
                        key={product.id}
                        role="button"
                        onClick={() => handleRowClick(product.id)}
                        className="cursor-pointer border-b border-slate-200 dark:border-tournament-dark-border text-six-ink transition hover:bg-six-ink/5 last:border-b-0 dark:hover:bg-white/10"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="h-12 w-12 overflow-hidden rounded-lg border border-slate-200 bg-six-ink/5 dark:border-tournament-dark-border dark:bg-white/5">
                              {imageSrc ? (
                                <Image
                                  src={imageSrc}
                                  alt={product.name}
                                  width={72}
                                  height={72}
                                  className="h-full w-full object-cover"
                                  unoptimized
                                />
                              ) : (
                                <span className="flex h-full w-full items-center justify-center text-xs text-six-mut">
                                  Sin imagen
                                </span>
                              )}
                            </div>
                            <span className="font-semibold text-six-ink">
                              {product.name}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs">{product.code}</td>
                        <td className="px-4 py-3 text-xs">
                          {product.releaseDate}
                        </td>
                        <td className="px-4 py-3 text-xs">{product.index}</td>
                        <td className="px-4 py-3 text-xs">
                          <span
                            className={clsx(
                              "inline-flex items-center rounded-full px-2 py-1 text-xs font-semibold ring-1 ring-inset",
                              product.visibility === "HIDDEN"
                                ? "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-900/30 dark:text-amber-200 dark:ring-amber-500/30"
                                : product.show
                                  ? "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-200 dark:ring-emerald-500/30"
                                  : "bg-six-ink/5 text-six-mut ring-slate-200 dark:bg-white/5 dark:ring-tournament-dark-border",
                            )}
                          >
                            {product.visibility === "HIDDEN"
                              ? "Cartas ocultas"
                              : product.show
                                ? "Visible"
                                : "Oculto"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            title="Eliminar"
                            onClick={(event) => {
                              event.stopPropagation();
                              handleDelete(product.id);
                            }}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-500 text-red-600 transition hover:bg-red-50 dark:border-red-400 dark:text-red-300 dark:hover:bg-red-500/10"
                          >
                            <IoTrashOutline size={16} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-3 md:hidden">
            {paginated.map((product) => {
              const imageSrc = resolveProductImage(product.imageUrl);

              return (
                <div
                  key={product.id}
                  role="button"
                  onClick={() => handleRowClick(product.id)}
                  className="rounded-xl border border-slate-200 bg-six-surface p-4 transition hover:bg-six-ink/5 dark:border-tournament-dark-border dark:hover:bg-white/10"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 overflow-hidden rounded-lg border border-slate-200 bg-six-ink/5 dark:border-tournament-dark-border dark:bg-white/5">
                        {imageSrc ? (
                          <Image
                            src={imageSrc}
                            alt={product.name}
                            width={72}
                            height={72}
                            className="h-full w-full object-cover"
                            unoptimized
                          />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center text-xs text-six-mut">
                            Sin imagen
                          </span>
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-six-ink">
                          {product.name}
                        </p>
                        <p className="text-xs text-six-mut">{product.code}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      title="Eliminar"
                      onClick={(event) => {
                        event.stopPropagation();
                        handleDelete(product.id);
                      }}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-500 text-red-600 transition hover:bg-red-50 dark:border-red-400 dark:text-red-300 dark:hover:bg-red-500/10"
                    >
                      <IoTrashOutline size={16} />
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-six-mut">
                    <span>{product.releaseDate}</span>
                    <span>Índice: {product.index}</span>
                    <span>
                      {product.visibility === "HIDDEN"
                        ? "Cartas ocultas"
                        : product.show
                          ? "Visible"
                          : "Oculto"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <PaginationLine
            totalPages={totalPages}
            currentPage={currentPage}
            pathname={pathname}
            searchParams={searchParams}
          />
        </>
      )}
    </div>
  );
};
