"use client";

import * as React from "react";
import { History, Search, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { AdminPaginationBar } from "@/components/admin/AdminPaginationBar";
import type { AdminAuditLogItem } from "@/components/admin/types";

export function AdminAuditSection({ logs }: { logs: AdminAuditLogItem[] }) {
  const listTopRef = React.useRef<HTMLDivElement>(null);
  const [search, setSearch] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter(
      (log) =>
        log.action.toLowerCase().includes(q) ||
        log.summary.toLowerCase().includes(q) ||
        log.entity_type.toLowerCase().includes(q) ||
        log.entity_id.toLowerCase().includes(q) ||
        (log.admin_email ?? "").toLowerCase().includes(q)
    );
  }, [logs, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = React.useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage, pageSize]
  );

  if (logs.length === 0) {
    return (
      <div className="rounded-3xl bg-white p-10 text-center shadow-[0_10px_28px_rgba(2,62,138,0.06)] space-y-2">
        <History className="mx-auto h-8 w-8 text-[#0077B6]" aria-hidden="true" />
        <p className="text-base font-bold text-[#023E8A]">
          Sin registros de auditoría aún
        </p>
        <p className="text-sm text-[#4A5872]">
          Cada acción ejecutada desde este panel (aprobaciones, comisiones,
          suspensiones, cupones o moderación) quedará registrada aquí con fecha
          y responsable.
        </p>
      </div>
    );
  }

  return (
    <div ref={listTopRef} className="space-y-5 scroll-mt-6">
      <div className="rounded-3xl bg-white p-4 shadow-[0_10px_28px_rgba(2,62,138,0.06)]">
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
            placeholder="Buscar por acción, resumen, entidad o correo admin..."
            aria-label="Buscar en auditoría"
            className="h-10 w-full rounded-xl bg-[#F7FBFE] pl-10 pr-3 text-sm text-[#0B132B] placeholder:text-[#4A5872]/80 focus-visible:outline-2 focus-visible:outline-[#0077B6]"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl bg-white p-8 text-center text-sm text-[#4A5872] shadow-[0_10px_28px_rgba(2,62,138,0.06)]">
          No hay registros de auditoría que coincidan con esa búsqueda.
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl bg-white shadow-[0_10px_28px_rgba(2,62,138,0.06)]">
          <div className="divide-y divide-[#E6EFF6]">
            {paginated.map((log) => (
              <div
                key={log.id}
                className="flex flex-col justify-between gap-2 px-5 py-4 transition-colors hover:bg-[#F7FBFE]/70 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-3">
                  <ShieldCheck
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#0077B6]"
                    aria-hidden="true"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="ice">{log.action}</Badge>
                      <span className="font-mono text-xs font-semibold text-[#4A5872]">
                        {log.entity_type}:{log.entity_id}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-[#023E8A]">
                      {log.summary}
                    </p>
                  </div>
                </div>

                <div className="shrink-0 text-left sm:text-right">
                  <p className="text-xs font-semibold text-[#0B132B]">
                    {log.admin_email ?? "Superadmin"}
                  </p>
                  <p className="text-xs text-[#4A5872] tabular-nums">
                    {new Date(log.created_at).toLocaleString("es-CL")}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <AdminPaginationBar
        totalItems={filtered.length}
        currentPage={safePage}
        pageSize={pageSize}
        itemLabel="registros"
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
