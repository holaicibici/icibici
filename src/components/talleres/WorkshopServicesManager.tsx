"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import {
  deleteCustomWorkshopServiceAction,
  saveWorkshopServiceAction,
  toggleWorkshopServiceActiveAction,
} from "@/app/talleres/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Switch } from "@/components/ui/switch";
import {
  CUSTOM_SERVICE_CATEGORIES,
  SERVICE_DELIVERY_OPTIONS,
  SERVICES,
  formatClp,
  type CustomServiceCategory,
} from "@/lib/catalog";
import { cn } from "@/lib/utils";

export interface WorkshopServiceItemRow {
  service_slug: string;
  price_clp: number;
  estimated_delivery: string;
  includes_description: string;
  active: boolean;
  is_custom: boolean;
  custom_label: string | null;
  custom_category: string | null;
}

interface WorkshopServicesManagerProps {
  workshopId: number;
  services: WorkshopServiceItemRow[];
  onFeedback: (fb: { error?: string; success?: string }) => void;
}

type ServiceFilterKey = "todos" | "activos" | "inactivos" | "propios";

interface UnifiedServiceRow {
  serviceSlug: string;
  label: string;
  category: CustomServiceCategory;
  priceClp: number;
  estimatedDelivery: string;
  includesDescription: string;
  active: boolean;
  isCustom: boolean;
  isConfigured: boolean;
}

type EditorState =
  | {
      mode: "create-custom";
    }
  | {
      mode: "edit-custom";
      item: UnifiedServiceRow;
    }
  | {
      mode: "edit-standard";
      item: UnifiedServiceRow;
      forceActiveOnOpen?: boolean;
    };

const DESKTOP_MQ = "(min-width: 768px)";

function subscribeDesktop(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia(DESKTOP_MQ);
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getDesktopSnapshot(): boolean {
  if (typeof window === "undefined") return true;
  return window.matchMedia(DESKTOP_MQ).matches;
}

function getDesktopServerSnapshot(): boolean {
  return true;
}

function useIsDesktop(): boolean {
  return React.useSyncExternalStore(
    subscribeDesktop,
    getDesktopSnapshot,
    getDesktopServerSnapshot
  );
}

function normalizeCategory(raw: string | null | undefined): CustomServiceCategory {
  if (
    raw &&
    CUSTOM_SERVICE_CATEGORIES.includes(raw as CustomServiceCategory)
  ) {
    return raw as CustomServiceCategory;
  }
  return "Otros";
}

/**
 * Clean, category-grouped services & pricing manager for workshops,
 * featuring instant activation switches and a slide-over create/edit drawer.
 */
export function WorkshopServicesManager({
  workshopId,
  services,
  onFeedback,
}: WorkshopServicesManagerProps) {
  const router = useRouter();
  const isDesktop = useIsDesktop();
  const [filter, setFilter] = React.useState<ServiceFilterKey>("todos");
  const [togglingSlug, setTogglingSlug] = React.useState<string | null>(null);
  const [editor, setEditor] = React.useState<EditorState | null>(null);

  // Drawer form state
  const [formLabel, setFormLabel] = React.useState("");
  const [formCategory, setFormCategory] =
    React.useState<CustomServiceCategory>("Otros");
  const [formPrice, setFormPrice] = React.useState("25000");
  const [formDelivery, setFormDelivery] = React.useState<string>("24 horas");
  const [formIncludes, setFormIncludes] = React.useState("");
  const [formActive, setFormActive] = React.useState(true);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [confirmingDelete, setConfirmingDelete] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);

  const allItems = React.useMemo<UnifiedServiceRow[]>(() => {
    const standardRows: UnifiedServiceRow[] = SERVICES.map((svc) => {
      const saved = services.find(
        (ws) => ws.service_slug === svc.slug && !ws.is_custom
      );
      return {
        serviceSlug: svc.slug,
        label: svc.label,
        category: normalizeCategory(svc.category),
        priceClp: saved?.price_clp ?? 0,
        estimatedDelivery:
          saved?.estimated_delivery ?? svc.estimatedDeliveryDefault,
        includesDescription:
          saved?.includes_description ?? svc.shortDescription,
        active: saved?.active ?? false,
        isCustom: false,
        isConfigured: Boolean(saved),
      };
    });

    const customRows: UnifiedServiceRow[] = services
      .filter((ws) => ws.is_custom)
      .map((ws) => ({
        serviceSlug: ws.service_slug,
        label: ws.custom_label?.trim() || ws.service_slug,
        category: normalizeCategory(ws.custom_category),
        priceClp: ws.price_clp,
        estimatedDelivery: ws.estimated_delivery || "24 horas",
        includesDescription: ws.includes_description ?? "",
        active: ws.active,
        isCustom: true,
        isConfigured: true,
      }))
      .sort((a, b) => a.label.localeCompare(b.label, "es"));

    return [...standardRows, ...customRows];
  }, [services]);

  const counts = React.useMemo(() => {
    const activos = allItems.filter((item) => item.active).length;
    const inactivos = allItems.filter((item) => !item.active).length;
    const propios = allItems.filter((item) => item.isCustom).length;
    return {
      todos: allItems.length,
      activos,
      inactivos,
      propios,
    };
  }, [allItems]);

  const filteredItems = React.useMemo(() => {
    if (filter === "activos") return allItems.filter((item) => item.active);
    if (filter === "inactivos") return allItems.filter((item) => !item.active);
    if (filter === "propios") return allItems.filter((item) => item.isCustom);
    return allItems;
  }, [allItems, filter]);

  const groupedCategories = React.useMemo(() => {
    return CUSTOM_SERVICE_CATEGORIES.map((category) => {
      const items = filteredItems.filter((item) => item.category === category);
      const activeCount = items.filter((item) => item.active).length;
      return {
        category,
        items,
        activeCount,
      };
    }).filter((group) => group.items.length > 0);
  }, [filteredItems]);

  function openCreateCustom() {
    setFormLabel("");
    setFormCategory("Otros");
    setFormPrice("25000");
    setFormDelivery("24 horas");
    setFormIncludes("");
    setFormActive(true);
    setFormError(null);
    setConfirmingDelete(false);
    setEditor({ mode: "create-custom" });
  }

  function openEditItem(item: UnifiedServiceRow, forceActiveOnOpen = false) {
    setFormLabel(item.label);
    setFormCategory(item.category);
    setFormPrice(item.isConfigured ? String(item.priceClp) : "20000");
    setFormDelivery(item.estimatedDelivery || "24 horas");
    setFormIncludes(item.includesDescription);
    setFormActive(forceActiveOnOpen ? true : item.active);
    setFormError(null);
    setConfirmingDelete(false);
    if (item.isCustom) {
      setEditor({ mode: "edit-custom", item });
    } else {
      setEditor({ mode: "edit-standard", item, forceActiveOnOpen });
    }
  }

  async function handleToggleSwitch(item: UnifiedServiceRow, nextActive: boolean) {
    if (!item.isConfigured) {
      openEditItem(item, true);
      return;
    }

    setTogglingSlug(item.serviceSlug);
    onFeedback({});
    try {
      const res = await toggleWorkshopServiceActiveAction({
        workshopId,
        serviceSlug: item.serviceSlug,
        active: nextActive,
      });
      if (res.error) {
        onFeedback({ error: res.error });
        return;
      }
      onFeedback({ success: res.success });
      router.refresh();
    } finally {
      setTogglingSlug(null);
    }
  }

  async function handleSaveSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editor || saving) return;

    const numericPrice = Number(formPrice);
    if (!Number.isFinite(numericPrice) || numericPrice < 1000) {
      setFormError("Ingresa un precio válido (mínimo $1.000 CLP).");
      return;
    }

    const isCustomMode =
      editor.mode === "create-custom" || editor.mode === "edit-custom";
    if (isCustomMode) {
      const trimmedLabel = formLabel.trim();
      if (trimmedLabel.length < 2 || trimmedLabel.length > 80) {
        setFormError(
          "El nombre del servicio debe tener entre 2 y 80 caracteres."
        );
        return;
      }
    }

    setFormError(null);
    setSaving(true);
    try {
      const res = await saveWorkshopServiceAction({
        workshopId,
        serviceSlug:
          editor.mode === "create-custom"
            ? undefined
            : editor.item.serviceSlug,
        priceClp: numericPrice,
        estimatedDelivery: formDelivery,
        includesDescription: formIncludes,
        active: formActive,
        isCustom: isCustomMode,
        customLabel: isCustomMode ? formLabel.trim() : undefined,
        customCategory: isCustomMode ? formCategory : undefined,
      });

      if (res.error) {
        setFormError(res.error);
        return;
      }

      onFeedback({ success: res.success });
      setEditor(null);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!editor || editor.mode !== "edit-custom" || deleting) return;
    setFormError(null);
    setDeleting(true);
    try {
      const res = await deleteCustomWorkshopServiceAction({
        workshopId,
        serviceSlug: editor.item.serviceSlug,
      });
      if (res.error) {
        setFormError(res.error);
        return;
      }
      onFeedback({ success: res.success });
      setEditor(null);
      setConfirmingDelete(false);
      router.refresh();
    } finally {
      setDeleting(false);
    }
  }

  const parsedPricePreview = Number(formPrice);
  const priceHint =
    Number.isFinite(parsedPricePreview) && parsedPricePreview >= 1000
      ? `${formatClp(Math.round(parsedPricePreview))} IVA incluido`
      : "Ingresa un monto en pesos chilenos";

  const isCustomEditor =
    editor?.mode === "create-custom" || editor?.mode === "edit-custom";

  const filterPills: Array<{ key: ServiceFilterKey; label: string }> = [
    { key: "todos", label: `Todos (${counts.todos})` },
    { key: "activos", label: `Activos (${counts.activos})` },
    { key: "inactivos", label: `Inactivos (${counts.inactivos})` },
    { key: "propios", label: `Propios (${counts.propios})` },
  ];

  return (
    <div className="space-y-5">
      {/* Header & primary action */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-1">
          <h2 className="text-xl font-extrabold tracking-tight text-[#023E8A] sm:text-2xl">
            Servicios y tarifas
          </h2>
          <p className="text-xs text-[#4A5872] sm:text-sm">
            Activa servicios estándar para aparecer en el buscador o agrega
            servicios propios en tu ficha.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateCustom}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#023E8A] px-5 py-2.5 text-xs font-bold text-white shadow-[0_6px_18px_rgba(2,62,138,0.16)] transition-colors hover:bg-[#033270] cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Agregar servicio
        </button>
      </div>

      {/* Filter pills */}
      <div
        role="group"
        aria-label="Filtrar servicios"
        className="flex flex-wrap items-center gap-2"
      >
        {filterPills.map((pill) => {
          const isSelected = filter === pill.key;
          return (
            <button
              key={pill.key}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setFilter(pill.key)}
              className={cn(
                "min-h-9 rounded-full px-4 py-1.5 text-xs font-bold transition-colors cursor-pointer tabular-nums",
                isSelected
                  ? "bg-[#023E8A] text-white shadow-xs"
                  : "bg-white text-[#4A5872] shadow-[0_2px_10px_rgba(2,62,138,0.05)] hover:text-[#023E8A]"
              )}
            >
              {pill.label}
            </button>
          );
        })}
      </div>

      {/* Category-grouped list */}
      {groupedCategories.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-3xl bg-white p-8 text-center shadow-[0_10px_28px_rgba(2,62,138,0.06)]">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EAF7FC] text-[#0077B6]">
            <Wrench className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <p className="text-sm font-extrabold text-[#023E8A]">
              {filter === "propios"
                ? "Aún no has creado servicios propios"
                : "No hay servicios en este filtro"}
            </p>
            <p className="max-w-md text-xs text-[#4A5872]">
              {filter === "propios"
                ? "Crea trabajos especiales de tu taller (como Tubeless, Armado desde caja o Lavado pro) para que aparezcan en tu ficha y los ciclistas puedan reservarlos."
                : "Cambia el filtro para ver el resto de los servicios disponibles."}
            </p>
          </div>
          {filter === "propios" ? (
            <button
              type="button"
              onClick={openCreateCustom}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[#023E8A] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#033270] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Agregar servicio propio
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setFilter("todos")}
              className="inline-flex min-h-9 items-center rounded-full bg-[#EAF7FC] px-4 text-xs font-bold text-[#023E8A] transition-colors hover:bg-[#CAF0F8] cursor-pointer"
            >
              Ver todos los servicios
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {groupedCategories.map((group) => (
            <div
              key={group.category}
              className="overflow-hidden rounded-3xl bg-white shadow-[0_10px_28px_rgba(2,62,138,0.06)]"
            >
              <div className="flex items-center justify-between gap-3 bg-[#F7FBFE] px-5 py-3.5">
                <h3 className="text-sm font-extrabold text-[#023E8A]">
                  {group.category}
                </h3>
                <span className="rounded-full bg-[#CAF0F8]/70 px-2.5 py-0.5 text-[11px] font-bold text-[#023E8A] tabular-nums">
                  {group.activeCount}{" "}
                  {group.activeCount === 1 ? "activo" : "activos"}
                </span>
              </div>

              <div className="divide-y divide-[#E6EFF6]">
                {group.items.map((item) => {
                  const isBusy = togglingSlug === item.serviceSlug;
                  return (
                    <div
                      key={item.serviceSlug}
                      className={cn(
                        "flex flex-col gap-3 px-5 py-4 transition-colors sm:flex-row sm:items-center sm:justify-between",
                        item.active
                          ? "bg-white"
                          : "bg-[#FAFCFE] text-[#4A5872]"
                      )}
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p
                            className={cn(
                              "text-sm font-bold sm:text-[15px]",
                              item.active ? "text-[#023E8A]" : "text-[#4A5872]"
                            )}
                          >
                            {item.label}
                          </p>
                          {item.isCustom && (
                            <span className="rounded-full bg-[#CAF0F8] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#023E8A]">
                              Propio
                            </span>
                          )}
                          {!item.isConfigured && (
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-600">
                              Sin tarifa
                            </span>
                          )}
                        </div>
                        {item.includesDescription && (
                          <p className="line-clamp-1 text-xs text-[#4A5872]">
                            {item.includesDescription}
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 sm:justify-end sm:gap-4">
                        <div className="text-left sm:text-right tabular-nums">
                          {item.isConfigured ? (
                            <>
                              <p
                                className={cn(
                                  "text-base font-extrabold",
                                  item.active
                                    ? "text-[#023E8A]"
                                    : "text-[#4A5872]"
                                )}
                              >
                                {formatClp(item.priceClp)}
                              </p>
                              <p className="text-[11px] text-[#4A5872]">
                                IVA incl. · {item.estimatedDelivery}
                              </p>
                            </>
                          ) : (
                            <p className="text-xs font-semibold text-[#4A5872]">
                              Sin configurar
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-3">
                          <Switch
                            checked={item.active}
                            disabled={isBusy}
                            aria-label={
                              item.isConfigured
                                ? item.active
                                  ? `Desactivar ${item.label}`
                                  : `Activar ${item.label}`
                                : `Configurar y activar ${item.label}`
                            }
                            onCheckedChange={(checked) =>
                              void handleToggleSwitch(item, checked)
                            }
                          />

                          <button
                            type="button"
                            onClick={() => openEditItem(item, false)}
                            className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-[#EAF7FC] px-3.5 text-xs font-bold text-[#023E8A] transition-colors hover:bg-[#CAF0F8] cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            {item.isConfigured ? "Editar" : "Configurar"}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Slide-over Editor / Creator Drawer */}
      <Drawer
        open={editor !== null}
        onOpenChange={(open) => {
          if (!open && !saving && !deleting) {
            setEditor(null);
            setConfirmingDelete(false);
            setFormError(null);
          }
        }}
        direction={isDesktop ? "right" : "bottom"}
      >
        <DrawerContent
          className={cn(
            isDesktop
              ? "md:max-w-[460px]"
              : "max-h-[92dvh] max-w-none rounded-t-3xl"
          )}
        >
          {editor && (
            <form
              onSubmit={handleSaveSubmit}
              className="flex min-h-0 flex-1 flex-col"
            >
              <DrawerHeader className="shrink-0 bg-white pb-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <DrawerTitle className="text-lg sm:text-xl">
                      {editor.mode === "create-custom"
                        ? "Nuevo servicio propio"
                        : editor.mode === "edit-custom"
                          ? "Editar servicio propio"
                          : editor.item.label}
                    </DrawerTitle>
                    <DrawerDescription className="text-xs sm:text-sm">
                      {editor.mode === "edit-standard"
                        ? "Define tu tarifa fija y plazo de entrega para aparecer en el buscador."
                        : "Visible y reservable directamente en la ficha pública de tu taller."}
                    </DrawerDescription>
                  </div>
                  <DrawerClose
                    aria-label="Cerrar editor de servicio"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#ADE8F4] text-[#4A5872] transition-colors hover:bg-[#CAF0F8]/50 hover:text-[#023E8A] cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </DrawerClose>
                </div>

                {editor.mode === "edit-standard" && (
                  <div className="pt-1">
                    <Badge variant="ice" className="text-[11px]">
                      Servicio estándar del buscador icibici
                    </Badge>
                  </div>
                )}
              </DrawerHeader>

              <div className="ici-modal-scroll min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6">
                {formError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-900"
                  >
                    <AlertCircle
                      className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
                      aria-hidden="true"
                    />
                    <span>{formError}</span>
                  </div>
                )}

                {isCustomEditor && (
                  <>
                    <div className="space-y-1.5">
                      <label
                        htmlFor="ws-svc-label"
                        className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                      >
                        Nombre del servicio *
                      </label>
                      <input
                        id="ws-svc-label"
                        type="text"
                        required
                        minLength={2}
                        maxLength={80}
                        value={formLabel}
                        onChange={(e) => setFormLabel(e.target.value)}
                        placeholder="Ej. Armado de bicicleta desde caja"
                        className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 text-sm text-[#0B132B] placeholder:text-[#4A5872]/60"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="ws-svc-category"
                        className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                      >
                        Categoría *
                      </label>
                      <select
                        id="ws-svc-category"
                        value={formCategory}
                        onChange={(e) =>
                          setFormCategory(
                            normalizeCategory(e.target.value)
                          )
                        }
                        className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-sm text-[#0B132B]"
                      >
                        {CUSTOM_SERVICE_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                  </>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="ws-svc-price"
                      className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                    >
                      Precio CLP (IVA incl.) *
                    </label>
                    <input
                      id="ws-svc-price"
                      type="number"
                      required
                      min={1000}
                      step={500}
                      value={formPrice}
                      onChange={(e) => setFormPrice(e.target.value)}
                      className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 text-sm font-bold text-[#023E8A] tabular-nums"
                    />
                    <p className="text-[11px] font-medium text-[#4A5872] tabular-nums">
                      {priceHint}
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="ws-svc-delivery"
                      className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                    >
                      Entrega estimada
                    </label>
                    <select
                      id="ws-svc-delivery"
                      value={formDelivery}
                      onChange={(e) => setFormDelivery(e.target.value)}
                      className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-sm text-[#0B132B]"
                    >
                      {SERVICE_DELIVERY_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="ws-svc-includes"
                      className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                    >
                      Qué incluye
                    </label>
                    <span className="text-[11px] font-medium text-[#4A5872] tabular-nums">
                      {formIncludes.length}/200
                    </span>
                  </div>
                  <textarea
                    id="ws-svc-includes"
                    rows={3}
                    maxLength={200}
                    value={formIncludes}
                    onChange={(e) => setFormIncludes(e.target.value)}
                    placeholder="Describe brevemente qué incluye el servicio y si los repuestos van aparte."
                    className="w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] p-3 text-sm text-[#0B132B] placeholder:text-[#4A5872]/60"
                  />
                </div>

                <div className="flex items-center justify-between gap-4 rounded-2xl bg-[#F7FBFE] p-4">
                  <div className="space-y-0.5">
                    <p className="text-xs font-extrabold text-[#023E8A]">
                      Publicado y visible
                    </p>
                    <p className="text-[11px] text-[#4A5872]">
                      {editor.mode === "edit-standard"
                        ? "Disponible en el buscador y en la ficha de tu taller."
                        : "Visible y reservable en la ficha de tu taller."}
                    </p>
                  </div>
                  <Switch
                    checked={formActive}
                    aria-label="Publicado y visible"
                    onCheckedChange={setFormActive}
                  />
                </div>
              </div>

              <DrawerFooter className="shrink-0 bg-white">
                <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  {editor.mode === "edit-custom" ? (
                    confirmingDelete ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-rose-700">
                          ¿Eliminar?
                        </span>
                        <Button
                          type="button"
                          size="sm"
                          disabled={deleting}
                          onClick={() => void handleConfirmDelete()}
                          className="rounded-full bg-rose-600 text-white hover:bg-rose-700"
                        >
                          {deleting ? (
                            <Loader2
                              className="h-3.5 w-3.5 animate-spin"
                              aria-hidden="true"
                            />
                          ) : (
                            "Confirmar"
                          )}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={deleting}
                          onClick={() => setConfirmingDelete(false)}
                          className="rounded-full text-[#4A5872]"
                        >
                          Cancelar
                        </Button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmingDelete(true)}
                        className="inline-flex min-h-9 items-center gap-1.5 self-start text-xs font-bold text-rose-700 transition-colors hover:text-rose-900 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Eliminar servicio
                      </button>
                    )
                  ) : (
                    <span className="hidden sm:block" />
                  )}

                  <div className="flex items-center justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={saving || deleting}
                      onClick={() => setEditor(null)}
                      className="rounded-full"
                    >
                      Cancelar
                    </Button>
                    <Button
                      type="submit"
                      disabled={saving || deleting}
                      className="rounded-full bg-[#023E8A] text-white hover:bg-[#033270]"
                    >
                      {saving ? (
                        <>
                          <Loader2
                            className="h-3.5 w-3.5 animate-spin"
                            aria-hidden="true"
                          />
                          Guardando...
                        </>
                      ) : editor.mode === "create-custom" ? (
                        "Crear servicio"
                      ) : (
                        "Guardar cambios"
                      )}
                    </Button>
                  </div>
                </div>
              </DrawerFooter>
            </form>
          )}
        </DrawerContent>
      </Drawer>
    </div>
  );
}
