"use client";

import * as React from "react";
import {
  MapPin,
  Percent,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import { BIKE_TYPES, COMMUNES, formatClp } from "@/lib/catalog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  adminReviewWorkshopAction,
  adminUpdateWorkshopSettingsAction,
} from "@/app/admin/actions";
import type {
  AdminActionFeedback,
  AdminUserItem,
  AdminWorkshopItem,
} from "@/components/admin/types";

interface AdminWorkshopsSectionProps {
  workshops: AdminWorkshopItem[];
  users: AdminUserItem[];
  onFeedback: (feedback: AdminActionFeedback) => void;
  onRefresh: () => void;
}

export function AdminWorkshopsSection({
  workshops,
  users,
  onFeedback,
  onRefresh,
}: AdminWorkshopsSectionProps) {
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [communeFilter, setCommuneFilter] = React.useState("all");
  const [reasons, setReasons] = React.useState<Record<number, string>>({});
  const [commissions, setCommissions] = React.useState<Record<number, string>>(
    {}
  );
  const [isPending, startTransition] = React.useTransition();

  const ownerEmailMap = React.useMemo(
    () => new Map(users.map((u) => [u.id, u.email])),
    [users]
  );

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return workshops.filter((w) => {
      if (statusFilter !== "all" && w.status !== statusFilter) return false;
      if (communeFilter !== "all" && w.commune_slug !== communeFilter) {
        return false;
      }
      if (!q) return true;
      const ownerEmail = w.owner_id ? ownerEmailMap.get(w.owner_id) ?? "" : "";
      return (
        w.name.toLowerCase().includes(q) ||
        w.address.toLowerCase().includes(q) ||
        ownerEmail.toLowerCase().includes(q)
      );
    });
  }, [workshops, statusFilter, communeFilter, search, ownerEmailMap]);

  function handleDecision(
    workshopId: number,
    decision: "approved" | "rejected" | "suspended"
  ) {
    onFeedback({});
    startTransition(async () => {
      const res = await adminReviewWorkshopAction({
        workshopId,
        decision,
        reason: reasons[workshopId],
      });
      onFeedback(res);
      if (res.success) {
        onRefresh();
      }
    });
  }

  function handleSaveSettings(
    workshop: AdminWorkshopItem,
    overrideFeatured?: boolean
  ) {
    const rawCommission = commissions[workshop.id] ?? String(workshop.commission_rate_pct);
    const parsed = Number(rawCommission);
    if (Number.isNaN(parsed) || parsed < 0 || parsed > 50) {
      onFeedback({
        error: "La comisión debe ser un número entre 0% y 50%.",
      });
      return;
    }

    onFeedback({});
    startTransition(async () => {
      const res = await adminUpdateWorkshopSettingsAction({
        workshopId: workshop.id,
        commissionRatePct: parsed,
        isFeatured: overrideFeatured ?? workshop.is_featured,
      });
      onFeedback(res);
      if (res.success) {
        setCommissions((prev) => {
          const copy = { ...prev };
          delete copy[workshop.id];
          return copy;
        });
        onRefresh();
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-3 rounded-3xl border border-[#ADE8F4] bg-white p-4 sm:grid-cols-12">
        <div className="relative sm:col-span-6">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0077B6]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar taller, dirección o correo del dueño..."
            aria-label="Buscar taller"
            className="h-10 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] pl-10 pr-3 text-sm text-[#0B132B]"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filtrar por estado del taller"
          className="h-10 rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-sm text-[#0B132B] sm:col-span-3"
        >
          <option value="all">Todos los estados ({workshops.length})</option>
          <option value="pending">Pendientes</option>
          <option value="approved">Aprobados</option>
          <option value="suspended">Suspendidos</option>
          <option value="rejected">Rechazados</option>
        </select>

        <select
          value={communeFilter}
          onChange={(e) => setCommuneFilter(e.target.value)}
          aria-label="Filtrar por comuna"
          className="h-10 rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-sm text-[#0B132B] sm:col-span-3"
        >
          <option value="all">Todas las comunas</option>
          {COMMUNES.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-[#ADE8F4] bg-white p-8 text-center text-sm text-[#4A5872]">
          No hay talleres que coincidan con los filtros seleccionados.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          {filtered.map((ws) => {
            const communeLabel =
              COMMUNES.find((c) => c.slug === ws.commune_slug)?.label ??
              ws.commune_slug;
            const ownerEmail = ws.owner_id
              ? ownerEmailMap.get(ws.owner_id)
              : null;
            const activeSvcs = ws.services.filter((s) => s.active);
            const minPrice =
              activeSvcs.length > 0
                ? Math.min(...activeSvcs.map((s) => s.price_clp))
                : null;

            return (
              <article
                key={ws.id}
                className="flex flex-col justify-between gap-4 rounded-3xl border border-[#ADE8F4] bg-white p-6 shadow-[0_8px_24px_rgba(2,62,138,0.05)]"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-bold text-[#023E8A]">
                          {ws.name}
                        </h3>
                        {ws.is_featured && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#023E8A] px-2.5 py-0.5 text-[11px] font-bold text-white">
                            <Sparkles className="h-3 w-3" aria-hidden="true" />
                            Destacado
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#4A5872]">
                        <MapPin className="h-3.5 w-3.5 text-[#0077B6]" aria-hidden="true" />
                        {ws.address} · {communeLabel}
                      </p>
                      {(ws.phone || ownerEmail) && (
                        <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#4A5872]">
                          {ws.phone && (
                            <span className="inline-flex items-center gap-1">
                              <Phone className="h-3.5 w-3.5 text-[#0077B6]" aria-hidden="true" />
                              {ws.phone}
                            </span>
                          )}
                          {ownerEmail && <span>Dueño: {ownerEmail}</span>}
                        </p>
                      )}
                    </div>

                    <Badge
                      variant={
                        ws.status === "approved"
                          ? "success"
                          : ws.status === "pending"
                            ? "warning"
                            : "danger"
                      }
                    >
                      {ws.status === "approved"
                        ? "Aprobado"
                        : ws.status === "pending"
                          ? "Pendiente"
                          : ws.status === "rejected"
                            ? "Rechazado"
                            : "Suspendido"}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    {ws.supported_bike_types.map((slug) => (
                      <span
                        key={slug}
                        className="rounded-full border border-[#ADE8F4] bg-[#F7FBFE] px-2.5 py-0.5 font-semibold text-[#023E8A]"
                      >
                        {BIKE_TYPES.find((t) => t.slug === slug)?.label ?? slug}
                      </span>
                    ))}
                  </div>

                  <p className="text-xs text-[#4A5872]">
                    {activeSvcs.length} servicios activos
                    {minPrice ? ` · Desde ${formatClp(minPrice)}` : ""}
                    {ws.review_count > 0
                      ? ` · ★ ${ws.rating_avg.toFixed(1)} (${ws.review_count})`
                      : " · Sin reseñas aún"}
                  </p>

                  {ws.rejection_reason && (
                    <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-900">
                      Motivo: {ws.rejection_reason}
                    </p>
                  )}
                </div>

                {/* Commercial levers: Commission % + Featured toggle */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6EFF6] bg-[#F7FBFE] p-3.5">
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor={`commission-${ws.id}`}
                      className="text-xs font-bold text-[#023E8A]"
                    >
                      Comisión %
                    </label>
                    <div className="relative w-20">
                      <input
                        id={`commission-${ws.id}`}
                        type="number"
                        min={0}
                        max={50}
                        step={0.5}
                        value={commissions[ws.id] ?? String(ws.commission_rate_pct)}
                        onChange={(e) =>
                          setCommissions((prev) => ({
                            ...prev,
                            [ws.id]: e.target.value,
                          }))
                        }
                        className="h-8 w-full rounded-lg border border-[#ADE8F4] bg-white pl-2.5 pr-6 text-xs font-bold text-[#023E8A] tabular-nums"
                      />
                      <Percent
                        className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-[#4A5872]"
                        aria-hidden="true"
                      />
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={isPending}
                      onClick={() => handleSaveSettings(ws)}
                    >
                      Guardar
                    </Button>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    variant={ws.is_featured ? "primary" : "outline"}
                    disabled={isPending}
                    onClick={() => handleSaveSettings(ws, !ws.is_featured)}
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    {ws.is_featured ? "Destacado activo" : "Destacar en buscador"}
                  </Button>
                </div>

                <div className="space-y-3 border-t border-[#E6EFF6] pt-3">
                  {ws.status !== "rejected" && (
                    <input
                      type="text"
                      value={reasons[ws.id] ?? ""}
                      onChange={(e) =>
                        setReasons((prev) => ({
                          ...prev,
                          [ws.id]: e.target.value,
                        }))
                      }
                      placeholder="Motivo opcional si rechazas o suspendes"
                      aria-label={`Motivo para ${ws.name}`}
                      className="h-9 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-xs"
                    />
                  )}

                  <div className="flex flex-wrap gap-2">
                    {ws.status !== "approved" && (
                      <Button
                        type="button"
                        size="sm"
                        disabled={isPending}
                        onClick={() => handleDecision(ws.id, "approved")}
                      >
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        {ws.status === "suspended"
                          ? "Reactivar taller"
                          : "Aprobar taller"}
                      </Button>
                    )}
                    {ws.status === "pending" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={isPending}
                        onClick={() => handleDecision(ws.id, "rejected")}
                        className="border-rose-200 text-rose-700 hover:bg-rose-50"
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        Rechazar
                      </Button>
                    )}
                    {ws.status === "approved" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={isPending}
                        onClick={() => handleDecision(ws.id, "suspended")}
                        className="text-rose-700 hover:bg-rose-50"
                      >
                        Suspender del buscador
                      </Button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
