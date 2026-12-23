"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

const DEFAULT_PAGE_SIZE_OPTIONS = [10, 25, 50] as const;

interface AdminPaginationBarProps {
  totalItems: number;
  currentPage: number;
  pageSize: number;
  pageSizeOptions?: readonly number[];
  itemLabel?: string;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  scrollTargetRef?: React.RefObject<HTMLElement | null>;
}

function buildPageNumbers(current: number, total: number): Array<number | "ellipsis"> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: Array<number | "ellipsis"> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) {
    pages.push("ellipsis");
  }
  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }
  if (end < total - 1) {
    pages.push("ellipsis");
  }
  pages.push(total);
  return pages;
}

/** Reusable compact pagination bar shared across all Superadmin catalog views. */
export function AdminPaginationBar({
  totalItems,
  currentPage,
  pageSize,
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
  itemLabel = "registros",
  onPageChange,
  onPageSizeChange,
  scrollTargetRef,
}: AdminPaginationBarProps) {
  if (totalItems <= 0) {
    return null;
  }

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const rangeStart = (safePage - 1) * pageSize + 1;
  const rangeEnd = Math.min(totalItems, safePage * pageSize);
  const pageItems = buildPageNumbers(safePage, totalPages);

  function goToPage(nextPage: number) {
    const clamped = Math.min(Math.max(1, nextPage), totalPages);
    if (clamped === safePage) return;
    onPageChange(clamped);
    if (scrollTargetRef?.current) {
      scrollTargetRef.current.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    } else if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-white px-4 py-3.5 shadow-[0_8px_24px_rgba(2,62,138,0.05)] sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-3 text-xs text-[#4A5872]">
        <span className="tabular-nums">
          Mostrando{" "}
          <strong className="font-bold text-[#023E8A]">
            {rangeStart}–{rangeEnd}
          </strong>{" "}
          de <strong className="font-bold text-[#023E8A]">{totalItems}</strong>{" "}
          {itemLabel}
        </span>

        <div
          role="group"
          aria-label="Elementos por página"
          className="inline-flex items-center gap-1 rounded-full bg-[#F7FBFE] p-0.5"
        >
          {pageSizeOptions.map((size) => {
            const active = size === pageSize;
            return (
              <button
                key={size}
                type="button"
                onClick={() => onPageSizeChange(size)}
                aria-pressed={active}
                className={cn(
                  "min-h-7 min-w-8 rounded-full px-2.5 text-[11px] font-bold tabular-nums transition-colors cursor-pointer",
                  active
                    ? "bg-[#023E8A] text-white"
                    : "text-[#4A5872] hover:text-[#023E8A]"
                )}
              >
                {size}
              </button>
            );
          })}
        </div>
      </div>

      {totalPages > 1 && (
        <nav
          aria-label={`Paginación de ${itemLabel}`}
          className="flex flex-wrap items-center gap-1"
        >
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => goToPage(safePage - 1)}
            aria-label="Página anterior"
            className="inline-flex min-h-9 items-center gap-1 rounded-xl px-2.5 text-xs font-semibold text-[#023E8A] transition-colors hover:bg-[#F7FBFE] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Anterior</span>
          </button>

          {pageItems.map((entry, idx) =>
            entry === "ellipsis" ? (
              <span
                key={`ellipsis-${idx}`}
                aria-hidden="true"
                className="px-1.5 text-xs font-bold text-[#4A5872]"
              >
                …
              </span>
            ) : (
              <button
                key={entry}
                type="button"
                onClick={() => goToPage(entry)}
                aria-current={entry === safePage ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-9 min-w-9 items-center justify-center rounded-xl px-2 text-xs font-bold tabular-nums transition-colors cursor-pointer",
                  entry === safePage
                    ? "bg-[#023E8A] text-white shadow-xs"
                    : "text-[#4A5872] hover:bg-[#F7FBFE] hover:text-[#023E8A]"
                )}
              >
                {entry}
              </button>
            )
          )}

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => goToPage(safePage + 1)}
            aria-label="Página siguiente"
            className="inline-flex min-h-9 items-center gap-1 rounded-xl px-2.5 text-xs font-semibold text-[#023E8A] transition-colors hover:bg-[#F7FBFE] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
          >
            <span className="hidden sm:inline">Siguiente</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </nav>
      )}
    </div>
  );
}
