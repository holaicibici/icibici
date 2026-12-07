import Image from "next/image";
import { Bike, CheckCircle2, QrCode, Receipt, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function BenefitsBentoSection() {
  return (
    <section className="bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl space-y-3">
          <Badge variant="ice">Para todo tipo de ciclista</Badge>
          <h2 className="text-3xl font-bold tracking-tight text-[#03045E] sm:text-4xl">
            Precios claros antes de reservar y seguimiento de cada mantención
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Card 1 (wide): Compatible workshops + family photo */}
          <article className="grid grid-cols-1 overflow-hidden rounded-3xl border border-[#ADE8F4] bg-[#F7FBFE] shadow-[0_10px_30px_rgba(3,4,94,0.05)] md:grid-cols-12 lg:col-span-7">
            <div className="flex flex-col justify-between gap-4 p-6 sm:p-8 md:col-span-7">
              <div className="space-y-3">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#CAF0F8] text-[#03045E]">
                  <Bike className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="text-xl font-bold text-[#03045E]">
                  Talleres compatibles con tu bicicleta
                </h3>
                <p className="text-sm leading-relaxed text-[#4A5872]">
                  Si utilizas bicicleta urbana, de ruta, gravel, MTB, eléctrica o de triatlón, ves únicamente talleres que reciben ese tipo de bicicleta y atienden sus frenos y cambios. Si no sabes qué frenos o transmisión tiene, seleccionas &ldquo;No sé&rdquo; y el mecánico completa la ficha al recibirla.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-2">
                {["Urbana", "Ruta", "MTB", "Gravel", "Eléctrica", "Triatlón"].map((t) => (
                  <span
                    key={t}
                    className="rounded-full border border-[#ADE8F4] bg-white px-2.5 py-1 text-xs font-medium text-[#023E8A]"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
            <div className="relative min-h-[220px] md:col-span-5">
              <Image
                src="/images/family-cycling.jpg"
                alt="Familia feliz paseando en bicicleta por un parque soleado"
                fill
                sizes="(max-width: 768px) 100vw, 25vw"
                className="object-cover"
              />
            </div>
          </article>

          {/* Card 2 (compact): Fixed rates with IVA */}
          <article className="flex flex-col justify-between gap-5 rounded-3xl border border-[#ADE8F4] bg-[#CAF0F8]/35 p-6 sm:p-8 lg:col-span-5">
            <div className="space-y-3">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#03045E] text-white">
                <Receipt className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="text-xl font-bold text-[#03045E]">
                Tarifas fijas con IVA incluido
              </h3>
              <p className="text-sm leading-relaxed text-[#4A5872]">
                El valor que ves al comparar corresponde al precio final del servicio reservado. Si al revisar la bicicleta el taller detecta un repuesto o trabajo adicional, debe solicitar tu aprobación previa y ese adicional se paga directamente al retirar.
              </p>
            </div>
            <div className="rounded-2xl border border-[#90E0EF] bg-white p-4 text-xs text-[#023E8A]">
              <div className="flex items-center justify-between font-semibold">
                <span>Sin sorpresas al retirar</span>
                <CheckCircle2 className="h-4 w-4 text-[#0077B6]" aria-hidden="true" />
              </div>
              <p className="mt-1 text-[#4A5872]">
                Cualquier trabajo extra requiere tu autorización previa.
              </p>
            </div>
          </article>

          {/* Card 3 (compact): QR validated delivery */}
          <article className="flex flex-col justify-between gap-5 rounded-3xl border border-[#ADE8F4] bg-white p-6 shadow-[0_10px_30px_rgba(3,4,94,0.05)] sm:p-8 lg:col-span-5">
            <div className="space-y-3">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#0077B6] text-white">
                <QrCode className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="text-xl font-bold text-[#03045E]">
                Entrega validada con código QR
              </h3>
              <p className="text-sm leading-relaxed text-[#4A5872]">
                La entrega de tu bicicleta queda respaldada por un código QR único enviado a tu correo o WhatsApp, lo que registra el retiro, activa el informe de piezas en tu perfil y habilita tu calificación.
              </p>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-[#E6EFF6] bg-[#F7FBFE] p-3.5">
              <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl">
                <Image
                  src="/images/young-cyclists.jpg"
                  alt="Jóvenes ciclistas felices en ruta"
                  fill
                  sizes="48px"
                  className="object-cover"
                />
              </div>
              <p className="text-xs leading-snug text-[#4A5872]">
                Control de retiro seguro mediante código único por reserva.
              </p>
            </div>
          </article>

          {/* Card 4 (wide): Component status after each visit */}
          <article className="flex flex-col justify-between gap-6 rounded-3xl border border-[#ADE8F4] bg-[#03045E] p-6 text-white sm:p-8 lg:col-span-7">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-12 md:items-center">
              <div className="space-y-3 md:col-span-7">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#00B4D8] text-[#03045E]">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="text-xl font-bold text-white">
                  Estado de tus componentes después de cada visita
                </h3>
                <p className="text-sm leading-relaxed text-[#CAF0F8]">
                  Al finalizar el servicio, el mecánico registra el estado de las piezas clave de tu bicicleta (pastillas de freno, cadena, cassette, neumáticos y otros según el tipo) en tres niveles: Bien, Revisar pronto o Cambiar ahora. El informe queda guardado en tu perfil junto a tu historial de talleres.
                </p>
              </div>

              {/* Clean illustrative 3-state card (no invented stats) */}
              <div className="rounded-2xl border border-white/15 bg-[#023E8A] p-4 md:col-span-5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#90E0EF]">
                  Pauta de ejemplo tras visita
                </p>
                <div className="mt-3 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between rounded-xl bg-white/10 px-3 py-2">
                    <span className="font-medium text-white">Cadena</span>
                    <span className="rounded-full bg-emerald-400/20 px-2.5 py-0.5 font-semibold text-emerald-200">
                      Bien
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-white/10 px-3 py-2">
                    <span className="font-medium text-white">Pastillas delanteras</span>
                    <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 font-semibold text-amber-200">
                      Revisar pronto
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-white/10 px-3 py-2">
                    <span className="font-medium text-white">Neumático trasero</span>
                    <span className="rounded-full bg-rose-400/20 px-2.5 py-0.5 font-semibold text-rose-200">
                      Cambiar ahora
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
