import { CheckCircle2, Star } from "lucide-react";
import { EVALUATION_DIMENSIONS } from "@/lib/catalog";
import { Badge } from "@/components/ui/badge";

export function VerifiedRatingsSection() {
  return (
    <section className="bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <Badge variant="ice">Calidad transparente</Badge>
            <h2 className="text-3xl font-bold tracking-tight text-[#03045E] sm:text-4xl">
              Evaluaciones verificadas tras cada retiro
            </h2>
            <p className="text-base leading-relaxed text-[#4A5872]">
              Solo puede calificar un taller quien completó su reserva y confirmó el retiro con código QR. Cada evaluación mide cinco criterios del 1 al 5: puntualidad en la entrega, tiempo de respuesta, trabajo bien hecho, amabilidad y confianza en el mecánico.
            </p>
            <div className="inline-flex items-center gap-2 rounded-2xl border border-[#ADE8F4] bg-[#F7FBFE] px-4 py-3 text-xs font-medium text-[#023E8A]">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0077B6]" aria-hidden="true" />
              Sin reseñas anónimas ni calificaciones sin atención verificada.
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-3xl border border-[#ADE8F4] bg-[#F7FBFE] p-6 shadow-[0_12px_36px_rgba(3,4,94,0.06)] sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ADE8F4]/70 pb-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#0077B6]">
                    Pauta de calificación (1 a 5)
                  </p>
                  <p className="text-base font-bold text-[#03045E]">
                    Los 5 criterios que evalúa cada ciclista
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#03045E] px-3 py-1 text-xs font-semibold text-white">
                  <Star className="h-3.5 w-3.5 fill-[#48CAE4] text-[#48CAE4]" aria-hidden="true" />
                  Escala 1 a 5
                </span>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {EVALUATION_DIMENSIONS.map((dim, idx) => (
                  <div
                    key={dim.key}
                    className="rounded-2xl border border-[#ADE8F4]/80 bg-white p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#0077B6]">0{idx + 1}</span>
                      <div className="flex gap-1" aria-hidden="true">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <span
                            key={n}
                            className="inline-flex h-5 w-5 items-center justify-center rounded border border-[#ADE8F4] bg-[#F7FBFE] text-[10px] font-bold text-[#023E8A]"
                          >
                            {n}
                          </span>
                        ))}
                      </div>
                    </div>
                    <h3 className="mt-2 text-sm font-bold text-[#03045E]">{dim.label}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#4A5872]">
                      {dim.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
