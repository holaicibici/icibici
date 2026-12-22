"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGroup, motion } from "motion/react";
import { LogOut, Menu, X } from "lucide-react";
import {
  OPEN_PROFILE_DRAWER_EVENT,
  ProfileDrawer,
  type ProfileDrawerTab,
  type ProfileDrawerUser,
} from "@/components/perfil/ProfileDrawer";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { buttonVariants } from "@/components/ui/button";
import { MagneticButton } from "@/components/motion/MagneticButton";
import { TACTILE_SPRING } from "@/components/motion/presets";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

interface SessionNavUser extends ProfileDrawerUser {
  initials: string;
  label: string;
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
      aria-label="icibici - Inicio"
      className={cn(
        "inline-flex shrink-0 items-center rounded-xl transition-opacity duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0077B6]",
        dark && "rounded-xl bg-white px-2.5 py-1"
      )}
    >
      <Image
        src="/logo_icibici.png"
        alt="icibici"
        width={518}
        height={382}
        priority
        className="h-11 w-auto object-contain sm:h-12"
      />
    </Link>
  );
}

const LANDING_NAV_ITEMS = [
  { href: "/#como-funciona", label: "Cómo funciona", accent: false },
  { href: "/#talleres-destacados", label: "Talleres destacados", accent: false },
  { href: "/#preguntas-frecuentes", label: "Preguntas frecuentes", accent: false },
  { href: "/para-talleres", label: "¿Tienes un taller?", accent: true },
] as const;

function DesktopLandingLinks() {
  const pathname = usePathname();
  const [hoveredNav, setHoveredNav] = React.useState<string | null>(null);
  const showLandingLinks = pathname === "/" || pathname === "/para-talleres";

  if (!showLandingLinks) {
    return null;
  }

  return (
    <LayoutGroup id="navbar-desktop-links">
      <nav
        aria-label="Navegación principal"
        onMouseLeave={() => setHoveredNav(null)}
        className="hidden items-center gap-1 lg:flex"
      >
        {LANDING_NAV_ITEMS.map((item) => (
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
  );
}

function MobileLandingLinks({ onNavigate }: { onNavigate: () => void }) {
  const pathname = usePathname();
  const showLandingLinks = pathname === "/" || pathname === "/para-talleres";

  if (!showLandingLinks) {
    return null;
  }

  return (
    <div className="mb-2 flex flex-col gap-3 border-b border-[#E6EFF6] pb-3">
      <Link
        href="/#como-funciona"
        onClick={onNavigate}
        className="rounded-lg px-3 py-2 text-sm font-medium text-[#0B132B] hover:bg-[#CAF0F8]/50"
      >
        Cómo funciona
      </Link>
      <Link
        href="/#talleres-destacados"
        onClick={onNavigate}
        className="rounded-lg px-3 py-2 text-sm font-medium text-[#0B132B] hover:bg-[#CAF0F8]/50"
      >
        Talleres destacados
      </Link>
      <Link
        href="/#preguntas-frecuentes"
        onClick={onNavigate}
        className="rounded-lg px-3 py-2 text-sm font-medium text-[#0B132B] hover:bg-[#CAF0F8]/50"
      >
        Preguntas frecuentes
      </Link>
      <Link
        href="/para-talleres"
        onClick={onNavigate}
        className="rounded-lg px-3 py-2 text-sm font-semibold text-[#0077B6] hover:bg-[#CAF0F8]/50"
      >
        ¿Tienes un taller?
      </Link>
    </div>
  );
}

export function Navbar({
  variant = "default",
}: {
  variant?: "default" | "landing";
} = {}) {
  const isLandingOnlyAccount = variant === "landing";
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [sessionUser, setSessionUser] = React.useState<SessionNavUser | null>(null);
  const [authLoaded, setAuthLoaded] = React.useState(false);
  const [profileDrawerOpen, setProfileDrawerOpen] = React.useState(false);
  const [profileDrawerTab, setProfileDrawerTab] =
    React.useState<ProfileDrawerTab>("perfil");

  React.useEffect(() => {
    function handleOpenDrawer(e: Event) {
      const custom = e as CustomEvent<{ tab?: ProfileDrawerTab }>;
      setProfileDrawerTab(custom.detail?.tab ?? "perfil");
      setProfileDrawerOpen(true);
    }

    window.addEventListener(OPEN_PROFILE_DRAWER_EVENT, handleOpenDrawer);
    return () => {
      window.removeEventListener(OPEN_PROFILE_DRAWER_EVENT, handleOpenDrawer);
    };
  }, []);

  React.useEffect(() => {
    const supabase = createClient();
    let mounted = true;

    async function loadUser() {
      const { data } = await supabase.auth.getUser();
      if (!mounted) return;
      if (data.user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select(
            "role, full_name, phone, preferred_commune_slug, preferred_notification_channel, avatar_url"
          )
          .eq("id", data.user.id)
          .maybeSingle();
        if (!mounted) return;
        const metaName =
          profile?.full_name ||
          (typeof data.user.user_metadata?.full_name === "string"
            ? data.user.user_metadata.full_name
            : "");
        const metaPhone =
          profile?.phone ||
          (typeof data.user.user_metadata?.phone === "string"
            ? data.user.user_metadata.phone
            : null);
        const metaAvatar =
          profile?.avatar_url ||
          (typeof data.user.user_metadata?.avatar_url === "string"
            ? data.user.user_metadata.avatar_url
            : null);

        setSessionUser({
          id: data.user.id,
          email: data.user.email ?? "",
          fullName: metaName,
          phone: metaPhone,
          preferredCommuneSlug: profile?.preferred_commune_slug ?? null,
          preferredNotificationChannel:
            profile?.preferred_notification_channel ?? "email",
          avatarUrl: metaAvatar,
          role: profile?.role ?? "cyclist",
          initials: computeInitials(metaName, data.user.email),
          label: metaName || data.user.email || "Mi cuenta",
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
        const metaAvatar =
          typeof session.user.user_metadata?.avatar_url === "string"
            ? session.user.user_metadata.avatar_url
            : null;
        setSessionUser((prev) => ({
          id: session.user.id,
          email: session.user.email ?? "",
          fullName: prev?.fullName || metaName,
          phone: prev?.phone ?? null,
          preferredCommuneSlug: prev?.preferredCommuneSlug ?? null,
          preferredNotificationChannel:
            prev?.preferredNotificationChannel ?? "email",
          avatarUrl: prev?.avatarUrl ?? metaAvatar,
          initials: computeInitials(prev?.fullName || metaName, session.user.email),
          label: prev?.fullName || metaName || session.user.email || "Mi cuenta",
          role: prev?.role ?? "cyclist",
        }));
        loadUser();
      } else {
        setSessionUser(null);
        setProfileDrawerOpen(false);
      }
      setAuthLoaded(true);
    });

    return () => {
      mounted = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  return (
    <>
    <header className="sticky top-0 z-40 border-b border-[#ADE8F4]/70 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2.5 sm:px-6 lg:px-8">
        <IcibiciLogo />

        <React.Suspense fallback={null}>
          <DesktopLandingLinks />
        </React.Suspense>

        <div className="hidden shrink-0 items-center gap-2.5 lg:flex">
          {!authLoaded ? (
            <div className="h-9 w-40" aria-hidden="true" />
          ) : sessionUser ? (
            isLandingOnlyAccount ? (
              <Link
                href="/mi-cuenta"
                className={cn(
                  buttonVariants({ variant: "primary", size: "sm" }),
                  "whitespace-nowrap shrink-0 px-5 text-sm"
                )}
              >
                Mi cuenta
              </Link>
            ) : (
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
                <button
                  type="button"
                  onClick={() => {
                    setProfileDrawerTab("perfil");
                    setProfileDrawerOpen(true);
                  }}
                  title={sessionUser.label}
                  className="inline-flex shrink-0 whitespace-nowrap items-center gap-2 rounded-full border border-[#ADE8F4] bg-[#F7FBFE] py-1 pl-1.5 pr-3 text-xs font-bold text-[#023E8A] transition-colors hover:border-[#0077B6] hover:bg-[#CAF0F8]/50 cursor-pointer"
                >
                  <UserAvatar
                    avatarUrl={sessionUser.avatarUrl}
                    initials={sessionUser.initials}
                    alt={sessionUser.label}
                    size="sm"
                  />
                  <span>Mi perfil</span>
                </button>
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
            )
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
            <React.Suspense fallback={null}>
              <MobileLandingLinks onNavigate={() => setMobileOpen(false)} />
            </React.Suspense>
            <div>
              {sessionUser ? (
                isLandingOnlyAccount ? (
                  <Link
                    href="/mi-cuenta"
                    onClick={() => setMobileOpen(false)}
                    className={cn(buttonVariants({ variant: "primary", size: "md" }), "w-full")}
                  >
                    Mi cuenta
                  </Link>
                ) : (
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
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        setProfileDrawerTab("perfil");
                        setProfileDrawerOpen(true);
                      }}
                      className={cn(
                        buttonVariants({ variant: "outline", size: "md" }),
                        "w-full"
                      )}
                    >
                      <UserAvatar
                        avatarUrl={sessionUser.avatarUrl}
                        initials={sessionUser.initials}
                        alt={sessionUser.label}
                        size="sm"
                      />
                      <span>Mi perfil</span>
                    </button>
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
                )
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

    {sessionUser && !isLandingOnlyAccount && (
      <ProfileDrawer
        open={profileDrawerOpen}
        onOpenChange={setProfileDrawerOpen}
        activeTab={profileDrawerTab}
        onTabChange={setProfileDrawerTab}
        user={sessionUser}
        onProfileUpdated={(patch) => {
          setSessionUser((prev) => {
            if (!prev) return prev;
            const nextFullName = patch.fullName ?? prev.fullName;
            return {
              ...prev,
              ...patch,
              fullName: nextFullName,
              initials: computeInitials(nextFullName, prev.email),
              label: nextFullName || prev.email || "Mi cuenta",
            };
          });
        }}
      />
    )}
    </>
  );
}
