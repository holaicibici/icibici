import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Badge } from "@/components/ui/badge";

export default function TerminosPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F7FBFE]">
      <Navbar />

      <main className="flex-1 py-12 sm:py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 space-y-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#0077B6] hover:text-[#023E8A]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Volver al inicio
          </Link>

          <div className="rounded-3xl border border-[#ADE8F4] bg-white p-7 shadow-[0_12px_36px_rgba(3,4,94,0.05)] sm:p-10 space-y-6">
            <div className="space-y-2 border-b border-[#E6EFF6] pb-6">
              <Badge variant="ice">Respaldo y condiciones</Badge>
              <h1 className="text-3xl font-extrabold text-[#023E8A]">
                Términos y condiciones de reserva
              </h1>
              <p className="text-sm text-[#4A5872]">
                Resumen operativo vigente según las definiciones de producto de icibici.
              </p>
            </div>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-[#023E8A]">
                1. Tarifas fijas y trabajos adicionales
              </h2>
              <p className="text-sm leading-relaxed text-[#4A5872]">
                Los precios publicados por cada taller corresponden a valores fijos en pesos chilenos (CLP) con IVA incluido para el servicio seleccionado. Si al inspeccionar la bicicleta el taller detecta un repuesto o reparación adicional necesaria, deberá solicitar la aprobación previa del ciclista antes de ejecutarla, y ese adicional se pagará directamente al momento del retiro.
              </p>
            </section>

            <section id="politica-cancelacion" className="space-y-2 scroll-mt-24">
              <h2 className="text-lg font-bold text-[#023E8A]">
                2. Política de reagendamiento y cancelación
              </h2>
              <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-[#4A5872]">
                <li>
                  Cada reserva permite <strong>un reagendamiento sin costo</strong> hasta 24 horas antes de la hora agendada.
                </li>
                <li>
                  Las cancelaciones realizadas con al menos <strong>24 horas de anticipación</strong> reciben devolución del 100% del monto pagado.
                </li>
                <li>
                  Si un taller cancela una hora confirmada por causas operativas, corresponde devolución del 100%.
                </li>
                <li>
                  El porcentaje exacto de retención para cancelaciones tardías (menos de 24 horas) o inasistencia (*no-show*) está en definición legal previa al lanzamiento comercial.
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-[#023E8A]">
                3. Entrega validada con código QR y uso de datos
              </h2>
              <p className="text-sm leading-relaxed text-[#4A5872]">
                Al finalizar el servicio, el taller genera un código QR único de retiro enviado al correo o WhatsApp indicado por el ciclista. Presentar este código confirma la entrega de la bicicleta, actualiza la ficha técnica de desgaste de componentes y habilita la evaluación verificada del taller en cinco dimensiones.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-[#023E8A]">
                4. Requisitos de edad y uso de cuenta
              </h2>
              <p className="text-sm leading-relaxed text-[#4A5872]">
                Para crear una cuenta o agendar un servicio en icibici debes ser mayor de 18 años. Los servicios para bicicletas pertenecientes a menores de edad deben ser agendados y retirados por un padre, madre o adulto responsable.
              </p>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
