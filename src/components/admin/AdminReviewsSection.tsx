"use client";

import * as React from "react";
import { Eye, EyeOff, Search, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { adminModerateReviewAction } from "@/app/admin/actions";
import { AdminPaginationBar } from "@/components/admin/AdminPaginationBar";
import type {
  AdminActionFeedback,
  AdminReviewItem,
} from "@/components/admin/types";

interface AdminReviewsSectionProps {
  reviews: AdminReviewItem[];
  onFeedback: (feedback: AdminActionFeedback) => void;
  onRefresh: () => void;
}

export function AdminReviewsSection({
  reviews,
  onFeedback,
  onRefresh,
}: AdminReviewsSectionProps) {
  const listTopRef = React.useRef<HTMLDivElement>(null);
  const [search, setSearch] = React.useState("");
  const [visibilityFilter, setVisibilityFilter] = React.useState("all");
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);
  const [reasons, setReasons] = React.useState<Record<number, string>>({});
  const [isPending, startTransition] = React.useTransition();

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return reviews.filter((r) => {
      if (visibilityFilter === "visible" && r.is_hidden) return false;
      if (visibilityFilter === "hidden" && !r.is_hidden) return false;
      if (!q) return true;
      return (
        r.workshop_name.toLowerCase().includes(q) ||
        r.reviewer_name.toLowerCase().includes(q) ||
        (r.comment ?? "").toLowerCase().includes(q)
      );
    });
  }, [reviews, visibilityFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = React.useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage, pageSize]
  );

  function handleModerate(reviewId: number, hide: boolean) {
    onFeedback({});
    startTransition(async () => {
      const res = await adminModerateReviewAction({
        reviewId,
        hide,
        reason: reasons[reviewId],
      });
      onFeedback(res);
      if (res.success) onRefresh();
    });
  }

  return (
    <div ref={listTopRef} className="space-y-5 scroll-mt-6">
      <div className="grid grid-cols-1 gap-3 rounded-3xl bg-white p-4 shadow-[0_10px_28px_rgba(2,62,138,0.06)] sm:grid-cols-12">
        <div className="relative sm:col-span-8">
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

        <select
          value={visibilityFilter}
          onChange={(e) => {
            setVisibilityFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filtrar por visibilidad"
          className="h-10 rounded-xl bg-[#F7FBFE] px-3 text-sm text-[#0B132B] focus-visible:outline-2 focus-visible:outline-[#0077B6] sm:col-span-4"
        >
          <option value="all">Todas ({reviews.length})</option>
          <option value="visible">Solo visibles</option>
          <option value="hidden">Solo ocultas</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl bg-white p-8 text-center text-sm text-[#4A5872] shadow-[0_10px_28px_rgba(2,62,138,0.06)]">
          No hay reseñas que coincidan con este filtro.
        </div>
      ) : (
        <div className="space-y-4">
          {paginated.map((r) => (
            <article
              key={r.id}
              className="rounded-3xl bg-white p-5 shadow-[0_10px_28px_rgba(2,62,138,0.06)] space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-[#023E8A]">
                      {r.workshop_name}
                    </h3>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#CAF0F8] px-2.5 py-0.5 text-xs font-bold text-[#023E8A] tabular-nums">
                      <Star
                        className="h-3 w-3 fill-[#0077B6] text-[#0077B6]"
                        aria-hidden="true"
                      />
                      {r.overall_rating.toFixed(1)}
                    </span>
                    <Badge variant={r.is_hidden ? "danger" : "success"}>
                      {r.is_hidden ? "Oculta" : "Visible"}
                    </Badge>
                  </div>
                  <p className="text-xs text-[#4A5872]">
                    Evaluado por <strong>{r.reviewer_name}</strong> ·{" "}
                    {new Date(r.created_at).toLocaleString("es-CL")}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 text-[11px] font-semibold text-[#023E8A] tabular-nums">
                  <span className="rounded-lg bg-[#F7FBFE] px-2 py-1 border border-[#E6EFF6]">
                    Puntualidad {r.punctuality}/5
                  </span>
                  <span className="rounded-lg bg-[#F7FBFE] px-2 py-1 border border-[#E6EFF6]">
                    Respuesta {r.response_time}/5
                  </span>
                  <span className="rounded-lg bg-[#F7FBFE] px-2 py-1 border border-[#E6EFF6]">
                    Trabajo {r.work_quality}/5
                  </span>
                  <span className="rounded-lg bg-[#F7FBFE] px-2 py-1 border border-[#E6EFF6]">
                    Amabilidad {r.kindness}/5
                  </span>
                  <span className="rounded-lg bg-[#F7FBFE] px-2 py-1 border border-[#E6EFF6]">
                    Confianza {r.trust}/5
                  </span>
                </div>
              </div>

              {r.comment && (
                <p className="rounded-2xl bg-[#F7FBFE] px-4 py-3 text-sm italic text-[#0B132B]">
                  &ldquo;{r.comment}&rdquo;
                </p>
              )}

              {r.is_hidden && r.hidden_reason && (
                <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-900">
                  Motivo de moderación: {r.hidden_reason}
                </p>
              )}

              <div className="flex flex-col gap-2 border-t border-[#E6EFF6] pt-3 sm:flex-row sm:items-center">
                {!r.is_hidden && (
                  <input
                    type="text"
                    value={reasons[r.id] ?? ""}
                    onChange={(e) =>
                      setReasons((prev) => ({
                        ...prev,
                        [r.id]: e.target.value,
                      }))
                    }
                    placeholder="Motivo si decides ocultar esta reseña..."
                    aria-label={`Motivo de moderación para reseña ${r.id}`}
                    className="h-9 flex-1 rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-xs"
                  />
                )}
                {r.is_hidden ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isPending}
                    onClick={() => handleModerate(r.id, false)}
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    Restaurar reseña y recalcular promedio
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={isPending}
                    onClick={() => handleModerate(r.id, true)}
                    className="text-rose-700 hover:bg-rose-50"
                  >
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                    Ocultar reseña y recalcular promedio
                  </Button>
                )}
              </div>
            </article>
          ))}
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
    </div>
  );
}
