import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function FinalCtaSection() {
  return (
    <section className="bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-[#023E8A] px-8 py-14 text-white sm:px-14 sm:py-20">
          <Image
            src="/images/hero-cyclist.jpg"
            alt="Ciclistas disfrutando en bicicleta al aire libre"
            fill
            sizes="100vw"
            className="object-cover object-center opacity-35"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#023E8A]/95 via-[#023E8A]/80 to-[#023E8A]/45"
          />

          <div className="relative z-10 flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-xl space-y-3">
              <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Agenda tu próxima mantención en línea
              </h2>
              <p className="text-base leading-relaxed text-[#CAF0F8]">
                Talleres compatibles en tu comuna, tarifas con IVA incluido y retiro con código QR.
              </p>
            </div>

            <div className="flex shrink-0 flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/buscar"
                className={cn(buttonVariants({ variant: "white", size: "lg" }), "px-7")}
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                Buscar talleres
              </Link>
              <Link
                href="/registro"
                className={cn(buttonVariants({ variant: "accent", size: "lg" }), "px-6")}
              >
                Crear cuenta
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
