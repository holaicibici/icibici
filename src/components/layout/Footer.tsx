import Link from "next/link";
import { IcibiciLogo } from "@/components/layout/Navbar";

export function Footer() {
  return (
    <footer className="border-t border-[#ADE8F4] bg-[#F7FBFE]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-start">
          <div className="max-w-sm space-y-3">
            <IcibiciLogo />
            <p className="text-sm leading-relaxed text-[#4A5872]">
              Reserva de mantención y reparación de bicicletas en talleres de tu comuna, con tarifas fijas IVA incluido y entrega validada con código QR.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#023E8A]">
                Ciclistas
              </p>
              <ul className="space-y-2 text-sm text-[#4A5872]">
                <li>
                  <Link href="/buscar" className="hover:text-[#0077B6] transition-colors">
                    Buscar talleres
                  </Link>
                </li>
                <li>
                  <Link href="/ingresar" className="hover:text-[#0077B6] transition-colors">
                    Ingresar
                  </Link>
                </li>
                <li>
                  <Link href="/registro" className="hover:text-[#0077B6] transition-colors">
                    Crear cuenta
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#023E8A]">
                Talleres
              </p>
              <ul className="space-y-2 text-sm text-[#4A5872]">
                <li>
                  <Link
                    href="/para-talleres"
                    className="hover:text-[#0077B6] transition-colors"
                  >
                    ¿Tienes un taller? Inscríbelo aquí
                  </Link>
                </li>
                <li>
                  <Link
                    href="/#como-funciona"
                    className="hover:text-[#0077B6] transition-colors"
                  >
                    Cómo funciona
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3 col-span-2 sm:col-span-1">
              <p className="text-xs font-bold uppercase tracking-wider text-[#023E8A]">
                Respaldo y legal
              </p>
              <ul className="space-y-2 text-sm text-[#4A5872]">
                <li>
                  <Link href="/terminos" className="hover:text-[#0077B6] transition-colors">
                    Términos y condiciones
                  </Link>
                </li>
                <li>
                  <Link
                    href="/terminos#politica-cancelacion"
                    className="hover:text-[#0077B6] transition-colors"
                  >
                    Política de cancelación
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-[#ADE8F4]/80 pt-6 text-xs text-[#4A5872] sm:flex-row sm:items-center">
          <p>© 2026 icibici · Santiago, Chile.</p>
          <p>Precios expresados en CLP con IVA incluido.</p>
        </div>
      </div>
    </footer>
  );
}
