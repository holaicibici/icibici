"use client";

import * as React from "react";
import { Plus, Power, Search, Tag } from "lucide-react";
import { formatClp } from "@/lib/catalog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  adminCreateCouponAction,
  adminToggleCouponAction,
} from "@/app/admin/actions";
import { AdminPaginationBar } from "@/components/admin/AdminPaginationBar";
import type {
  AdminActionFeedback,
  AdminCouponItem,
  AdminWorkshopItem,
} from "@/components/admin/types";
import { cn } from "@/lib/utils";

interface AdminCouponsSectionProps {
  coupons: AdminCouponItem[];
  workshops: AdminWorkshopItem[];
  onFeedback: (feedback: AdminActionFeedback) => void;
  onRefresh: () => void;
}

export function AdminCouponsSection({
  coupons,
  workshops,
  onFeedback,
  onRefresh,
}: AdminCouponsSectionProps) {
  const listTopRef = React.useRef<HTMLDivElement>(null);

  const [code, setCode] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [discountType, setDiscountType] = React.useState<
    "percentage" | "fixed_clp"
  >("percentage");
  const [discountValue, setDiscountValue] = React.useState("15");
  const [minBookingClp, setMinBookingClp] = React.useState("0");
  const [maxUses, setMaxUses] = React.useState("");
  const [workshopId, setWorkshopId] = React.useState("");
  const [expiresAt, setExpiresAt] = React.useState("");
  const [requiresAuth, setRequiresAuth] = React.useState(false);
  const [firstBookingOnly, setFirstBookingOnly] = React.useState(false);

  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<
    "all" | "active" | "inactive" | "expired"
  >("all");
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);
  const [isPending, startTransition] = React.useTransition();

  const workshopMap = React.useMemo(
    () => new Map(workshops.map((w) => [w.id, w.name])),
    [workshops]
  );

  const filteredCoupons = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    const nowMs = new Date().getTime();
    return coupons.filter((c) => {
      const isExpired =
        c.expires_at !== null && new Date(c.expires_at).getTime() <= nowMs;
      if (statusFilter === "active" && (!c.active || isExpired)) return false;
      if (statusFilter === "inactive" && c.active) return false;
      if (statusFilter === "expired" && !isExpired) return false;
      if (!q) return true;
      const wsName = c.workshop_id
        ? (workshopMap.get(c.workshop_id) ?? "").toLowerCase()
        : "global";
      return (
        c.code.toLowerCase().includes(q) ||
        (c.description ?? "").toLowerCase().includes(q) ||
        wsName.includes(q)
      );
    });
  }, [coupons, search, statusFilter, workshopMap]);

  const totalPages = Math.max(1, Math.ceil(filteredCoupons.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedCoupons = React.useMemo(
    () =>
      filteredCoupons.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredCoupons, safePage, pageSize]
  );

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    onFeedback({});
    const val = Number(discountValue);
    const minVal = Number(minBookingClp || 0);
    const maxUsesVal = maxUses ? Number(maxUses) : null;
    const wsIdVal = workshopId ? Number(workshopId) : null;

    if (!code.trim() || Number.isNaN(val) || val <= 0) {
      onFeedback({
        error: "Ingresa un código válido y un valor de descuento mayor a 0.",
      });
      return;
    }

    startTransition(async () => {
      const res = await adminCreateCouponAction({
        code: code.trim().toUpperCase(),
        description,
        discountType,
        discountValue: val,
        minBookingClp: Number.isNaN(minVal) ? 0 : minVal,
        maxUses: maxUsesVal && !Number.isNaN(maxUsesVal) ? maxUsesVal : null,
        workshopId: wsIdVal && !Number.isNaN(wsIdVal) ? wsIdVal : null,
        expiresAt: expiresAt || null,
        requiresAuth: requiresAuth || firstBookingOnly,
        firstBookingOnly,
      });
      onFeedback(res);
      if (res.success) {
        setCode("");
        setDescription("");
        setMaxUses("");
        setExpiresAt("");
        setRequiresAuth(false);
        setFirstBookingOnly(false);
        onRefresh();
      }
    });
  }

  function handleToggle(couponId: number, active: boolean) {
    onFeedback({});
    startTransition(async () => {
      const res = await adminToggleCouponAction({ couponId, active });
      onFeedback(res);
      if (res.success) onRefresh();
    });
  }

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-white p-6 shadow-[0_10px_28px_rgba(2,62,138,0.06)] space-y-5">
        <div>
          <h2 className="text-lg font-bold text-[#023E8A]">
            Crear cupón promocional
          </h2>
          <p className="text-xs text-[#4A5872]">
            Los ciclistas podrán canjear estos cupones directamente en el checkout antes de confirmar la reserva.
          </p>
        </div>

        <form
          onSubmit={handleCreate}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <div className="space-y-1.5">
            <label
              htmlFor="coupon-code"
              className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
            >
              Código *
            </label>
            <input
              id="coupon-code"
              type="text"
              required
              minLength={3}
              maxLength={32}
              value={code}
              onChange={(e) =>
                setCode(e.target.value.toUpperCase().replace(/\s+/g, ""))
              }
              placeholder="Ej: PEDAL20"
              className="h-10 w-full rounded-xl bg-[#F7FBFE] px-3 text-sm font-bold uppercase text-[#023E8A] focus-visible:outline-2 focus-visible:outline-[#0077B6]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="coupon-type"
              className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
            >
              Tipo de descuento *
            </label>
            <select
              id="coupon-type"
              value={discountType}
              onChange={(e) =>
                setDiscountType(e.target.value as "percentage" | "fixed_clp")
              }
              className="h-10 w-full rounded-xl bg-[#F7FBFE] px-3 text-sm text-[#0B132B] focus-visible:outline-2 focus-visible:outline-[#0077B6]"
            >
              <option value="percentage">Porcentaje (%)</option>
              <option value="fixed_clp">Monto fijo (CLP)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="coupon-value"
              className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
            >
              {discountType === "percentage" ? "Porcentaje (%) *" : "Monto (CLP) *"}
            </label>
            <input
              id="coupon-value"
              type="number"
              required
              min={1}
              max={discountType === "percentage" ? 100 : 500000}
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              className="h-10 w-full rounded-xl bg-[#F7FBFE] px-3 text-sm font-semibold tabular-nums text-[#0B132B] focus-visible:outline-2 focus-visible:outline-[#0077B6]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="coupon-workshop"
              className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
            >
              Alcance
            </label>
            <select
              id="coupon-workshop"
              value={workshopId}
              onChange={(e) => setWorkshopId(e.target.value)}
              className="h-10 w-full rounded-xl bg-[#F7FBFE] px-3 text-sm text-[#0B132B] focus-visible:outline-2 focus-visible:outline-[#0077B6]"
            >
              <option value="">Global (todos los talleres)</option>
              {workshops.map((w) => (
                <option key={w.id} value={String(w.id)}>
                  Solo {w.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="coupon-min"
              className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
            >
              Compra mínima (CLP)
            </label>
            <input
              id="coupon-min"
              type="number"
              min={0}
              value={minBookingClp}
              onChange={(e) => setMinBookingClp(e.target.value)}
              className="h-10 w-full rounded-xl bg-[#F7FBFE] px-3 text-sm tabular-nums text-[#0B132B] focus-visible:outline-2 focus-visible:outline-[#0077B6]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="coupon-max-uses"
              className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
            >
              Tope de usos (opcional)
            </label>
            <input
              id="coupon-max-uses"
              type="number"
              min={1}
              value={maxUses}
              onChange={(e) => setMaxUses(e.target.value)}
              placeholder="Ilimitado"
              className="h-10 w-full rounded-xl bg-[#F7FBFE] px-3 text-sm tabular-nums text-[#0B132B] focus-visible:outline-2 focus-visible:outline-[#0077B6]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="coupon-expires"
              className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
            >
              Vencimiento (opcional)
            </label>
            <input
              id="coupon-expires"
              type="datetime-local"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="h-10 w-full rounded-xl bg-[#F7FBFE] px-3 text-sm text-[#0B132B] focus-visible:outline-2 focus-visible:outline-[#0077B6]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="coupon-desc"
              className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
            >
              Descripción interna
            </label>
            <input
              id="coupon-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Campaña primavera / compensación"
              className="h-10 w-full rounded-xl bg-[#F7FBFE] px-3 text-sm text-[#0B132B] focus-visible:outline-2 focus-visible:outline-[#0077B6]"
            />
          </div>

          {/* Eligibility toggles */}
          <div className="flex flex-col gap-3 rounded-2xl bg-[#F7FBFE] p-4 sm:col-span-2 lg:col-span-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
              <div className="flex items-center gap-3">
                <Switch
                  checked={firstBookingOnly}
                  onCheckedChange={(checked) => {
                    setFirstBookingOnly(checked);
                    if (checked) setRequiresAuth(true);
                  }}
                  aria-label="Cupón solo para primera reserva"
                />
                <div>
                  <p className="text-xs font-bold text-[#023E8A]">
                    Solo primera reserva
                  </p>
                  <p className="text-[11px] text-[#4A5872]">
                    Ideal para bienvenida de nuevos ciclistas
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Switch
                  checked={requiresAuth || firstBookingOnly}
                  disabled={firstBookingOnly}
                  onCheckedChange={setRequiresAuth}
                  aria-label="Cupón requiere cuenta registrada"
                />
                <div>
                  <p className="text-xs font-bold text-[#023E8A]">
                    Requiere cuenta registrada
                  </p>
                  <p className="text-[11px] text-[#4A5872]">
                    No aplica para compras como invitado
                  </p>
                </div>
              </div>
            </div>

            <Button type="submit" size="md" disabled={isPending} className="min-h-10 shrink-0">
              <Plus className="h-4 w-4" aria-hidden="true" />
              {isPending ? "Creando..." : "Crear cupón"}
            </Button>
          </div>
        </form>
      </section>

      <section ref={listTopRef} className="space-y-4 scroll-mt-6">
        <div className="flex flex-col justify-between gap-3 rounded-3xl bg-white p-4 shadow-[0_10px_28px_rgba(2,62,138,0.06)] sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0077B6]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Buscar por código, descripción o taller..."
              aria-label="Buscar cupón"
              className="h-10 w-full rounded-xl bg-[#F7FBFE] pl-10 pr-3 text-sm text-[#0B132B] focus-visible:outline-2 focus-visible:outline-[#0077B6]"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { key: "all", label: "Todos" },
                { key: "active", label: "Activos" },
                { key: "inactive", label: "Desactivados" },
                { key: "expired", label: "Vencidos" },
              ] as const
            ).map((pill) => {
              const active = statusFilter === pill.key;
              return (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => {
                    setStatusFilter(pill.key);
                    setPage(1);
                  }}
                  aria-pressed={active}
                  className={cn(
                    "min-h-8 rounded-full px-3 text-xs font-semibold transition-colors cursor-pointer",
                    active
                      ? "bg-[#023E8A] text-white"
                      : "bg-[#F7FBFE] text-[#4A5872] hover:bg-[#CAF0F8]/60 hover:text-[#023E8A]"
                  )}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>
        </div>

        {filteredCoupons.length === 0 ? (
          <div className="rounded-3xl bg-white p-8 text-center text-sm text-[#4A5872] shadow-[0_10px_28px_rgba(2,62,138,0.06)]">
            No hay cupones que coincidan con el filtro aplicado.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {paginatedCoupons.map((c) => {
              const scopeLabel = c.workshop_id
                ? workshopMap.get(c.workshop_id) ?? `Taller #${c.workshop_id}`
                : "Global (todos los talleres)";
              const isExpired =
                c.expires_at !== null && new Date(c.expires_at) <= new Date();

              return (
                <article
                  key={c.id}
                  className="flex flex-col justify-between gap-3 rounded-3xl bg-white p-5 shadow-[0_10px_28px_rgba(2,62,138,0.06)]"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Tag className="h-4 w-4 text-[#0077B6]" aria-hidden="true" />
                        <span className="font-mono text-base font-extrabold text-[#023E8A]">
                          {c.code}
                        </span>
                      </div>
                      <Badge
                        variant={!c.active || isExpired ? "danger" : "success"}
                      >
                        {!c.active
                          ? "Desactivado"
                          : isExpired
                            ? "Vencido"
                            : "Activo"}
                      </Badge>
                    </div>

                    <p className="text-sm font-bold text-[#0B132B]">
                      {c.discount_type === "percentage"
                        ? `${c.discount_value}% de descuento`
                        : `${formatClp(c.discount_value)} de descuento`}{" "}
                      · {scopeLabel}
                    </p>

                    <div className="flex flex-wrap gap-1.5">
                      {c.first_booking_only && (
                        <span className="rounded-full bg-[#CAF0F8]/80 px-2.5 py-0.5 text-[11px] font-bold text-[#023E8A]">
                          1ª reserva
                        </span>
                      )}
                      {c.requires_auth && (
                        <span className="rounded-full bg-[#F7FBFE] px-2.5 py-0.5 text-[11px] font-semibold text-[#4A5872]">
                          Requiere cuenta
                        </span>
                      )}
                    </div>

                    {c.description && (
                      <p className="text-xs text-[#4A5872]">{c.description}</p>
                    )}

                    <div className="flex flex-wrap gap-3 text-xs text-[#4A5872] tabular-nums">
                      <span>
                        Usos: {c.uses_count}
                        {c.max_uses ? ` / ${c.max_uses}` : " (ilimitado)"}
                      </span>
                      {c.min_booking_clp > 0 && (
                        <span>Mínimo: {formatClp(c.min_booking_clp)}</span>
                      )}
                      {c.expires_at && (
                        <span>
                          Vence: {new Date(c.expires_at).toLocaleString("es-CL")}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="border-t border-[#E6EFF6] pt-3">
                    <Button
                      type="button"
                      size="sm"
                      variant={c.active ? "outline" : "primary"}
                      disabled={isPending}
                      onClick={() => handleToggle(c.id, !c.active)}
                      className="min-h-9"
                    >
                      <Power className="h-3.5 w-3.5" aria-hidden="true" />
                      {c.active ? "Desactivar cupón" : "Activar cupón"}
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <AdminPaginationBar
          totalItems={filteredCoupons.length}
          currentPage={safePage}
          pageSize={pageSize}
          itemLabel="cupones"
          scrollTargetRef={listTopRef}
          onPageChange={setPage}
          onPageSizeChange={(nextSize) => {
            setPageSize(nextSize);
            setPage(1);
          }}
        />
      </section>
    </div>
  );
}
