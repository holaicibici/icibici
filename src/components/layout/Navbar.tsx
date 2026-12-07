"use client";

import * as React from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function IcibiciLogo({ dark = false }: { dark?: boolean }) {
  return (
    <Link
      href="/"
      className="inline-flex items-center gap-2.5 group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0077B6] rounded-lg"
    >
      <span
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-xl transition-transform duration-150 group-hover:scale-105",
          dark ? "bg-[#00B4D8] text-[#03045E]" : "bg-[#03045E] text-white"
        )}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle cx="6.5" cy="16.5" r="3.5" stroke="currentColor" strokeWidth="2" />
          <circle cx="17.5" cy="16.5" r="3.5" stroke="currentColor" strokeWidth="2" />
          <path
            d="M6.5 16.5L10.5 9.5H14.5L17.5 16.5M10.5 9.5L8.5 6.5H6M14.5 9.5L15.5 7H17.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span
        className={cn(
          "font-[family-name:var(--font-display)] text-2xl font-extrabold tracking-tight",
          dark ? "text-white" : "text-[#03045E]"
        )}
      >
        icibici
      </span>
    </Link>
  );
}

export function Navbar() {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#ADE8F4]/70 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <IcibiciLogo />

        <nav aria-label="Navegación principal" className="hidden items-center gap-6 md:flex">
          <Link
            href="/#como-funciona"
            className="whitespace-nowrap text-sm font-medium text-[#4A5872] transition-colors hover:text-[#03045E]"
          >
            Cómo funciona
          </Link>
          <Link
            href="/#servicios"
            className="whitespace-nowrap text-sm font-medium text-[#4A5872] transition-colors hover:text-[#03045E]"
          >
            Servicios
          </Link>
          <Link
            href="/#preguntas-frecuentes"
            className="whitespace-nowrap text-sm font-medium text-[#4A5872] transition-colors hover:text-[#03045E]"
          >
            Preguntas frecuentes
          </Link>
          <Link
            href="/para-talleres"
            className="whitespace-nowrap text-sm font-medium text-[#0077B6] transition-colors hover:text-[#03045E]"
          >
            ¿Tienes un taller?
          </Link>
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          <Link
            href="/ingresar"
            className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "text-sm")}
          >
            Ingresar
          </Link>
          <Link
            href="/registro"
            className={cn(buttonVariants({ variant: "primary", size: "sm" }), "text-sm px-5")}
          >
            Crear cuenta
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? "Cerrar menú" : "Abrir menú"}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#ADE8F4] text-[#03045E] md:hidden cursor-pointer"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#ADE8F4]/70 bg-white px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-3" aria-label="Navegación móvil">
            <Link
              href="/#como-funciona"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-[#0B132B] hover:bg-[#CAF0F8]/50"
            >
              Cómo funciona
            </Link>
            <Link
              href="/#servicios"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-[#0B132B] hover:bg-[#CAF0F8]/50"
            >
              Servicios
            </Link>
            <Link
              href="/#preguntas-frecuentes"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-[#0B132B] hover:bg-[#CAF0F8]/50"
            >
              Preguntas frecuentes
            </Link>
            <Link
              href="/para-talleres"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-semibold text-[#0077B6] hover:bg-[#CAF0F8]/50"
            >
              ¿Tienes un taller?
            </Link>
            <div className="mt-2 grid grid-cols-2 gap-2.5 border-t border-[#E6EFF6] pt-3">
              <Link
                href="/ingresar"
                onClick={() => setMobileOpen(false)}
                className={cn(buttonVariants({ variant: "outline", size: "md" }))}
              >
                Ingresar
              </Link>
              <Link
                href="/registro"
                onClick={() => setMobileOpen(false)}
                className={cn(buttonVariants({ variant: "primary", size: "md" }))}
              >
                Crear cuenta
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
