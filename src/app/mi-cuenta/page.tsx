import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Bike,
  CalendarCheck,
  CheckCircle2,
  History,
  Settings,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { QuickSearchWithSession } from "@/components/cuenta/QuickSearchWithSession";
import { BIKE_TYPES } from "@/lib/catalog";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

async function MiCuentaContent() {
  await io();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/ingresar?next=/mi-cuenta");
  }

  const [{ data: profile }, { data: bikes }, { data: componentStatuses }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("full_name, preferred_commune_slug")
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("bikes")
        .select("id, brand, model, nickname, bike_type_slug")
        .eq("user_id", user.id)
        .is("archived_at", null)
        .order("created_at", { ascending: false }),
      supabase
        .from("bike_component_statuses")
        .select("id, bike_id, component_label, status, workshop_name")
        .eq("user_id", user.id)
        .in("status", ["cambiar_ahora", "revisar_pronto"]),
    ]);

  const activeBikes = bikes ?? [];
  const alerts = componentStatuses ?? [];
  const metaName =
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : "";
  const displayName = (profile?.full_name || metaName || user.email || "ciclista").split(" ")[0];
  const defaultCommune = profile?.preferred_commune_slug ?? "providencia";

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-1.5">
          <h1 className="text-3xl font-extrabold tracking-tight text-[#023E8A] sm:text-4xl">
            Hola, {displayName}
          </h1>
          <p className="text-sm text-[#4A5872] sm:text-base">
            Agenda una mantención, revisa tus bicicletas guardadas o consulta tus reservas.
          </p>
        </div>

        <Link
          href="/mi-perfil"
          className={cn(buttonVariants({ variant: "outline", size: "md" }))}
        >
          <Settings className="h-4 w-4" aria-hidden="true" />
          Ir a Mi perfil
        </Link>
      </div>

      {/* Q10: Pre-filled quick search with session */}
      <QuickSearchWithSession bikes={activeBikes} defaultCommune={defaultCommune} />

      {/* Component wear alerts */}
      {alerts.length > 0 ? (
        <section className="rounded-3xl border border-amber-200 bg-amber-50/70 p-6 space-y-3">
          <div className="flex items-center gap-2 text-amber-900">
            <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden="true" />
            <h2 className="text-base font-bold">
              Componentes por revisar ({alerts.length})
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {alerts.map((alert) => {
              const bike = activeBikes.find((b) => b.id === alert.bike_id);
              const bikeName = bike
                ? bike.nickname || `${bike.brand}${bike.model ? ` ${bike.model}` : ""}`
                : "Tu bicicleta";
              return (
                <div
                  key={alert.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-white p-4"
                >
                  <div>
                    <p className="text-sm font-bold text-[#023E8A]">
                      {alert.component_label}
                    </p>
                    <p className="text-xs text-[#4A5872]">
                      {bikeName}
                      {alert.workshop_name ? ` · ${alert.workshop_name}` : ""}
                    </p>
                  </div>
                  <Badge variant={alert.status === "cambiar_ahora" ? "danger" : "warning"}>
                    {alert.status === "cambiar_ahora" ? "Cambiar ahora" : "Revisar pronto"}
                  </Badge>
                </div>
              );
            })}
          </div>
        </section>
      ) : (
        <section className="flex items-center gap-3 rounded-2xl border border-[#ADE8F4] bg-white p-4 text-sm text-[#4A5872]">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-[#0077B6]" aria-hidden="true" />
          <span>
            No tienes alertas de componentes pendientes. Tras cada visita al taller, aquí verás el diagnóstico actualizado de tus bicicletas.
          </span>
        </section>
      )}

      {/* Summary cards */}
      <section aria-labelledby="accesos-rapidos-heading">
        <h2 id="accesos-rapidos-heading" className="sr-only">
          Accesos rápidos
        </h2>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <Link
          href="/mi-perfil?tab=bicicletas"
          className="group rounded-3xl border border-[#ADE8F4] bg-white p-7 shadow-[0_6px_24px_rgba(2,62,138,0.04)] transition-all hover:border-[#0077B6]"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#CAF0F8] text-[#023E8A]">
              <Bike className="h-5 w-5" aria-hidden="true" />
            </span>
            <ArrowRight
              className="h-4 w-4 text-[#0077B6] transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </div>
          <h3 className="mt-4 text-lg font-bold text-[#023E8A]">
            Mis bicicletas ({activeBikes.length})
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[#4A5872]">
            {activeBikes.length > 0
              ? activeBikes
                  .slice(0, 2)
                  .map(
                    (b) =>
                      `${b.brand} (${BIKE_TYPES.find((t) => t.slug === b.bike_type_slug)?.label ?? b.bike_type_slug})`
                  )
                  .join(" · ")
              : "Agrega tu primera bicicleta con su tipo, frenos y transmisión."}
          </p>
        </Link>

        <Link
          href="/mi-perfil?tab=reservas"
          className="group rounded-3xl border border-[#ADE8F4] bg-white p-7 shadow-[0_6px_24px_rgba(2,62,138,0.04)] transition-all hover:border-[#0077B6]"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#CAF0F8] text-[#023E8A]">
              <CalendarCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <ArrowRight
              className="h-4 w-4 text-[#0077B6] transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </div>
          <h3 className="mt-4 text-lg font-bold text-[#023E8A]">Mis reservas</h3>
          <p className="mt-1 text-xs leading-relaxed text-[#4A5872]">
            Revisa tus horas confirmadas, reagenda hasta 24 h antes o muestra tu código QR al retirar.
          </p>
        </Link>

        <Link
          href="/mi-perfil?tab=historial"
          className="group rounded-3xl border border-[#ADE8F4] bg-white p-7 shadow-[0_6px_24px_rgba(2,62,138,0.04)] transition-all hover:border-[#0077B6]"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#CAF0F8] text-[#023E8A]">
              <History className="h-5 w-5" aria-hidden="true" />
            </span>
            <ArrowRight
              className="h-4 w-4 text-[#0077B6] transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </div>
          <h3 className="mt-4 text-lg font-bold text-[#023E8A]">Historial de visitas</h3>
          <p className="mt-1 text-xs leading-relaxed text-[#4A5872]">
            Consulta atenciones anteriores, notas del mecánico y evaluaciones enviadas.
          </p>
        </Link>
        </div>
      </section>
    </div>
  );
}

export default function MiCuentaPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F7FBFE]">
      <Navbar />
      <main className="flex-1 py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Suspense
            fallback={
              <div className="rounded-3xl border border-[#ADE8F4] bg-white p-8 text-sm text-[#4A5872]">
                Cargando tu cuenta...
              </div>
            }
          >
            <MiCuentaContent />
          </Suspense>
        </div>
      </main>
      <Footer />
    </div>
  );
}
