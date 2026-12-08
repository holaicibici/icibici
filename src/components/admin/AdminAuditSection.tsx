"use client";

import { History, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { AdminAuditLogItem } from "@/components/admin/types";

export function AdminAuditSection({ logs }: { logs: AdminAuditLogItem[] }) {
  if (logs.length === 0) {
    return (
      <div className="rounded-3xl border border-[#ADE8F4] bg-white p-10 text-center space-y-2">
        <History className="mx-auto h-8 w-8 text-[#0077B6]" aria-hidden="true" />
        <p className="text-base font-bold text-[#023E8A]">
          Sin registros de auditoría aún
        </p>
        <p className="text-sm text-[#4A5872]">
          Cada acción ejecutada desde este panel (aprobaciones, comisiones, suspensiones, cupones o moderación) quedará registrada aquí con fecha y responsable.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-3xl border border-[#ADE8F4] bg-white shadow-[0_8px_24px_rgba(2,62,138,0.05)]">
      <div className="divide-y divide-[#E6EFF6]">
        {logs.map((log) => (
          <div
            key={log.id}
            className="flex flex-col justify-between gap-2 px-5 py-4 sm:flex-row sm:items-center"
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

            <div className="text-left sm:text-right shrink-0">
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
  );
}
