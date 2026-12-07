import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function FinalCtaSection() {
  return (
    <section className="bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#03045E] via-[#023E8A] to-[#0077B6] px-6 py-12 text-white shadow-[0_24px_60px_rgba(3,4,94,0.22)] sm:px-12 sm:py-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full bg-[#00B4D8]/25 blur-3xl"
          />

          <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl space-y-3">
              <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Encuentra un taller en tu comuna y agenda tu hora en línea
              </h2>
              <p className="text-base leading-relaxed text-[#CAF0F8]">
                Revisa talleres compatibles con tu bicicleta, compara tarifas fijas con IVA incluido y reserva con entrega validada mediante código QR.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center shrink-0">
              <Link
                href="/buscar"
                className={cn(buttonVariants({ variant: "white", size: "lg" }), "px-7")}
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                Ver talleres y precios
              </Link>
              <Link
                href="/registro"
                className={cn(
                  buttonVariants({ variant: "accent", size: "lg" }),
                  "px-6"
                )}
              >
                Crear cuenta de ciclista
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
