"use client";

import * as React from "react";
import {
  CalendarCheck,
  Eye,
  EyeOff,
  Search,
  Star,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { adminModerateReviewAction } from "@/app/admin/actions";
import { AdminPaginationBar } from "@/components/admin/AdminPaginationBar";
import type {
  AdminActionFeedback,
  AdminReviewItem,
} from "@/components/admin/types";
import { cn } from "@/lib/utils";

interface AdminReviewsSectionProps {
  reviews: AdminReviewItem[];
  onInspectBookings?: (query: string) => void;
  onFeedback: (feedback: AdminActionFeedback) => void;
  onRefresh: () => void;
}

function subscribeDesktopDrawer(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia("(min-width: 1024px)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getDesktopDrawerSnapshot() {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(min-width: 1024px)").matches;
}

function getDesktopDrawerServerSnapshot() {
  return true;
}

interface ReviewDrawerBodyProps {
  review: AdminReviewItem;
  onInspectBookings?: (query: string) => void;
  onFeedback: (feedback: AdminActionFeedback) => void;
  onRefresh: () => void;
  onClose: () => void;
}

function ReviewDrawerBody({
  review,
  onInspectBookings,
  onFeedback,
  onRefresh,
  onClose,
}: ReviewDrawerBodyProps) {
  const [reason, setReason] = React.useState(review.hidden_reason ?? "");
  const [isPending, startTransition] = React.useTransition();

  const dimensions = [
    { label: "Puntualidad", score: review.punctuality },
    { label: "Respuesta", score: review.response_time },
    { label: "Calidad de trabajo", score: review.work_quality },
    { label: "Amabilidad", score: review.kindness },
    { label: "Confianza", score: review.trust },
  ];

  function handleModerate(hide: boolean) {
    onFeedback({});
    startTransition(async () => {
      const res = await adminModerateReviewAction({
        reviewId: review.id,
        hide,
        reason,
      });
      onFeedback(res);
      if (res.success) {
        onRefresh();
        onClose();
      }
    });
  }

  return (
    <>
      <DrawerHeader className="flex-row items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <DrawerTitle className="truncate">{review.workshop_name}</DrawerTitle>
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums",
                review.overall_rating <= 3
                  ? "bg-amber-100 text-amber-950"
                  : "bg-[#CAF0F8] text-[#023E8A]"
              )}
            >
              <Star className="h-3 w-3 fill-current" aria-hidden="true" />
              {review.overall_rating.toFixed(1)}
            </span>
            <Badge variant={review.is_hidden ? "danger" : "success"}>
              {review.is_hidden ? "Oculta" : "Visible"}
            </Badge>
          </div>
          <DrawerDescription>
            Evaluado por <strong>{review.reviewer_name}</strong> ·{" "}
            {new Date(review.created_at).toLocaleString("es-CL")}
          </DrawerDescription>
        </div>

        <DrawerClose
          aria-label="Cerrar reseña"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F7FBFE] text-[#4A5872] transition-colors hover:bg-[#CAF0F8]/70 hover:text-[#023E8A] cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </DrawerClose>
      </DrawerHeader>

      <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6 sm:px-6">
        {/* 5-dimension bars */}
        <section className="space-y-3 rounded-2xl bg-[#F7FBFE] p-4">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#023E8A]">
            Evaluación por dimensión
          </h3>
          <div className="space-y-2.5">
            {dimensions.map((d) => {
              const pct = Math.min(100, Math.max(0, (d.score / 5) * 100));
              const barColor =
                d.score <= 2
                  ? "bg-rose-500"
                  : d.score <= 3
                    ? "bg-amber-400"
                    : "bg-[#0077B6]";
              return (
                <div key={d.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#0B132B]">
                      {d.label}
                    </span>
                    <span className="font-extrabold text-[#023E8A] tabular-nums">
                      {d.score}/5
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white">
                    <div
                      className={cn("h-full rounded-full transition-all", barColor)}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Comment */}
        <section className="space-y-2">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#023E8A]">
            Comentario del ciclista
          </h3>
          <p className="rounded-2xl bg-[#F7FBFE] px-4 py-3.5 text-sm leading-relaxed italic text-[#0B132B]">
            {review.comment
              ? `“${review.comment}”`
              : "El ciclista no dejó un comentario escrito."}
          </p>
        </section>

        {onInspectBookings && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              onClose();
              onInspectBookings(review.workshop_name);
            }}
            className="min-h-9"
          >
            <CalendarCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Ver reservas de {review.workshop_name}
          </Button>
        )}

        {/* Moderation */}
        <section className="space-y-3 border-t border-[#E6EFF6] pt-5">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#023E8A]">
            Moderación
          </h3>

          {review.is_hidden && review.hidden_reason && (
            <p className="rounded-2xl bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900">
              <strong>Motivo actual:</strong> {review.hidden_reason}
            </p>
          )}

          {review.is_hidden ? (
            <Button
              type="button"
              size="sm"
              disabled={isPending}
              onClick={() => handleModerate(false)}
              className="min-h-10"
            >
              <Eye className="h-4 w-4" aria-hidden="true" />
              Restaurar reseña y recalcular promedio
            </Button>
          ) : (
            <div className="space-y-2.5">
              <textarea
                rows={2}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Motivo si decides ocultar esta reseña (ej. spam, insulto, datos personales)..."
                aria-label={`Motivo de moderación para reseña ${review.id}`}
                className="w-full resize-none rounded-2xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 py-2.5 text-xs text-[#0B132B] focus-visible:outline-2 focus-visible:outline-[#0077B6]"
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isPending}
                onClick={() => handleModerate(true)}
                className="min-h-10 border-rose-200 text-rose-700 hover:bg-rose-50"
              >
                <EyeOff className="h-4 w-4" aria-hidden="true" />
                Ocultar reseña y recalcular promedio
              </Button>
            </div>
          )}
        </section>
      </div>
    </>
  );
}

export function AdminReviewsSection({
  reviews,
  onInspectBookings,
  onFeedback,
  onRefresh,
}: AdminReviewsSectionProps) {
  const isDesktop = React.useSyncExternalStore(
    subscribeDesktopDrawer,
    getDesktopDrawerSnapshot,
    getDesktopDrawerServerSnapshot
  );
  const listTopRef = React.useRef<HTMLDivElement>(null);

  const [search, setSearch] = React.useState("");
  const [filter, setFilter] = React.useState<
    "all" | "low" | "visible" | "hidden"
  >("all");
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);
  const [selectedReviewId, setSelectedReviewId] = React.useState<number | null>(
    null
  );

  const counts = React.useMemo(() => {
    let low = 0;
    let visible = 0;
    let hidden = 0;
    for (const r of reviews) {
      if (r.overall_rating <= 3) low += 1;
      if (r.is_hidden) hidden += 1;
      else visible += 1;
    }
    return { all: reviews.length, low, visible, hidden };
  }, [reviews]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return reviews.filter((r) => {
      if (filter === "low" && r.overall_rating > 3) return false;
      if (filter === "visible" && r.is_hidden) return false;
      if (filter === "hidden" && !r.is_hidden) return false;
      if (!q) return true;
      return (
        r.workshop_name.toLowerCase().includes(q) ||
        r.reviewer_name.toLowerCase().includes(q) ||
        (r.comment ?? "").toLowerCase().includes(q)
      );
    });
  }, [reviews, filter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = React.useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage, pageSize]
  );

  const selectedReview = React.useMemo(
    () => reviews.find((r) => r.id === selectedReviewId) ?? null,
    [reviews, selectedReviewId]
  );

  return (
    <div ref={listTopRef} className="space-y-5 scroll-mt-6">
      <div className="rounded-3xl bg-white p-4 shadow-[0_10px_28px_rgba(2,62,138,0.06)] space-y-3">
        <div className="relative">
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
            placeholder="Buscar por taller, autor o comentario..."
            aria-label="Buscar reseña"
            className="h-10 w-full rounded-xl bg-[#F7FBFE] pl-10 pr-3 text-sm text-[#0B132B] focus-visible:outline-2 focus-visible:outline-[#0077B6]"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { key: "all", label: "Todas", count: counts.all },
              { key: "low", label: "≤ 3 ★ (Atención)", count: counts.low },
              { key: "visible", label: "Visibles", count: counts.visible },
              { key: "hidden", label: "Ocultas", count: counts.hidden },
            ] as const
          ).map((pill) => {
            const active = filter === pill.key;
            const warn = pill.key === "low" && pill.count > 0 && !active;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => {
                  setFilter(pill.key);
                  setPage(1);
                }}
                aria-pressed={active}
                className={cn(
                  "inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors cursor-pointer",
                  active
                    ? "bg-[#023E8A] text-white"
                    : warn
                      ? "bg-amber-100 text-amber-950 hover:bg-amber-200"
                      : "bg-[#F7FBFE] text-[#4A5872] hover:bg-[#CAF0F8]/60 hover:text-[#023E8A]"
                )}
              >
                <span>{pill.label}</span>
                <span className="tabular-nums text-[11px] opacity-85">
                  {pill.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl bg-white p-10 text-center text-sm text-[#4A5872] shadow-[0_10px_28px_rgba(2,62,138,0.06)]">
          No hay reseñas que coincidan con este filtro.
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl bg-white shadow-[0_10px_28px_rgba(2,62,138,0.06)]">
          <div className="hidden lg:grid lg:grid-cols-[minmax(0,1.5fr)_85px_minmax(0,2fr)_105px_100px] lg:items-center lg:gap-4 border-b border-[#E6EFF6] bg-[#F7FBFE]/80 px-5 py-3 text-[11px] font-extrabold uppercase tracking-wider text-[#4A5872]">
            <span>Taller y autor</span>
            <span>Nota</span>
            <span>Comentario</span>
            <span>Estado</span>
            <span className="text-right">Acción</span>
          </div>

          <div className="divide-y divide-[#E6EFF6]">
            {paginated.map((r) => {
              const isLow = r.overall_rating <= 3;
              return (
                <article
                  key={r.id}
                  className={cn(
                    "flex flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-[#F7FBFE]/70 sm:px-5 lg:grid lg:grid-cols-[minmax(0,1.5fr)_85px_minmax(0,2fr)_105px_100px] lg:items-center lg:gap-4",
                    isLow && !r.is_hidden && "bg-amber-50/35 hover:bg-amber-50/60"
                  )}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-extrabold text-[#023E8A]">
                      {r.workshop_name}
                    </p>
                    <p className="truncate text-xs text-[#4A5872]">
                      {r.reviewer_name} ·{" "}
                      <span className="tabular-nums">
                        {new Date(r.created_at).toLocaleDateString("es-CL")}
                      </span>
                    </p>
                  </div>

                  <div>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums",
                        isLow
                          ? "bg-amber-100 text-amber-950"
                          : "bg-[#CAF0F8]/80 text-[#023E8A]"
                      )}
                    >
                      <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                      {r.overall_rating.toFixed(1)}
                    </span>
                  </div>

                  <p className="truncate text-xs italic text-[#4A5872]">
                    {r.comment ? `“${r.comment}”` : "Sin comentario escrito."}
                  </p>

                  <div>
                    <Badge variant={r.is_hidden ? "danger" : "success"}>
                      {r.is_hidden ? "Oculta" : "Visible"}
                    </Badge>
                  </div>

                  <div className="flex justify-start lg:justify-end">
                    <Button
                      type="button"
                      size="sm"
                      variant={isLow && !r.is_hidden ? "primary" : "outline"}
                      onClick={() => setSelectedReviewId(r.id)}
                      className="min-h-9 w-full sm:w-auto"
                    >
                      Revisar
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      <AdminPaginationBar
        totalItems={filtered.length}
        currentPage={safePage}
        pageSize={pageSize}
        itemLabel="reseñas"
        scrollTargetRef={listTopRef}
        onPageChange={setPage}
        onPageSizeChange={(nextSize) => {
          setPageSize(nextSize);
          setPage(1);
        }}
      />

      <Drawer
        open={selectedReview !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedReviewId(null);
        }}
        direction={isDesktop ? "right" : "bottom"}
      >
        <DrawerContent
          className={cn(isDesktop ? "max-w-[500px]" : "max-h-[92dvh]")}
        >
          {selectedReview && (
            <ReviewDrawerBody
              key={selectedReview.id}
              review={selectedReview}
              onInspectBookings={onInspectBookings}
              onFeedback={onFeedback}
              onRefresh={onRefresh}
              onClose={() => setSelectedReviewId(null)}
            />
          )}
        </DrawerContent>
      </Drawer>
    </div>
  );
}
