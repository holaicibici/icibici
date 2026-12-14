import { Accordion, type AccordionItemData } from "@/components/ui/accordion";
import { MaskedLines } from "@/components/motion/MaskedReveal";

const FAQ_ITEMS: AccordionItemData[] = [
  {
    id: "costo-para-mi",
    question: "¿Usar icibici tiene costo para mí?",
    answer:
      "No. Buscar, comparar y reservar es gratis. Pagas solo el servicio del taller, al precio que ves publicado. Así de ici.",
  },
  {
    id: "cobro-no-reservado",
    question: "¿Me pueden cobrar algo que no reservé?",
    answer:
      "No sin tu aprobación. Si el mecánico encuentra algo más que reparar, te envía el servicio con su precio y tú decides si lo aceptas. Solo pagas lo que apruebas.",
  },
  {
    id: "cuenta-obligatoria",
    question: "¿Es obligatorio crear una cuenta para reservar?",
    answer:
      "No. Puedes reservar como invitado y gestionar tu hora desde el enlace que llega a tu correo. Con cuenta guardas tus bicis y su historial de mantenciones.",
  },
  {
    id: "eleccion-talleres",
    question: "¿Cómo eligen los talleres que aparecen?",
    answer:
      "Revisamos cada taller antes de publicarlo. Y solo pueden evaluarlo los ciclistas que retiraron su bici, así que las reseñas son de clientes reales.",
  },
  {
    id: "reagendar-cancelar",
    question: "¿Puedo reagendar o cancelar mi reserva?",
    answer:
      "Sí, gratis hasta 24 horas antes. Lo haces desde tu cuenta o desde el enlace de tu correo, en un par de clics. Ici.",
  },
  {
    id: "disconformidad-trabajo",
    question: "¿Qué pasa si no quedo conforme con el trabajo?",
    answer:
      "Escríbenos desde tu reserva y lo vemos con el taller. Además, tu evaluación queda publicada para que otros ciclistas sepan cómo te fue.",
  },
  {
    id: "bici-lista",
    question: "¿Cómo sé cuándo está lista mi bici?",
    answer:
      "Te avisamos por WhatsApp o correo y te enviamos tu código QR. Lo muestras en el taller, retiras tu bici y recibes el informe de lo que se le hizo. Ici.",
  },
];

export function FaqSection() {
  return (
    <section
      id="preguntas-frecuentes"
      className="bg-[#F7FBFE] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <MaskedLines
          as="h2"
          inView
          lines={["Preguntas frecuentes"]}
          className="mb-10 text-center text-4xl font-extrabold tracking-tight text-[#023E8A] sm:text-5xl"
        />

        <Accordion items={FAQ_ITEMS} defaultOpenId="costo-para-mi" />
      </div>
    </section>
  );
}
