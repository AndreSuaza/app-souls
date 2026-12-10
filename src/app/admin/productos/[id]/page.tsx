"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter, notFound } from "next/navigation";
import {
  deleteProductAction,
  getProductByIdAction,
  getProductImagesAction,
  updateProductAction,
} from "@/actions";
import {
  ProductForm,
  type ProductSubmitValues,
} from "@/components/productos/form/ProductForm";
import { useAlertConfirmationStore, useToastStore, useUIStore } from "@/store";
import type { AdminProductDetail } from "@/interfaces";
import {
  advanceProductRenameAction,
  getProductRenameStatusAction,
} from "@/actions/products/product-rename.action";
import { normalizeProductCode } from "@/utils/product-code";

type Rename = NonNullable<Awaited<ReturnType<typeof getProductRenameStatusAction>>>;

export default function EditProductPage() {
  const id = useParams<{ id: string }>()?.id;
  const router = useRouter();
  const openConfirmation = useAlertConfirmationStore(
    (state) => state.openAlertConfirmation,
  );
  const showToast = useToastStore((state) => state.showToast);
  const showLoading = useUIStore((state) => state.showLoading);
  const hideLoading = useUIStore((state) => state.hideLoading);
  const [product, setProduct] = useState<AdminProductDetail | null>(null);
  const [images, setImages] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rename, setRename] = useState<Rename | null>(null);
  const [resumeKey, setResumeKey] = useState(0);
  const [renameError, setRenameError] = useState<string | null>(null);
  const running = !!rename && rename.phase !== "done" && !renameError;

  useEffect(() => {
    let active = true;

    const loadData = async () => {
      if (!id) {
        setError("not-found");
        setLoading(false);
        return;
      }

      try {
        showLoading("Cargando producto...");
        const [detail, list, savedRename] = await Promise.all([
          getProductByIdAction(id),
          getProductImagesAction(),
          getProductRenameStatusAction(id),
        ]);

        if (!detail) {
          if (active) {
            setError("not-found");
          }
          return;
        }

        if (active) {
          setProduct(detail);
          setImages(list);
          setRename(savedRename);
          setRenameError(savedRename?.error ?? null);
        }
      } catch {
        if (active) {
          setError("error");
        }
      } finally {
        if (active) {
          setLoading(false);
          hideLoading();
        }
      }
    };

    loadData();

    return () => {
      active = false;
      hideLoading();
    };
  }, [id, showLoading, hideLoading]);

  useEffect(() => {
    if (!running || !id) return;
    const productId = id;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const advance = async () => {
      try {
        const next = await advanceProductRenameAction(productId);
        if (!active) return;
        if (!next) throw new Error("No se encontró el cambio de código.");
        if (next.error) {
          setRename(next);
          setRenameError(next.error);
          return;
        }
        if (next.phase === "done") {
          const [detail, list] = await Promise.all([getProductByIdAction(productId), getProductImagesAction()]);
          if (!active) return;
          setProduct(detail);
          setImages(list);
          showToast("Código e imágenes actualizados", "success");
        } else {
          timer = setTimeout(advance, 500);
        }
        setRename(next);
      } catch (cause) {
        if (active) setRenameError(cause instanceof Error ? cause.message : "Se interrumpió el cambio de código.");
      }
    };
    void advance();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [id, running, resumeKey, showToast]);

  if (!loading && error === "not-found") {
    notFound();
  }

  const handleSubmit = (values: ProductSubmitValues) => {
    if (!product) return;
    const newCode = normalizeProductCode(values.code);
    const changesCode = newCode !== normalizeProductCode(product.code);
    openConfirmation({
      text: changesCode ? "¿Confirmar el cambio de código?" : "¿Deseas guardar los cambios?",
      confirmLabel: changesCode ? "Confirmar cambio de código" : undefined,
      content: changesCode ? (
        <div className="space-y-2 rounded-lg border border-amber-400/60 bg-amber-50 p-3 text-sm text-amber-950 dark:bg-amber-400/10 dark:text-amber-100">
          <p>Vas a cambiar el código de <strong>{product.code}</strong> a <strong>{newCode}</strong>.</p>
          <p>Se renombrará la imagen del producto y se actualizarán los códigos y las imágenes de sus <strong>{product.linkedCardCount} cartas</strong>.</p>
          <p className="font-semibold">Este proceso puede tardar unos minutos.</p>
        </div>
      ) : undefined,
      action: async () => {
        try {
          showLoading("Actualizando producto...");
          const indexValue = values.index ?? product.index;
          const operation = await updateProductAction({
            productId: product.id,
            expectedCode: product.code,
            ...values,
            index: indexValue,
          });
          if (operation) {
            setRename(operation);
            setRenameError(operation.error);
          } else {
            showToast("Producto actualizado", "success");
          }
          hideLoading();
          return true;
        } catch (error) {
          hideLoading();
          const message =
            error instanceof Error
              ? error.message
              : "No se pudo actualizar el producto";
          showToast(message, "error");
          return false;
        }
      },
      onError: () => {
        hideLoading();
      },
    });
  };

  const handleDelete = () => {
    if (!product) return;
    openConfirmation({
      text: "¿Deseas eliminar este producto?",
      description: "Esta acción no se puede deshacer.",
      action: async () => {
        showLoading("Eliminando producto...");
        await deleteProductAction(product.id);
        hideLoading();
        router.push("/admin/productos");
        return true;
      },
      onSuccess: () => {
        showToast("Producto eliminado", "success");
      },
      onError: () => {
        hideLoading();
        showToast("No se pudo eliminar el producto", "error");
      },
    });
  };

  if (!loading && error === "error") {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-600 dark:border-red-500/30 dark:bg-red-900/20 dark:text-red-200">
        No se pudo cargar el producto
      </div>
    );
  }

  if (loading || !product) return null;

  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-white">
          Editar producto
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Actualiza la información del producto seleccionado.
        </p>
      </header>

      {rename?.phase === "done" && (
        <p role="status" className="text-sm text-emerald-700 dark:text-emerald-300">
          Cambio de código completado · {rename.oldCode} → {rename.newCode}
        </p>
      )}
      {rename && rename.phase !== "done" && (
        <div role="status" className="space-y-2 rounded-xl border border-purple-400/40 p-4 text-sm">
          <p className="font-semibold">Cambio de código · {rename.oldCode} → {rename.newCode}</p>
          <p>{rename.phase === "copy" ? "Preparando imágenes" : rename.phase === "commit" ? "Actualizando producto y cartas" : "Comprobando las imágenes anteriores"} · {rename.done} de {rename.total}</p>
          {renameError && (
            <>
              <p role="alert">{renameError}</p>
              <button
                type="button"
                className="rounded-lg bg-purple-600 px-3 py-2 text-white"
                onClick={() => {
                  setRenameError(null);
                  setResumeKey(key => key + 1);
                }}
              >
                Reintentar
              </button>
            </>
          )}
        </div>
      )}
      <ProductForm
        key={product.id + product.code}
        readOnly={!!rename && rename.phase !== "done"}
        images={images}
        initialValues={product}
        submitLabel="Guardar cambios"
        onSubmit={handleSubmit}
        onDelete={rename && rename.phase !== "done" ? undefined : handleDelete}
        cancelHref="/admin/productos"
      />
    </section>
  );
}
