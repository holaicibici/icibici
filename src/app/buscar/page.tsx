import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, Calendar, CheckCircle2, Clock, MapPin, ShieldAlert, Star } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { SearchFilterBar } from "@/components/buscar/SearchFilterBar";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  BIKE_TYPES,
  COMMUNES,
  SAMPLE_WORKSHOPS,
  SERVICES,
  formatClp,
} from "@/lib/catalog";
import { cn } from "@/lib/utils";

interface BuscarPageProps {
  searchParams: Promise<{
    servicio?: string;
    comuna?: string;
    tipo?: string;
  }>;
}

async function BuscarResults({ searchParams }: BuscarPageProps) {
  const params = await searchParams;
  const servicioSlug = params.servicio || "mantencion-general";
  const comunaSlug = params.comuna || "";
  const tipoSlug = params.tipo || "";

  const selectedService =
    SERVICES.find((s) => s.slug === servicioSlug) ?? SERVICES[0];
  const selectedCommune = COMMUNES.find((c) => c.slug === comunaSlug);
  const selectedBikeType = BIKE_TYPES.find((b) => b.slug === tipoSlug);

  const matchingWorkshops = SAMPLE_WORKSHOPS.filter((workshop) => {
    const offersService = Boolean(workshop.services[selectedService.slug]);
    const matchesCommune = !comunaSlug || workshop.communeSlug === comunaSlug;
    const matchesBikeType = !tipoSlug || workshop.bikeTypes.includes(tipoSlug);
    return offersService && matchesCommune && matchesBikeType;
  });

  return (
    <>
      <div className="space-y-2">
        <h1 className="text-2xl font-extrabold tracking-tight text-[#023E8A] sm:text-3xl">
          {selectedService.label}
          {selectedCommune ? ` en ${selectedCommune.label}` : " en Santiago"}
          {selectedBikeType ? ` · ${selectedBikeType.label}` : ""}
        </h1>
        <p className="text-sm text-[#4A5872]">
          Precios fijos con IVA incluido y próxima hora disponible visibles desde el primer listado. El agendamiento en línea se activará en la Fase 3.
        </p>
      </div>

      <SearchFilterBar
        key={`${selectedService.slug}-${comunaSlug}-${tipoSlug}`}
        initialService={selectedService.slug}
        initialCommune={comunaSlug}
        initialBikeType={tipoSlug}
      />

      {matchingWorkshops.length === 0 ? (
        <div className="rounded-2xl border border-[#ADE8F4] bg-white p-8 text-center space-y-4">
          <p className="text-lg font-bold text-[#023E8A]">
            No hay talleres de ejemplo para esa combinación exacta.
          </p>
          <p className="text-sm text-[#4A5872]">
            Prueba seleccionando &ldquo;Todas las comunas&rdquo; o cambiando el servicio o tipo de bicicleta para explorar el catálogo de vista previa.
          </p>
          <Link
            href={`/buscar?servicio=${selectedService.slug}`}
            className={cn(buttonVariants({ variant: "primary", size: "md" }))}
          >
            Ver talleres en todas las comunas
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {matchingWorkshops.map((workshop) => {
            const serviceDetail = workshop.services[selectedService.slug];
            return (
              <article
                key={workshop.id}
                className="flex flex-col justify-between gap-6 rounded-2xl border border-[#ADE8F4] bg-white p-6 shadow-[0_8px_24px_rgba(3,4,94,0.05)] md:flex-row md:items-center"
              >
                <div className="space-y-2.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-xl font-bold text-[#023E8A]">
                      {workshop.name}
                    </h2>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#CAF0F8] px-2.5 py-0.5 text-xs font-bold text-[#023E8A]">
                      <Star className="h-3.5 w-3.5 fill-[#0077B6] text-[#0077B6]" aria-hidden="true" />
                      {workshop.rating.toFixed(1)} ({workshop.reviewCount} opiniones)
                    </span>
                  </div>

                  <p className="flex items-center gap-1.5 text-sm text-[#4A5872]">
                    <MapPin className="h-4 w-4 text-[#0077B6]" aria-hidden="true" />
                    {workshop.address} · a {workshop.distanceKm} km
                  </p>

                  <p className="text-sm text-[#0B132B]">{serviceDetail.includes}</p>

                  <div className="flex flex-wrap gap-2 pt-1 text-xs">
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#ADE8F4] bg-[#F7FBFE] px-3 py-1 font-medium text-[#023E8A]">
                      <Clock className="h-3.5 w-3.5 text-[#0077B6]" aria-hidden="true" />
                      Entrega estimada: {serviceDetail.estimatedDelivery}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#ADE8F4] bg-[#F7FBFE] px-3 py-1 font-medium text-[#023E8A]">
                      <Calendar className="h-3.5 w-3.5 text-[#0077B6]" aria-hidden="true" />
                      Próxima hora: {workshop.nextSlotLabel}
                    </span>
                    {workshop.authorizedBrands.length > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#ADE8F4] bg-white px-3 py-1 font-medium text-[#023E8A]">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#0077B6]" aria-hidden="true" />
                        Autorizado: {workshop.authorizedBrands.join(", ")}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-row items-center justify-between gap-4 border-t border-[#E6EFF6] pt-4 md:flex-col md:items-end md:border-l md:border-t-0 md:pl-6 md:pt-0">
                  <div className="md:text-right">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#4A5872]">
                      Precio fijo IVA incl.
                    </p>
                    <p className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[#023E8A]">
                      {formatClp(serviceDetail.priceClp)}
                    </p>
                  </div>

                  <Link
                    href="/registro"
                    className={cn(buttonVariants({ variant: "primary", size: "md" }))}
                  >
                    Ver agenda (Fase 3)
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}

export default function BuscarPage({ searchParams }: BuscarPageProps) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F7FBFE]">
      <Navbar />

      <main className="flex-1 py-8 sm:py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#0077B6] hover:text-[#023E8A]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Volver al inicio
            </Link>
            <Badge variant="ice">
              <ShieldAlert className="h-3.5 w-3.5 text-[#0077B6]" aria-hidden="true" />
              Vista previa · Datos de ejemplo (Fase 1)
            </Badge>
          </div>

          <Suspense
            fallback={
              <div className="rounded-2xl border border-[#ADE8F4] bg-white p-8 text-sm text-[#4A5872]">
                Cargando talleres disponibles...
              </div>
            }
          >
            <BuscarResults searchParams={searchParams} />
          </Suspense>
        </div>
      </main>

      <Footer />
    </div>
  );
}
