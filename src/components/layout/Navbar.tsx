"use client";

import * as React from "react";
import Link from "next/link";
import { LayoutGroup, motion } from "motion/react";
import { LogOut, Menu, User, X } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { MagneticButton } from "@/components/motion/MagneticButton";
import { TACTILE_SPRING } from "@/components/motion/presets";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

interface SessionNavUser {
  initials: string;
  label: string;
  role: string;
}

function computeInitials(fullName?: string | null, email?: string | null): string {
  const source = (fullName || "").trim();
  if (source) {
    const parts = source.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return source.slice(0, 2).toUpperCase();
  }
  return (email || "IB").slice(0, 2).toUpperCase();
}

export function IcibiciLogo({ dark = false }: { dark?: boolean }) {
  return (
    <Link
      href="/"
      className="inline-flex shrink-0 items-center gap-2.5 group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0077B6] rounded-lg"
    >
      <span
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-xl transition-transform duration-150 group-hover:scale-105",
          dark ? "bg-[#00B4D8] text-[#023E8A]" : "bg-[#023E8A] text-white"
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
          dark ? "text-white" : "text-[#023E8A]"
        )}
      >
        icibici
      </span>
    </Link>
  );
}

export function Navbar() {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [hoveredNav, setHoveredNav] = React.useState<string | null>(null);
  const [sessionUser, setSessionUser] = React.useState<SessionNavUser | null>(null);
  const [authLoaded, setAuthLoaded] = React.useState(false);

  React.useEffect(() => {
    const supabase = createClient();
    let mounted = true;

    async function loadUser() {
      const { data } = await supabase.auth.getUser();
      if (!mounted) return;
      if (data.user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("role, full_name")
          .eq("id", data.user.id)
          .maybeSingle();
        if (!mounted) return;
        const metaName =
          profile?.full_name ||
          (typeof data.user.user_metadata?.full_name === "string"
            ? data.user.user_metadata.full_name
            : "");
        setSessionUser({
          initials: computeInitials(metaName, data.user.email),
          label: metaName || data.user.email || "Mi cuenta",
          role: profile?.role ?? "cyclist",
        });
      } else {
        setSessionUser(null);
      }
      setAuthLoaded(true);
    }

    loadUser();

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      if (session?.user) {
        const metaName =
          typeof session.user.user_metadata?.full_name === "string"
            ? session.user.user_metadata.full_name
            : "";
        setSessionUser((prev) => ({
          initials: computeInitials(metaName, session.user.email),
          label: metaName || session.user.email || "Mi cuenta",
          role: prev?.role ?? "cyclist",
        }));
        loadUser();
      } else {
        setSessionUser(null);
      }
      setAuthLoaded(true);
    });

    return () => {
      mounted = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-[#ADE8F4]/70 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <IcibiciLogo />

        <LayoutGroup id="navbar-desktop-links">
          <nav
            aria-label="Navegación principal"
            onMouseLeave={() => setHoveredNav(null)}
            className="hidden items-center gap-1 lg:flex"
          >
            {[
              { href: "/#como-funciona", label: "Cómo funciona", accent: false },
              { href: "/#servicios", label: "Servicios", accent: false },
              { href: "/#preguntas-frecuentes", label: "Preguntas frecuentes", accent: false },
              { href: "/para-talleres", label: "¿Tienes un taller?", accent: true },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onMouseEnter={() => setHoveredNav(item.href)}
                onFocus={() => setHoveredNav(item.href)}
                onBlur={() => setHoveredNav(null)}
                className={cn(
                  "relative whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-medium transition-colors",
                  item.accent
                    ? "text-[#0077B6] hover:text-[#023E8A]"
                    : "text-[#4A5872] hover:text-[#023E8A]"
                )}
              >
                {hoveredNav === item.href && (
                  <motion.span
                    layoutId="nav-active-pill"
                    transition={TACTILE_SPRING}
                    className="absolute inset-0 rounded-full bg-[#CAF0F8]/70"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </Link>
            ))}
          </nav>
        </LayoutGroup>

        <div className="hidden shrink-0 items-center gap-2.5 lg:flex">
          {!authLoaded ? (
            <div className="h-9 w-40" aria-hidden="true" />
          ) : sessionUser ? (
            <>
              {sessionUser.role === "admin" && (
                <Link
                  href="/admin"
                  className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "whitespace-nowrap shrink-0 text-sm text-[#0077B6]")}
                >
                  Admin
                </Link>
              )}
              {sessionUser.role === "workshop" && (
                <Link
                  href="/talleres"
                  className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "whitespace-nowrap shrink-0 text-sm text-[#0077B6]")}
                >
                  Mi taller
                </Link>
              )}
              <Link
                href="/mi-cuenta"
                className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "whitespace-nowrap shrink-0 text-sm")}
              >
                Mi cuenta
              </Link>
              <Link
                href="/mi-perfil"
                title={sessionUser.label}
                className="inline-flex shrink-0 whitespace-nowrap items-center gap-2 rounded-full border border-[#ADE8F4] bg-[#F7FBFE] py-1 pl-1.5 pr-3 text-xs font-bold text-[#023E8A] transition-colors hover:border-[#0077B6] hover:bg-[#CAF0F8]/50"
              >
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#023E8A] text-[11px] font-extrabold text-white">
                  {sessionUser.initials}
                </span>
                <span>Mi perfil</span>
              </Link>
              <form action="/auth/signout" method="post">
                <button
                  type="submit"
                  title="Cerrar sesión"
                  aria-label="Cerrar sesión"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#ADE8F4] text-[#4A5872] transition-colors hover:border-[#0077B6] hover:text-[#023E8A] cursor-pointer"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>
            </>
          ) : (
            <>
              <Link
                href="/ingresar"
                className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "whitespace-nowrap shrink-0 text-sm")}
              >
                Ingresar
              </Link>
              <MagneticButton
                href="/registro"
                label="Crear cuenta"
                variant="primary"
                size="sm"
                magneticRange={4}
                className="whitespace-nowrap shrink-0 text-sm px-5"
              />
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? "Cerrar menú" : "Abrir menú"}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#ADE8F4] text-[#023E8A] lg:hidden cursor-pointer"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#ADE8F4]/70 bg-white px-4 py-4 lg:hidden">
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
            <div className="mt-2 border-t border-[#E6EFF6] pt-3">
              {sessionUser ? (
                <div className="flex flex-col gap-2">
                  {sessionUser.role === "admin" && (
                    <Link
                      href="/admin"
                      onClick={() => setMobileOpen(false)}
                      className={cn(buttonVariants({ variant: "secondary", size: "md" }), "w-full")}
                    >
                      Panel Admin
                    </Link>
                  )}
                  {sessionUser.role === "workshop" && (
                    <Link
                      href="/talleres"
                      onClick={() => setMobileOpen(false)}
                      className={cn(buttonVariants({ variant: "secondary", size: "md" }), "w-full")}
                    >
                      Mi taller
                    </Link>
                  )}
                  <Link
                    href="/mi-cuenta"
                    onClick={() => setMobileOpen(false)}
                    className={cn(buttonVariants({ variant: "primary", size: "md" }), "w-full")}
                  >
                    Mi cuenta
                  </Link>
                  <Link
                    href="/mi-perfil"
                    onClick={() => setMobileOpen(false)}
                    className={cn(buttonVariants({ variant: "outline", size: "md" }), "w-full")}
                  >
                    <User className="h-4 w-4" aria-hidden="true" />
                    Mi perfil ({sessionUser.initials})
                  </Link>
                  <form action="/auth/signout" method="post">
                    <button
                      type="submit"
                      className={cn(buttonVariants({ variant: "ghost", size: "md" }), "w-full text-rose-700")}
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      Cerrar sesión
                    </button>
                  </form>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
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
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
