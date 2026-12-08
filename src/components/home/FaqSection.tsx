import { Accordion, type AccordionItemData } from "@/components/ui/accordion";
import { MaskedLines } from "@/components/motion/MaskedReveal";

const FAQ_ITEMS: AccordionItemData[] = [
  {
    id: "cuenta-obligatoria",
    question: "¿Es obligatorio crear una cuenta para reservar?",
    answer:
      "No. Puedes reservar como invitado y gestionar tu hora desde el enlace enviado a tu correo. Con cuenta guardas tus bicicletas y su historial de mantenciones.",
  },
  {
    id: "no-se-frenos",
    question: "¿Qué hago si no sé qué frenos o transmisión tiene mi bicicleta?",
    answer:
      'Elige "No sé" al buscar. El mecánico completará ese dato en tu ficha al recibir la bicicleta.',
  },
  {
    id: "reagendar-cancelar",
    question: "¿Puedo reagendar o cancelar mi reserva?",
    answer:
      "Puedes reagendar una vez sin costo o cancelar con devolución del 100% hasta 24 horas antes de tu hora.",
  },
  {
    id: "recepcion-vs-entrega",
    question: "¿La hora reservada es para entrega o retiro?",
    answer:
      "Corresponde al bloque para dejar tu bicicleta en el taller. Antes de pagar verás el plazo estimado de entrega.",
  },
  {
    id: "trabajo-adicional",
    question: "¿Qué pasa si el taller detecta otro problema?",
    answer:
      "El taller debe contactarte y pedir tu aprobación antes de realizar cualquier arreglo o cambio fuera del servicio reservado.",
  },
  {
    id: "comunas",
    question: "¿En qué comunas hay talleres disponibles?",
    answer:
      "Providencia, Ñuñoa, Las Condes, Santiago Centro, Vitacura y La Reina.",
  },
];

export function FaqSection() {
  return (
    <section
      id="preguntas-frecuentes"
      className="border-t border-[#E6EFF6] bg-[#F7FBFE] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <MaskedLines
          as="h2"
          inView
          lines={["Preguntas frecuentes"]}
          className="mb-10 text-center text-3xl font-bold tracking-tight text-[#023E8A] sm:text-4xl"
        />

        <Accordion items={FAQ_ITEMS} defaultOpenId="cuenta-obligatoria" />
      </div>
    </section>
  );
}
