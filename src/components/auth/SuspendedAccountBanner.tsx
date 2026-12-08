import { AlertTriangle, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SuspendedAccountBanner({ reason }: { reason?: string | null }) {
  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-[0_12px_36px_rgba(2,62,138,0.06)] space-y-4">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </div>
      <h1 className="text-2xl font-extrabold text-[#023E8A]">
        Cuenta temporalmente suspendida
      </h1>
      <p className="text-sm text-[#4A5872]">
        Tu acceso a operaciones en icibici fue restringido por el equipo administrador.
      </p>
      {reason && (
        <div className="rounded-2xl border border-rose-100 bg-rose-50/70 px-4 py-3 text-sm font-medium text-rose-900">
          Motivo: {reason}
        </div>
      )}
      <form action="/auth/signout" method="post" className="pt-2">
        <Button type="submit" variant="outline" size="md">
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Cerrar sesión
        </Button>
      </form>
    </div>
  );
}
