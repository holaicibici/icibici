"use client";

import * as React from "react";
import {
  Ban,
  CheckCircle2,
  Search,
  ShieldCheck,
  ShieldMinus,
  ShieldPlus,
  Store,
  UserPlus,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  adminSetUserSuspensionAction,
  adminUpdateUserRoleAction,
} from "@/app/admin/actions";
import { ACTIVE_BOOKING_STATUSES } from "@/lib/bookings";
import { AdminPaginationBar } from "@/components/admin/AdminPaginationBar";
import type {
  AdminActionFeedback,
  AdminBookingItem,
  AdminUserItem,
} from "@/components/admin/types";
import { cn } from "@/lib/utils";

interface AdminTeamSectionProps {
  users: AdminUserItem[];
  bookings: AdminBookingItem[];
  currentAdminId: string;
  onInspectBookings?: (query: string) => void;
  onFeedback: (feedback: AdminActionFeedback) => void;
  onRefresh: () => void;
}

const WORKSHOP_STATUS_LABELS: Record<string, string> = {
  pending: "Pendiente",
  approved: "Aprobado",
  rejected: "Rechazado",
  suspended: "Suspendido",
};

function computeInitials(fullName?: string | null, email?: string | null): string {
  const source = (fullName || "").trim();
  if (source) {
    const parts = source.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return source.slice(0, 2).toUpperCase();
  }
  return (email || "EQ").slice(0, 2).toUpperCase();
}

export function AdminTeamSection({
  users,
  bookings,
  currentAdminId,
  onInspectBookings,
  onFeedback,
  onRefresh,
}: AdminTeamSectionProps) {
  const listTopRef = React.useRef<HTMLDivElement>(null);

  const [subTab, setSubTab] = React.useState<"admins" | "workshops">("admins");
  const [promoteQuery, setPromoteQuery] = React.useState("");
  const [workshopSearch, setWorkshopSearch] = React.useState("");
  const [confirmOwnerSuspendId, setConfirmOwnerSuspendId] = React.useState<
    string | null
  >(null);
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);
  const [isPending, startTransition] = React.useTransition();

  const admins = React.useMemo(
    () =>
      users
        .filter((u) => u.role === "admin")
        .sort((a, b) => {
          if (a.id === currentAdminId) return -1;
          if (b.id === currentAdminId) return 1;
          return a.created_at.localeCompare(b.created_at);
        }),
    [users, currentAdminId]
  );

  const workshopOwners = React.useMemo(
    () => users.filter((u) => u.role === "workshop"),
    [users]
  );

  const promoteCandidates = React.useMemo(() => {
    const q = promoteQuery.trim().toLowerCase();
    if (!q) return [];
    return users
      .filter(
        (u) =>
          u.role !== "admin" &&
          !u.is_suspended &&
          (u.email.toLowerCase().includes(q) ||
            u.full_name.toLowerCase().includes(q))
      )
      .slice(0, 6);
  }, [users, promoteQuery]);

  const filteredWorkshopOwners = React.useMemo(() => {
    const q = workshopSearch.trim().toLowerCase();
    if (!q) return workshopOwners;
    return workshopOwners.filter(
      (u) =>
        u.full_name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.workshop_name ?? "").toLowerCase().includes(q)
    );
  }, [workshopOwners, workshopSearch]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredWorkshopOwners.length / pageSize)
  );
  const safePage = Math.min(page, totalPages);
  const paginatedOwners = React.useMemo(
    () =>
      filteredWorkshopOwners.slice(
        (safePage - 1) * pageSize,
        safePage * pageSize
      ),
    [filteredWorkshopOwners, safePage, pageSize]
  );

  function handleRoleChange(
    userId: string,
    newRole: "cyclist" | "workshop" | "admin"
  ) {
    onFeedback({});
    startTransition(async () => {
      const res = await adminUpdateUserRoleAction({
        targetUserId: userId,
        newRole,
      });
      onFeedback(res);
      if (res.success) {
        setPromoteQuery("");
        onRefresh();
      }
    });
  }

  function handleSuspension(userId: string, suspend: boolean) {
    onFeedback({});
    startTransition(async () => {
      const res = await adminSetUserSuspensionAction({
        targetUserId: userId,
        suspend,
      });
      onFeedback(res);
      if (res.success) onRefresh();
    });
  }

  return (
    <div ref={listTopRef} className="space-y-5 scroll-mt-6">
      {/* Sub-tab switch */}
      <div className="inline-flex flex-wrap gap-1.5 rounded-2xl bg-white p-1.5 shadow-[0_8px_24px_rgba(2,62,138,0.05)]">
        <button
          type="button"
          onClick={() => setSubTab("admins")}
          aria-pressed={subTab === "admins"}
          className={cn(
            "inline-flex min-h-10 items-center gap-2 rounded-xl px-4 text-xs font-bold transition-colors cursor-pointer sm:text-sm",
            subTab === "admins"
              ? "bg-[#023E8A] text-white"
              : "text-[#4A5872] hover:text-[#023E8A]"
          )}
        >
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          <span>Equipo icibici</span>
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-[11px] tabular-nums",
              subTab === "admins"
                ? "bg-white/20 text-white"
                : "bg-[#CAF0F8]/70 text-[#023E8A]"
            )}
          >
            {admins.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setSubTab("workshops");
            setPage(1);
          }}
          aria-pressed={subTab === "workshops"}
          className={cn(
            "inline-flex min-h-10 items-center gap-2 rounded-xl px-4 text-xs font-bold transition-colors cursor-pointer sm:text-sm",
            subTab === "workshops"
              ? "bg-[#023E8A] text-white"
              : "text-[#4A5872] hover:text-[#023E8A]"
          )}
        >
          <Store className="h-4 w-4" aria-hidden="true" />
          <span>Cuentas de taller</span>
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-[11px] tabular-nums",
              subTab === "workshops"
                ? "bg-white/20 text-white"
                : "bg-[#CAF0F8]/70 text-[#023E8A]"
            )}
          >
            {workshopOwners.length}
          </span>
        </button>
      </div>

      {subTab === "admins" ? (
        <div className="space-y-5">
          {/* Current team list */}
          <div className="overflow-hidden rounded-3xl bg-white shadow-[0_10px_28px_rgba(2,62,138,0.06)]">
            <div className="border-b border-[#E6EFF6] px-5 py-4">
              <h2 className="text-base font-extrabold text-[#023E8A]">
                Administradores con acceso Superadmin
              </h2>
              <p className="text-xs text-[#4A5872]">
                Estas cuentas pueden aprobar talleres, gestionar comisiones,
                cupones, reseñas y cuentas de usuarios.
              </p>
            </div>

            <div className="divide-y divide-[#E6EFF6]">
              {admins.map((admin) => {
                const isSelf = admin.id === currentAdminId;
                return (
                  <article
                    key={admin.id}
                    className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#023E8A] text-xs font-extrabold text-white">
                        {computeInitials(admin.full_name, admin.email)}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-extrabold text-[#023E8A]">
                            {admin.full_name || "Administrador"}
                          </p>
                          {isSelf && <Badge variant="ice">Tú</Badge>}
                          <Badge
                            variant={admin.is_suspended ? "danger" : "success"}
                          >
                            {admin.is_suspended ? "Suspendida" : "Activa"}
                          </Badge>
                        </div>
                        <p className="truncate text-xs text-[#4A5872]">
                          {admin.email} · Desde{" "}
                          {new Date(admin.created_at).toLocaleDateString(
                            "es-CL"
                          )}
                        </p>
                      </div>
                    </div>

                    {isSelf ? (
                      <span className="text-xs font-semibold text-[#4A5872]">
                        Sesión actual protegida
                      </span>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={isPending}
                          onClick={() => handleRoleChange(admin.id, "cyclist")}
                          className="min-h-9"
                        >
                          <ShieldMinus
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          Quitar rol admin
                        </Button>
                        {admin.is_suspended ? (
                          <Button
                            type="button"
                            size="sm"
                            disabled={isPending}
                            onClick={() => handleSuspension(admin.id, false)}
                            className="min-h-9"
                          >
                            <CheckCircle2
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            Reactivar
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={isPending}
                            onClick={() => handleSuspension(admin.id, true)}
                            className="min-h-9 text-rose-700 hover:bg-rose-50"
                          >
                            <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                            Suspender
                          </Button>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </div>

          {/* Promote existing user to admin */}
          <section className="rounded-3xl bg-white p-5 shadow-[0_10px_28px_rgba(2,62,138,0.06)] space-y-4">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#CAF0F8]/80 text-[#023E8A]">
                <UserPlus className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-extrabold text-[#023E8A]">
                  Agregar miembro al equipo icibici
                </h2>
                <p className="text-xs text-[#4A5872]">
                  Busca una cuenta activa registrada en icibici por correo o
                  nombre para otorgarle permisos de Superadmin.
                </p>
              </div>
            </div>

            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0077B6]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={promoteQuery}
                onChange={(e) => setPromoteQuery(e.target.value)}
                placeholder="Escribe correo o nombre del futuro administrador..."
                aria-label="Buscar usuario para promover a Superadmin"
                className="h-11 w-full rounded-xl bg-[#F7FBFE] pl-10 pr-4 text-sm text-[#0B132B] placeholder:text-[#4A5872]/80 focus-visible:outline-2 focus-visible:outline-[#0077B6]"
              />
            </div>

            {promoteQuery.trim().length > 0 && (
              <div className="divide-y divide-[#E6EFF6] rounded-2xl bg-[#F7FBFE] overflow-hidden">
                {promoteCandidates.length === 0 ? (
                  <p className="px-4 py-3.5 text-xs text-[#4A5872]">
                    No encontramos cuentas activas (no admin) que coincidan con
                    &ldquo;{promoteQuery.trim()}&rdquo;.
                  </p>
                ) : (
                  promoteCandidates.map((candidate) => (
                    <div
                      key={candidate.id}
                      className="flex flex-col justify-between gap-2 px-4 py-3 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-extrabold text-[#023E8A]">
                          {candidate.full_name || "Sin nombre"}
                          <span className="ml-2 rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#4A5872]">
                            {candidate.role === "workshop"
                              ? "Taller"
                              : "Ciclista"}
                          </span>
                        </p>
                        <p className="truncate text-xs text-[#4A5872]">
                          {candidate.email}
                        </p>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        disabled={isPending}
                        onClick={() => handleRoleChange(candidate.id, "admin")}
                        className="min-h-9 shrink-0"
                      >
                        <ShieldPlus
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                        Hacer Superadmin
                      </Button>
                    </div>
                  ))
                )}
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="rounded-3xl bg-white p-4 shadow-[0_10px_28px_rgba(2,62,138,0.06)]">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0077B6]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={workshopSearch}
                onChange={(e) => {
                  setWorkshopSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Buscar dueño por nombre, correo o taller vinculado..."
                aria-label="Buscar cuenta de taller"
                className="h-10 w-full rounded-xl bg-[#F7FBFE] pl-10 pr-3 text-sm text-[#0B132B] placeholder:text-[#4A5872]/80 focus-visible:outline-2 focus-visible:outline-[#0077B6]"
              />
            </div>
          </div>

          {filteredWorkshopOwners.length === 0 ? (
            <div className="rounded-3xl bg-white p-10 text-center text-sm text-[#4A5872] shadow-[0_10px_28px_rgba(2,62,138,0.06)]">
              No hay cuentas de taller que coincidan con la búsqueda.
            </div>
          ) : (
            <div className="overflow-hidden rounded-3xl bg-white shadow-[0_10px_28px_rgba(2,62,138,0.06)]">
              <div className="hidden lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,1.4fr)_110px_220px] lg:items-center lg:gap-4 border-b border-[#E6EFF6] bg-[#F7FBFE]/80 px-5 py-3 text-[11px] font-extrabold uppercase tracking-wider text-[#4A5872]">
                <span>Responsable</span>
                <span>Taller vinculado</span>
                <span>Estado cuenta</span>
                <span className="text-right">Acciones</span>
              </div>

              <div className="divide-y divide-[#E6EFF6]">
                {paginatedOwners.map((owner) => {
                  const ownerActiveBookings = owner.workshop_name
                    ? bookings.filter(
                        (b) =>
                          b.workshop_name === owner.workshop_name &&
                          ACTIVE_BOOKING_STATUSES.has(b.status)
                      )
                    : [];
                  const isConfirming = confirmOwnerSuspendId === owner.id;

                  return (
                    <article
                      key={owner.id}
                      className="space-y-3 px-4 py-3.5 transition-colors hover:bg-[#F7FBFE]/70 sm:px-5"
                    >
                      <div className="flex flex-col gap-3 lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,1.4fr)_110px_220px] lg:items-center lg:gap-4">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#CAF0F8]/70 text-xs font-extrabold text-[#023E8A]">
                            {computeInitials(owner.full_name, owner.email)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-extrabold text-[#023E8A]">
                              {owner.full_name || "Sin nombre"}
                            </p>
                            <p className="truncate text-xs text-[#4A5872]">
                              {owner.email}
                            </p>
                          </div>
                        </div>

                        <div className="min-w-0 text-xs">
                          <p className="truncate font-bold text-[#0B132B]">
                            {owner.workshop_name || "Sin taller vinculado"}
                          </p>
                          {owner.workshop_status && (
                            <p className="text-[11px] text-[#4A5872]">
                              Estado taller:{" "}
                              {WORKSHOP_STATUS_LABELS[owner.workshop_status] ??
                                owner.workshop_status}
                            </p>
                          )}
                        </div>

                        <div>
                          <Badge
                            variant={owner.is_suspended ? "danger" : "success"}
                          >
                            {owner.is_suspended ? "Suspendida" : "Activa"}
                          </Badge>
                        </div>

                        <div className="flex flex-wrap gap-2 lg:justify-end">
                          {owner.is_suspended ? (
                            <Button
                              type="button"
                              size="sm"
                              disabled={isPending}
                              onClick={() => handleSuspension(owner.id, false)}
                              className="min-h-9"
                            >
                              <CheckCircle2
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              Reactivar
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              disabled={isPending}
                              onClick={() => setConfirmOwnerSuspendId(owner.id)}
                              className="min-h-9 text-rose-700 hover:bg-rose-50"
                            >
                              <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                              Suspender
                            </Button>
                          )}
                        </div>
                      </div>

                      {isConfirming && (
                        <div className="space-y-2 rounded-2xl bg-amber-50 p-3.5 text-xs text-amber-950">
                          <p className="font-bold">
                            Al suspender esta cuenta, su taller{" "}
                            {owner.workshop_name
                              ? `“${owner.workshop_name}”`
                              : "asociado"}{" "}
                            también quedará suspendido y oculto de{" "}
                            <strong>/buscar</strong>.
                          </p>
                          {ownerActiveBookings.length > 0 && (
                            <p className="text-amber-900">
                              Atención: tiene{" "}
                              <strong>{ownerActiveBookings.length}</strong>{" "}
                              {ownerActiveBookings.length === 1
                                ? "reserva activa"
                                : "reservas activas"}{" "}
                              que no se cancelarán automáticamente.
                            </p>
                          )}
                          <div className="flex flex-wrap gap-2">
                            <Button
                              type="button"
                              size="sm"
                              disabled={isPending}
                              onClick={() => {
                                setConfirmOwnerSuspendId(null);
                                handleSuspension(owner.id, true);
                              }}
                              className="bg-rose-700 hover:bg-rose-800"
                            >
                              Confirmar suspensión
                            </Button>
                            {owner.workshop_name &&
                              ownerActiveBookings.length > 0 &&
                              onInspectBookings && (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    onInspectBookings(owner.workshop_name!)
                                  }
                                >
                                  Ver reservas activas
                                </Button>
                              )}
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => setConfirmOwnerSuspendId(null)}
                            >
                              Cancelar
                            </Button>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          <AdminPaginationBar
            totalItems={filteredWorkshopOwners.length}
            currentPage={safePage}
            pageSize={pageSize}
            itemLabel="cuentas de taller"
            scrollTargetRef={listTopRef}
            onPageChange={setPage}
            onPageSizeChange={(nextSize) => {
              setPageSize(nextSize);
              setPage(1);
            }}
          />
        </div>
      )}
    </div>
  );
}
