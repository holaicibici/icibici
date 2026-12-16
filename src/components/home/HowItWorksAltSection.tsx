import Image from "next/image";
import {
  CreditCard,
  QrCode,
  ShieldCheck,
  SlidersHorizontal,
  Wrench,
} from "lucide-react";
import {
  EditorialFade,
  MaskedLines,
  StaggerGroup,
  StaggerItem,
} from "@/components/motion/MaskedReveal";

const ALT_STEPS = [
  {
    id: "alt-paso-1",
    number: "01",
    title: "Compara",
    description:
      "Elige servicio, comuna y tipo de bici. Te mostramos cuáles son los talleres compatibles, con tarifa y evaluación de otros ciclistas.",
    Icon: SlidersHorizontal,
  },
  {
    id: "alt-paso-2",
    number: "02",
    title: "Reserva y paga en línea",
    description:
      "El taller confirma tu hora. Reagenda o cancela gratis hasta 24 horas antes.",
    Icon: CreditCard,
  },
  {
    id: "alt-paso-3",
    number: "03",
    title: "El mecánico revisa cada pieza",
    description:
      "Al terminar el servicio, el estado de cadena, frenos, transmisión y demás componentes queda guardado en la ficha de tu bici.",
    Icon: Wrench,
  },
  {
    id: "alt-paso-4",
    number: "04",
    title: "Retírala y sal a rodar",
    description:
      "Recibes el código por WhatsApp o correo. Al retirar, puedes calificar al taller, y tu bici queda al día con su historial completo.",
    Icon: QrCode,
  },
] as const;

function CyclingWorkshopIllustration() {
  return (
    <svg
      viewBox="0 0 460 440"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Ilustración editorial de bicicleta en taller con reserva confirmada y código QR"
      className="mx-auto h-auto w-full max-w-[430px]"
    >
      {/* Decorative architectural bricks / floating bars */}
      <g className="ici-drift-a">
      <rect
        x="266"
        y="86"
        width="56"
        height="14"
        rx="3"
        stroke="#ADE8F4"
        strokeWidth="1.5"
      />
      <rect
        x="332"
        y="86"
        width="48"
        height="14"
        rx="3"
        stroke="#ADE8F4"
        strokeWidth="1.5"
      />
      <rect
        x="298"
        y="108"
        width="54"
        height="14"
        rx="3"
        stroke="#ADE8F4"
        strokeWidth="1.5"
      />
      </g>
      <g className="ici-drift-b">
      <rect
        x="34"
        y="314"
        width="52"
        height="14"
        rx="3"
        stroke="#ADE8F4"
        strokeWidth="1.5"
      />
      <rect
        x="54"
        y="336"
        width="44"
        height="14"
        rx="3"
        stroke="#ADE8F4"
        strokeWidth="1.5"
      />

      </g>

      {/* Soft organic circles (botanical accent) */}
      <g className="ici-float">
      <circle cx="52" cy="146" r="28" fill="#CAF0F8" />
      <circle cx="88" cy="112" r="20" fill="#ADE8F4" />
      <circle cx="62" cy="186" r="18" fill="#90E0EF" fillOpacity="0.6" />
      <path
        d="M52 146 L76 206 M88 112 L84 188"
        stroke="#0077B6"
        strokeWidth="1.5"
        strokeOpacity="0.4"
      />

      </g>

      {/* Upper workshop window frame */}
      <rect
        x="86"
        y="34"
        width="164"
        height="196"
        rx="8"
        fill="#FFFFFF"
        stroke="#ADE8F4"
        strokeWidth="2"
      />
      <rect
        x="98"
        y="46"
        width="140"
        height="172"
        rx="4"
        fill="#F0FAFD"
      />
      {/* Window pane crossbar & reflection */}
      <rect x="98" y="88" width="140" height="8" fill="#FFFFFF" />
      <path
        d="M174 52 C192 98 198 148 188 212"
        stroke="#ADE8F4"
        strokeWidth="1.5"
      />
      <path
        d="M196 52 C210 92 214 136 208 186"
        stroke="#ADE8F4"
        strokeWidth="1.5"
      />
      {/* Window sill */}
      <rect
        x="76"
        y="226"
        width="184"
        height="10"
        rx="3"
        fill="#FFFFFF"
        stroke="#ADE8F4"
        strokeWidth="2"
      />

      {/* Lower workshop / service window frame */}
      <rect
        x="212"
        y="176"
        width="174"
        height="192"
        rx="8"
        fill="#FFFFFF"
        stroke="#ADE8F4"
        strokeWidth="2"
      />
      <rect
        x="224"
        y="188"
        width="150"
        height="168"
        rx="4"
        fill="#F7FBFE"
      />
      {/* Blinds at top of lower window */}
      <line x1="224" y1="202" x2="374" y2="202" stroke="#ADE8F4" strokeWidth="1.5" />
      <line x1="224" y1="214" x2="374" y2="214" stroke="#ADE8F4" strokeWidth="1.5" />
      <line x1="224" y1="226" x2="374" y2="226" stroke="#ADE8F4" strokeWidth="1.5" />
      <line x1="224" y1="238" x2="374" y2="238" stroke="#ADE8F4" strokeWidth="1.5" />

      {/* Floating confirmed check badge inside upper window */}
      <g className="ici-float-badge">
      <rect
        x="114"
        y="112"
        width="108"
        height="48"
        rx="12"
        fill="#023E8A"
      />
      <circle cx="138" cy="136" r="11" fill="#00B4D8" />
      <path
        d="M133.5 136.2 L136.8 139.5 L143 133"
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="157" y="128" width="52" height="5" rx="2.5" fill="#FFFFFF" />
      <rect x="157" y="139" width="36" height="4" rx="2" fill="#90E0EF" />

      </g>

      {/* Stylized modern bicycle in foreground */}
      {/* Ground shadow */}
      <ellipse cx="222" cy="390" rx="146" ry="12" fill="#CAF0F8" fillOpacity="0.8" />

      <g className="ici-bike">
      {/* Rear wheel */}
      <circle
        cx="132"
        cy="334"
        r="52"
        fill="#FFFFFF"
        fillOpacity="0.9"
        stroke="#023E8A"
        strokeWidth="6"
      />
      <g className="ici-spin">
        <circle cx="132" cy="334" r="36" stroke="#90E0EF" strokeWidth="2" strokeDasharray="5 5" />
        <path d="M132 298 L132 370 M96 334 L168 334" stroke="#90E0EF" strokeWidth="2" />
      </g>
      <circle cx="132" cy="334" r="9" fill="#0077B6" />

      {/* Front wheel */}
      <circle
        cx="316"
        cy="334"
        r="52"
        fill="#FFFFFF"
        fillOpacity="0.9"
        stroke="#023E8A"
        strokeWidth="6"
      />
      <g className="ici-spin">
        <circle cx="316" cy="334" r="36" stroke="#90E0EF" strokeWidth="2" strokeDasharray="5 5" />
        <path d="M316 298 L316 370 M280 334 L352 334" stroke="#90E0EF" strokeWidth="2" />
      </g>
      <circle cx="316" cy="334" r="9" fill="#0077B6" />

      {/* Bicycle frame */}
      <path
        d="M132 334 L208 334 L274 260 L176 260 Z"
        stroke="#023E8A"
        strokeWidth="6.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <path
        d="M176 260 L208 334"
        stroke="#0077B6"
        strokeWidth="6"
        strokeLinecap="round"
      />
      {/* Front fork & handlebars */}
      <path
        d="M316 334 L270 236 L296 236 C306 236 310 244 306 252"
        stroke="#023E8A"
        strokeWidth="6.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Seatpost & saddle */}
      <path
        d="M176 260 L166 234"
        stroke="#023E8A"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d="M148 234 L188 234"
        stroke="#00B4D8"
        strokeWidth="7"
        strokeLinecap="round"
      />
      {/* Crankset */}
      <circle cx="208" cy="334" r="14" fill="#00B4D8" stroke="#023E8A" strokeWidth="4" />

      </g>

      {/* Floating QR code card (top right of bike) */}
      <g className="ici-float-qr">
      <rect
        x="306"
        y="196"
        width="64"
        height="64"
        rx="12"
        fill="#023E8A"
      />
      <rect x="318" y="208" width="15" height="15" rx="2.5" stroke="#FFFFFF" strokeWidth="2.5" />
      <rect x="323" y="213" width="5" height="5" fill="#00B4D8" />
      <rect x="343" y="208" width="15" height="15" rx="2.5" stroke="#FFFFFF" strokeWidth="2.5" />
      <rect x="348" y="213" width="5" height="5" fill="#00B4D8" />
      <rect x="318" y="233" width="15" height="15" rx="2.5" stroke="#FFFFFF" strokeWidth="2.5" />
      <rect x="323" y="238" width="5" height="5" fill="#00B4D8" />
      <rect x="343" y="233" width="6" height="6" rx="1" fill="#FFFFFF" />
      <rect x="352" y="242" width="6" height="6" rx="1" fill="#90E0EF" />
      <rect x="343" y="242" width="6" height="6" rx="1" fill="#00B4D8" />
      </g>
    </svg>
  );
}

export function HowItWorksAltSection() {
  return (
    <section
      id="como-funciona"
      aria-label="4 pasos, Así de ICI"
      className="bg-white py-20 text-[#0B132B] sm:py-28"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <MaskedLines
            as="h2"
            inView
            lines={["4 pasos"]}
            className="text-5xl font-extrabold tracking-tight text-[#023E8A] sm:text-6xl"
          />
          <EditorialFade delay={0.1}>
            <p className="mt-2 text-2xl font-bold tracking-tight text-[#0077B6] sm:text-3xl">
              Así de ICI
            </p>
          </EditorialFade>
        </div>

        <div className="mt-14 grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <EditorialFade className="lg:col-span-5">
            <CyclingWorkshopIllustration />
          </EditorialFade>

          <StaggerGroup
            stagger={0.08}
            className="flex flex-col gap-4 lg:col-span-7"
          >
            {ALT_STEPS.map(({ id, number, title, description, Icon }) => (
              <StaggerItem key={id}>
                <article className="flex items-center gap-5 rounded-2xl border border-[#E6EFF6] bg-white px-6 py-5 shadow-[0_8px_28px_rgba(2,62,138,0.06)] transition-shadow duration-200 hover:shadow-[0_12px_34px_rgba(2,62,138,0.1)] sm:px-7 sm:py-6">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center text-[#023E8A]">
                    <Icon className="h-9 w-9 stroke-[1.6]" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <Image
                        src="/icon_icibici.png"
                        alt=""
                        width={155}
                        height={186}
                        aria-hidden="true"
                        className="h-5 w-auto shrink-0 object-contain"
                      />
                      <span className="text-[11px] font-bold uppercase tracking-widest text-[#0077B6]">
                        Paso {number}
                      </span>
                    </div>
                    <h3 className="text-lg font-extrabold leading-snug text-[#0B132B]">
                      {title}
                    </h3>
                    <p className="text-sm leading-relaxed text-[#4A5872]">
                      {description}
                    </p>
                  </div>
                </article>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>

        <EditorialFade delay={0.12} className="mt-10">
          <div className="flex flex-col gap-3 rounded-2xl border border-[#ADE8F4] bg-[#F7FBFE] px-6 py-5 sm:flex-row sm:items-start sm:gap-4 sm:px-7 sm:py-6">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#CAF0F8] text-[#023E8A]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <h3 className="text-base font-extrabold text-[#023E8A] sm:text-lg">
                ¿Me pueden cobrar algo que no reservé?
              </h3>
              <p className="text-sm leading-relaxed text-[#4A5872] sm:text-base">
                No sin tu aprobación. Si el mecánico encuentra algo más que reparar, te envía el servicio con su precio y tú decides si lo aceptas. Solo pagas lo que apruebas.
              </p>
            </div>
          </div>
        </EditorialFade>
      </div>
    </section>
  );
}
