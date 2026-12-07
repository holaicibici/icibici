import Link from "next/link";
import { ArrowRight, CircleDot, Cog, Disc3, Gauge, Wrench } from "lucide-react";
import { SERVICE_GROUPS } from "@/lib/catalog";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const CATEGORY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  mantencion: Wrench,
  frenos: Disc3,
  transmision: Cog,
  "ruedas-y-neumaticos": CircleDot,
  suspension: Gauge,
};

export function ServicesCatalogSection() {
  return (
    <section id="servicios" className="bg-[#F7FBFE] py-16 sm:py-24 border-y border-[#E6EFF6]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl space-y-3">
            <Badge variant="ice">Catálogo estandarizado</Badge>
            <h2 className="text-3xl font-bold tracking-tight text-[#03045E] sm:text-4xl">
              Servicios con tarifas comparables en todos los talleres
            </h2>
            <p className="text-base text-[#4A5872]">
              Todos los talleres publican sus valores con IVA incluido sobre el mismo catálogo de servicios.
            </p>
          </div>

          <Link
            href="/buscar"
            className={cn(buttonVariants({ variant: "primary", size: "lg" }), "shrink-0")}
          >
            Buscar un servicio en mi comuna
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {SERVICE_GROUPS.map((group) => {
            const Icon = CATEGORY_ICONS[group.slug] ?? Wrench;
            return (
              <div
                key={group.slug}
                className="flex flex-col justify-between rounded-2xl border border-[#ADE8F4] bg-white p-6 shadow-[0_6px_24px_rgba(3,4,94,0.04)]"
              >
                <div>
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#CAF0F8] text-[#03045E]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="text-lg font-bold text-[#03045E]">{group.category}</h3>
                  </div>

                  <ul className="mt-5 space-y-2.5">
                    {group.services.map((service) => (
                      <li key={service.slug}>
                        <Link
                          href={`/buscar?servicio=${service.slug}`}
                          className="group flex items-center justify-between gap-3 rounded-xl border border-transparent bg-[#F7FBFE] px-3.5 py-2.5 transition-all hover:border-[#90E0EF] hover:bg-[#CAF0F8]/35"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#0B132B] group-hover:text-[#03045E]">
                              {service.label}
                            </p>
                            <p className="text-xs text-[#4A5872]">
                              Entrega habitual: {service.estimatedDeliveryDefault}
                            </p>
                          </div>
                          <ArrowRight
                            className="h-4 w-4 shrink-0 text-[#0077B6] transition-transform group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
