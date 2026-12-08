"use client";

import * as React from "react";
import { Plus, Power, Tag } from "lucide-react";
import { formatClp } from "@/lib/catalog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  adminCreateCouponAction,
  adminToggleCouponAction,
} from "@/app/admin/actions";
import type {
  AdminActionFeedback,
  AdminCouponItem,
  AdminWorkshopItem,
} from "@/components/admin/types";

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
  const [isPending, startTransition] = React.useTransition();

  const workshopMap = React.useMemo(
    () => new Map(workshops.map((w) => [w.id, w.name])),
    [workshops]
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
      });
      onFeedback(res);
      if (res.success) {
        setCode("");
        setDescription("");
        setMaxUses("");
        setExpiresAt("");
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
      <section className="rounded-3xl border border-[#ADE8F4] bg-white p-6 shadow-[0_8px_24px_rgba(2,62,138,0.05)] space-y-5">
        <div>
          <h2 className="text-lg font-bold text-[#023E8A]">
            Crear cupón promocional
          </h2>
          <p className="text-xs text-[#4A5872]">
            Los ciclistas podrán canjear estos cupones directamente en el checkout antes de confirmar la reserva.
          </p>
        </div>

        <form onSubmit={handleCreate} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
              className="h-10 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-sm font-bold uppercase text-[#023E8A]"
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
              className="h-10 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-sm text-[#0B132B]"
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
              className="h-10 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-sm font-semibold tabular-nums text-[#0B132B]"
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
              className="h-10 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-sm text-[#0B132B]"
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
              className="h-10 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-sm tabular-nums text-[#0B132B]"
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
              className="h-10 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-sm tabular-nums text-[#0B132B]"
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
              className="h-10 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-sm text-[#0B132B]"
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
              className="h-10 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-sm text-[#0B132B]"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
            <Button type="submit" size="md" disabled={isPending}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              {isPending ? "Creando..." : "Crear cupón"}
            </Button>
          </div>
        </form>
      </section>

      <section className="space-y-3">
        <h3 className="text-lg font-bold text-[#023E8A]">
          Cupones creados ({coupons.length})
        </h3>
        {coupons.length === 0 ? (
          <div className="rounded-3xl border border-[#ADE8F4] bg-white p-8 text-center text-sm text-[#4A5872]">
            Aún no hay cupones registrados. Crea el primero arriba para promociones o compensaciones.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {coupons.map((c) => {
              const scopeLabel = c.workshop_id
                ? workshopMap.get(c.workshop_id) ?? `Taller #${c.workshop_id}`
                : "Global (todos los talleres)";
              const isExpired =
                c.expires_at !== null && new Date(c.expires_at) <= new Date();

              return (
                <article
                  key={c.id}
                  className="flex flex-col justify-between gap-3 rounded-3xl border border-[#ADE8F4] bg-white p-5 shadow-[0_8px_24px_rgba(2,62,138,0.05)]"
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
                        variant={
                          !c.active || isExpired ? "danger" : "success"
                        }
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
      </section>
    </div>
  );
}
