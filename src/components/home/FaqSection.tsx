import { Accordion, type AccordionItemData } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";

const FAQ_ITEMS: AccordionItemData[] = [
  {
    id: "cuenta-obligatoria",
    question: "¿Es obligatorio crear una cuenta para reservar?",
    answer:
      "Puedes reservar como invitado ingresando tus datos de contacto y los de tu bicicleta. Te enviaremos un enlace a tu correo para consultar, reagendar o cancelar tu reserva. Si creas una cuenta, guardas tus bicicletas y accedes al historial de mantenciones y estado de componentes.",
  },
  {
    id: "no-se-frenos",
    question: "¿Qué hago si no sé qué frenos o transmisión tiene mi bicicleta?",
    answer:
      'Selecciona la opción "No sé" en el formulario. Podrás continuar con tu búsqueda con normalidad y el mecánico actualizará ese dato en tu ficha al recibir la bicicleta.',
  },
  {
    id: "reagendar-cancelar",
    question: "¿Puedo cambiar mi hora o cancelar la reserva?",
    answer:
      "Puedes reagendar tu cita una vez sin costo hasta 24 horas antes. Si cancelas con al menos 24 horas de anticipación, te devolvemos el 100% del pago. Las condiciones para cancelaciones con menos de 24 horas se detallan antes de confirmar tu reserva.",
  },
  {
    id: "recepcion-vs-entrega",
    question: "¿La hora que reservo corresponde al tiempo de reparación?",
    answer:
      "La hora que eliges corresponde al bloque para entregar tu bicicleta en el taller. En la ficha de cada servicio verás el plazo estimado de entrega (en el día, 24 horas o 48 horas) antes de confirmar el pago.",
  },
  {
    id: "trabajo-adicional",
    question: "¿Qué ocurre si el taller detecta otro problema al revisarla?",
    answer:
      "El taller debe contactarte y pedir tu aprobación antes de realizar cualquier arreglo o cambio de repuesto fuera del servicio reservado.",
  },
  {
    id: "comunas",
    question: "¿En qué comunas hay talleres disponibles?",
    answer:
      "Operamos inicialmente en Providencia, Ñuñoa, Las Condes, Santiago Centro, Vitacura y La Reina.",
  },
];

export function FaqSection() {
  return (
    <section id="preguntas-frecuentes" className="bg-[#F7FBFE] py-16 sm:py-24 border-t border-[#E6EFF6]">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-3 mb-10">
          <Badge variant="ice">Resolvemos tus dudas</Badge>
          <h2 className="text-3xl font-bold tracking-tight text-[#03045E] sm:text-4xl">
            Preguntas frecuentes
          </h2>
        </div>

        <Accordion items={FAQ_ITEMS} defaultOpenId="cuenta-obligatoria" />
      </div>
    </section>
  );
}
