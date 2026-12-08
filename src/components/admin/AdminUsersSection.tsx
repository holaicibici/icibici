"use client";

import * as React from "react";
import {
  Ban,
  Bike,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Search,
  Shield,
  UserCog,
} from "lucide-react";
import { BIKE_TYPES, COMMUNES, formatClp } from "@/lib/catalog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  adminSetUserSuspensionAction,
  adminUpdateUserRoleAction,
} from "@/app/admin/actions";
import type {
  AdminActionFeedback,
  AdminBikeItem,
  AdminUserItem,
} from "@/components/admin/types";

interface AdminUsersSectionProps {
  users: AdminUserItem[];
  bikes: AdminBikeItem[];
  currentAdminId: string;
  onFeedback: (feedback: AdminActionFeedback) => void;
  onRefresh: () => void;
}

const ROLE_LABELS: Record<AdminUserItem["role"], string> = {
  cyclist: "Ciclista",
  workshop: "Taller",
  admin: "Superadmin",
};

export function AdminUsersSection({
  users,
  bikes,
  currentAdminId,
  onFeedback,
  onRefresh,
}: AdminUsersSectionProps) {
  const [search, setSearch] = React.useState("");
  const [roleFilter, setRoleFilter] = React.useState("all");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [reasons, setReasons] = React.useState<Record<string, string>>({});
  const [roleEdits, setRoleEdits] = React.useState<
    Record<string, AdminUserItem["role"]>
  >({});
  const [expandedUserId, setExpandedUserId] = React.useState<string | null>(
    null
  );
  const [isPending, startTransition] = React.useTransition();

  const bikesByUser = React.useMemo(() => {
    const map = new Map<string, AdminBikeItem[]>();
    for (const bike of bikes) {
      if (bike.archived_at) continue;
      const list = map.get(bike.user_id) ?? [];
      list.push(bike);
      map.set(bike.user_id, list);
    }
    return map;
  }, [bikes]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (statusFilter === "active" && u.is_suspended) return false;
      if (statusFilter === "suspended" && !u.is_suspended) return false;
      if (!q) return true;
      return (
        u.full_name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.workshop_name ?? "").toLowerCase().includes(q)
      );
    });
  }, [users, roleFilter, statusFilter, search]);

  function handleRoleChange(user: AdminUserItem) {
    const nextRole = roleEdits[user.id] ?? user.role;
    if (nextRole === user.role) return;
    onFeedback({});
    startTransition(async () => {
      const res = await adminUpdateUserRoleAction({
        targetUserId: user.id,
        newRole: nextRole,
      });
      onFeedback(res);
      if (res.success) {
        setRoleEdits((prev) => {
          const copy = { ...prev };
          delete copy[user.id];
          return copy;
        });
        onRefresh();
      }
    });
  }

  function handleSuspension(user: AdminUserItem, suspend: boolean) {
    onFeedback({});
    startTransition(async () => {
      const res = await adminSetUserSuspensionAction({
        targetUserId: user.id,
        suspend,
        reason: reasons[user.id],
      });
      onFeedback(res);
      if (res.success) {
        setRoleEdits((prev) => {
          const copy = { ...prev };
          delete copy[user.id];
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
            placeholder="Buscar por nombre, correo o taller..."
            aria-label="Buscar usuario"
            className="h-10 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] pl-10 pr-3 text-sm text-[#0B132B]"
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          aria-label="Filtrar por rol"
          className="h-10 rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-sm text-[#0B132B] sm:col-span-3"
        >
          <option value="all">Todos los roles ({users.length})</option>
          <option value="cyclist">Ciclistas</option>
          <option value="workshop">Talleres</option>
          <option value="admin">Administradores</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filtrar por estado de cuenta"
          className="h-10 rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-sm text-[#0B132B] sm:col-span-3"
        >
          <option value="all">Activos y suspendidos</option>
          <option value="active">Solo activos</option>
          <option value="suspended">Solo suspendidos</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-[#ADE8F4] bg-white p-8 text-center text-sm text-[#4A5872]">
          No hay cuentas que coincidan con esa búsqueda.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((user) => {
            const isSelf = user.id === currentAdminId;
            const userBikes = bikesByUser.get(user.id) ?? [];
            const isExpanded = expandedUserId === user.id;
            const communeLabel = user.preferred_commune_slug
              ? COMMUNES.find((c) => c.slug === user.preferred_commune_slug)
                  ?.label ?? user.preferred_commune_slug
              : null;

            return (
              <article
                key={user.id}
                className="rounded-3xl border border-[#ADE8F4] bg-white p-5 shadow-[0_8px_24px_rgba(2,62,138,0.05)] space-y-4"
              >
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-[#023E8A]">
                        {user.full_name || "Sin nombre"}
                      </h3>
                      <Badge
                        variant={
                          user.role === "admin"
                            ? "navy"
                            : user.role === "workshop"
                              ? "warning"
                              : "ice"
                        }
                      >
                        {ROLE_LABELS[user.role]}
                      </Badge>
                      {user.is_suspended ? (
                        <Badge variant="danger">Suspendido</Badge>
                      ) : (
                        <Badge variant="success">Activo</Badge>
                      )}
                      {isSelf && (
                        <span className="rounded-full bg-[#CAF0F8] px-2 py-0.5 text-[11px] font-bold text-[#023E8A]">
                          Tu sesión actual
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-[#4A5872]">
                      {user.email}
                      {user.phone ? ` · ${user.phone}` : ""}
                      {communeLabel ? ` · ${communeLabel}` : ""}
                    </p>

                    <div className="flex flex-wrap gap-3 pt-1 text-xs font-medium text-[#0B132B]">
                      <span>{user.bikes_count} bicis</span>
                      <span>{user.bookings_count} reservas</span>
                      <span className="tabular-nums">
                        Gasto total: {formatClp(user.total_spent_clp)}
                      </span>
                      {user.workshop_name && (
                        <span className="text-[#0077B6]">
                          Taller: {user.workshop_name} ({user.workshop_status})
                        </span>
                      )}
                    </div>

                    {user.is_suspended && user.suspended_reason && (
                      <p className="mt-1 rounded-xl bg-rose-50 px-3 py-1.5 text-xs text-rose-900">
                        Motivo de suspensión: {user.suspended_reason}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1.5">
                      <UserCog
                        className="h-4 w-4 text-[#0077B6]"
                        aria-hidden="true"
                      />
                      <select
                        value={roleEdits[user.id] ?? user.role}
                        disabled={isSelf || isPending}
                        onChange={(e) =>
                          setRoleEdits((prev) => ({
                            ...prev,
                            [user.id]: e.target.value as AdminUserItem["role"],
                          }))
                        }
                        aria-label={`Rol de ${user.email}`}
                        className="h-9 rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-2.5 text-xs font-semibold text-[#023E8A] disabled:opacity-60"
                      >
                        <option value="cyclist">Ciclista</option>
                        <option value="workshop">Taller</option>
                        <option value="admin">Superadmin</option>
                      </select>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={
                          isSelf ||
                          isPending ||
                          (roleEdits[user.id] ?? user.role) === user.role
                        }
                        onClick={() => handleRoleChange(user)}
                      >
                        <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                        Aplicar rol
                      </Button>
                    </div>

                    {userBikes.length > 0 && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setExpandedUserId(isExpanded ? null : user.id)
                        }
                      >
                        <Bike className="h-3.5 w-3.5" aria-hidden="true" />
                        Ver bicis ({userBikes.length})
                        {isExpanded ? (
                          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </Button>
                    )}
                  </div>
                </div>

                {isExpanded && userBikes.length > 0 && (
                  <div className="grid grid-cols-1 gap-2 rounded-2xl border border-[#E6EFF6] bg-[#F7FBFE] p-3.5 sm:grid-cols-2 lg:grid-cols-3">
                    {userBikes.map((bike) => {
                      const typeLabel =
                        BIKE_TYPES.find((t) => t.slug === bike.bike_type_slug)
                          ?.label ?? bike.bike_type_slug;
                      return (
                        <div
                          key={bike.id}
                          className="rounded-xl border border-[#ADE8F4] bg-white px-3 py-2 text-xs"
                        >
                          <p className="font-bold text-[#023E8A]">
                            {bike.nickname || `${bike.brand} ${bike.model ?? ""}`}
                          </p>
                          <p className="text-[#4A5872]">
                            {bike.brand} {bike.model ?? ""} · {typeLabel}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}

                {!isSelf && (
                  <div className="flex flex-col gap-2 border-t border-[#E6EFF6] pt-3 sm:flex-row sm:items-center">
                    {!user.is_suspended && (
                      <input
                        type="text"
                        value={reasons[user.id] ?? ""}
                        onChange={(e) =>
                          setReasons((prev) => ({
                            ...prev,
                            [user.id]: e.target.value,
                          }))
                        }
                        placeholder="Motivo de suspensión (opcional)"
                        aria-label={`Motivo de suspensión para ${user.email}`}
                        className="h-9 flex-1 rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-xs"
                      />
                    )}
                    {user.is_suspended ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={isPending}
                        onClick={() => handleSuspension(user, false)}
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        Reactivar cuenta
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={isPending}
                        onClick={() => handleSuspension(user, true)}
                        className="text-rose-700 hover:bg-rose-50"
                      >
                        <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                        Dar de baja / Suspender
                      </Button>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
