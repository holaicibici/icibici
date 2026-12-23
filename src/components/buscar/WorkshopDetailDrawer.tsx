"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { EDITORIAL_EASE, TACTILE_SPRING } from "@/components/motion/presets";
import {
  CheckCircle2,
  ChevronDown,
  Clock,
  ExternalLink,
  Gift,
  Lock,
  MapPin,
  MessageSquareText,
  Star,
  Wrench,
  X,
} from "lucide-react";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { buttonVariants } from "@/components/ui/button";
import {
  BIKE_TYPES,
  BRAKE_LABELS,
  COMMUNES,
  DRIVETRAIN_LABELS,
  EVALUATION_DIMENSIONS,
  SERVICES,
  formatClp,
} from "@/lib/catalog";
import {
  ORDERED_DAYS,
  buildGoogleMapsSearchUrl,
  getWorkshopOpenStatus,
  type WeeklyOpeningHours,
} from "@/lib/opening-hours";
import { buildWelcomeRegisterHref } from "@/lib/coupons";
import { cn } from "@/lib/utils";
import type { WorkshopSearchCardItem } from "@/components/buscar/WorkshopSearchResults";

export type WorkshopDrawerTab = "resumen" | "servicios" | "opiniones";
type ReviewSortKey = "recent" | "highest" | "lowest";

interface WorkshopServiceDetail {
  service_slug: string;
  price_clp: number;
  estimated_delivery: string;
  includes_description: string;
  is_custom?: boolean;
  custom_label?: string | null;
  custom_category?: string | null;
}

interface WorkshopReviewDetail {
  id: number;
  reviewer_name: string;
  punctuality: number;
  response_time: number;
  work_quality: number;
  kindness: number;
  trust: number;
  overall_rating: number;
  comment: string | null;
  created_at: string;
}

interface CriteriaAverages {
  punctuality: number;
  response_time: number;
  work_quality: number;
  kindness: number;
  trust: number;
}

interface WorkshopDetailPayload {
  workshop: {
    id: number;
    slug: string;
    name: string;
    commune_slug: string;
    address: string;
    description: string | null;
    photo_path: string | null;
    opening_hours: WeeklyOpeningHours;
    supported_bike_types: string[];
    supported_brakes: string[];
    supported_drivetrains: string[];
    supported_brands: string[];
    all_brands: boolean;
    authorized_brands: string[];
    rating_avg: number;
    review_count: number;
    is_featured: boolean;
    min_advance_hours: number;
  };
  services: WorkshopServiceDetail[];
  reviews: WorkshopReviewDetail[];
  criteriaAverages: CriteriaAverages | null;
}

const workshopDetailCache = new Map<string, WorkshopDetailPayload>();

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (name.trim().slice(0, 2) || "CL").toUpperCase();
}

function formatReviewDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("es-CL", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

interface WorkshopDetailDrawerProps {
  workshop: WorkshopSearchCardItem | null;
  open: boolean;
  activeTab: WorkshopDrawerTab;
  onTabChange: (tab: WorkshopDrawerTab) => void;
  onOpenChange: (open: boolean) => void;
  selectedServiceSlug: string;
  selectedServiceLabel: string;
  filterParams: {
    tipo?: string;
    frenos?: string;
    transmision?: string;
    bici?: string;
    pauta?: string;
    pieza?: string;
  };
  isAuthenticated: boolean;
}

export function WorkshopDetailDrawer({
  workshop,
  open,
  activeTab,
  onTabChange,
  onOpenChange,
  selectedServiceSlug,
  selectedServiceLabel,
  filterParams,
  isAuthenticated,
}: WorkshopDetailDrawerProps) {
  const prefersReduced = useReducedMotion();
  const [isDesktop, setIsDesktop] = React.useState(true);
  const [fetched, setFetched] = React.useState<{
    slug: string;
    payload?: WorkshopDetailPayload;
    error?: string;
  } | null>(null);
  const [expandedHoursSlug, setExpandedHoursSlug] = React.useState<
    string | null
  >(null);
  const [reviewSortState, setReviewSortState] = React.useState<{
    slug: string;
    sort: ReviewSortKey;
  }>({ slug: "", sort: "recent" });

  React.useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  React.useEffect(() => {
    if (!open || !workshop) return;
    const slug = workshop.slug;
    if (workshopDetailCache.has(slug)) return;

    let cancelled = false;

    fetch(`/api/talleres/${encodeURIComponent(slug)}`)
      .then(async (res) => {
        if (!res.ok) {
          throw new Error("No pudimos cargar el detalle del taller.");
        }
        return (await res.json()) as WorkshopDetailPayload;
      })
      .then((payload) => {
        if (cancelled) return;
        workshopDetailCache.set(slug, payload);
        setFetched({ slug, payload });
      })
      .catch(() => {
        if (cancelled) return;
        setFetched({
          slug,
          error: "No pudimos cargar los servicios y opiniones en este momento.",
        });
      });

    return () => {
      cancelled = true;
    };
  }, [open, workshop]);

  const currentSlug = workshop?.slug ?? "";
  const cached = currentSlug ? workshopDetailCache.get(currentSlug) : undefined;
  const detail =
    cached ??
    (currentSlug && fetched?.slug === currentSlug ? fetched.payload ?? null : null);
  const fetchError =
    !cached && currentSlug && fetched?.slug === currentSlug
      ? fetched.error ?? null
      : null;
  const loading = Boolean(
    open && currentSlug && !cached && fetched?.slug !== currentSlug
  );
  const hoursExpanded = Boolean(currentSlug && expandedHoursSlug === currentSlug);
  const reviewSort: ReviewSortKey =
    currentSlug && reviewSortState.slug === currentSlug
      ? reviewSortState.sort
      : "recent";

  const resolved = detail?.workshop;
  const displayName = resolved?.name ?? workshop?.name ?? "";
  const displayAddress = resolved?.address ?? workshop?.address ?? "";
  const displayCommuneSlug =
    resolved?.commune_slug ?? workshop?.commune_slug ?? "";
  const communeLabel =
    COMMUNES.find((c) => c.slug === displayCommuneSlug)?.label ??
    displayCommuneSlug;
  const displayPhoto =
    resolved?.photo_path ?? workshop?.photo_path ?? "/images/eval-puntualidad.jpg";
  const displayDescription =
    resolved?.description ?? workshop?.description ?? null;
  const displayRating = resolved?.rating_avg ?? workshop?.rating_avg ?? 0;
  const displayReviewCount =
    resolved?.review_count ?? workshop?.review_count ?? 0;
  const displayFeatured =
    resolved?.is_featured ?? workshop?.isFeatured ?? false;
  const displayOpeningHours =
    resolved?.opening_hours ?? workshop?.openingHours;
  const displayBikeTypes =
    resolved?.supported_bike_types ?? workshop?.supported_bike_types ?? [];
  const displayBrakes =
    resolved?.supported_brakes ?? workshop?.supported_brakes ?? [];
  const displayDrivetrains =
    resolved?.supported_drivetrains ?? workshop?.supported_drivetrains ?? [];
  const displayAuthorizedBrands =
    resolved?.authorized_brands ?? workshop?.authorized_brands ?? [];
  const displayAllBrands = resolved?.all_brands ?? workshop?.allBrands ?? false;
  const displaySupportedBrands =
    resolved?.supported_brands ?? workshop?.supportedBrands ?? [];

  const openStatus = displayOpeningHours
    ? getWorkshopOpenStatus(displayOpeningHours)
    : null;
  const mapsUrl = buildGoogleMapsSearchUrl(
    displayName,
    displayAddress,
    communeLabel
  );

  function buildReserveParams(serviceSlug: string) {
    const params = new URLSearchParams();
    params.set("servicio", serviceSlug);
    if (filterParams.tipo) params.set("tipo", filterParams.tipo);
    if (filterParams.frenos) params.set("frenos", filterParams.frenos);
    if (filterParams.transmision) {
      params.set("transmision", filterParams.transmision);
    }
    if (filterParams.bici) params.set("bici", filterParams.bici);
    if (filterParams.pauta === "1") {
      params.set("pauta", "1");
      if (filterParams.pieza) params.set("pieza", filterParams.pieza);
    }
    return params;
  }

  function buildReserveHref(serviceSlug: string) {
    return `/reservar/${currentSlug}?${buildReserveParams(serviceSlug).toString()}`;
  }

  const welcomeRegisterHref = buildWelcomeRegisterHref(
    currentSlug,
    buildReserveParams(selectedServiceSlug)
  );

  const sortedServices = [...(detail?.services ?? [])].sort((a, b) => {
    if (a.service_slug === selectedServiceSlug) return -1;
    if (b.service_slug === selectedServiceSlug) return 1;
    return a.price_clp - b.price_clp;
  });

  const sortedReviews = [...(detail?.reviews ?? [])].sort((a, b) => {
    if (reviewSort === "highest") {
      return (
        b.overall_rating - a.overall_rating ||
        b.created_at.localeCompare(a.created_at)
      );
    }
    if (reviewSort === "lowest") {
      return (
        a.overall_rating - b.overall_rating ||
        b.created_at.localeCompare(a.created_at)
      );
    }
    return b.created_at.localeCompare(a.created_at);
  });

  return (
    <Drawer
      open={open && Boolean(workshop)}
      onOpenChange={onOpenChange}
      direction={isDesktop ? "right" : "bottom"}
    >
      <DrawerContent
        className={cn(
          isDesktop
            ? "md:max-w-[540px]"
            : "max-h-[92dvh] max-w-none rounded-t-3xl"
        )}
      >
        {workshop && openStatus && displayOpeningHours && (
          <>
        {/* Photo Banner */}
        <div className="relative h-40 w-full shrink-0 overflow-hidden bg-[#CAF0F8] sm:h-44">
          <Image
            src={displayPhoto}
            alt={displayName}
            fill
            sizes="(max-width: 768px) 100vw, 540px"
            className="object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#030B1A]/60 via-transparent to-[#030B1A]/25"
          />
          {displayFeatured && (
            <span className="absolute left-4 top-4 inline-flex items-center rounded-full bg-[#023E8A]/95 px-3 py-1 text-[11px] font-bold text-white shadow-sm backdrop-blur-sm">
              Destacado
            </span>
          )}
          <DrawerClose
            aria-label="Cerrar detalle del taller"
            className="absolute right-3.5 top-3.5 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/95 text-[#023E8A] shadow-md transition-colors hover:bg-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </DrawerClose>
        </div>

        {/* Sticky Header + Tabs */}
        <DrawerHeader className="gap-3 pb-0">
          <div className="space-y-1">
            <DrawerTitle className="text-xl sm:text-2xl">
              {displayName}
            </DrawerTitle>
            <DrawerDescription className="flex items-center gap-1.5 text-xs sm:text-sm">
              <MapPin
                className="h-3.5 w-3.5 shrink-0 text-[#0077B6]"
                aria-hidden="true"
              />
              <span>
                {displayAddress} · {communeLabel}
              </span>
            </DrawerDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onTabChange("opiniones")}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#CAF0F8] px-3 py-1 text-xs font-bold text-[#023E8A] transition-colors hover:bg-[#ADE8F4]"
            >
              <Star
                className="h-3.5 w-3.5 fill-[#0077B6] text-[#0077B6]"
                aria-hidden="true"
              />
              <span>{displayRating.toFixed(1)}</span>
              <span className="font-medium text-[#0077B6]">
                · {displayReviewCount}{" "}
                {displayReviewCount === 1 ? "opinión" : "opiniones"}
              </span>
            </button>

            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold",
                openStatus.isOpen
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-[#E6EFF6] bg-[#F7FBFE] text-[#4A5872]"
              )}
            >
              <span
                className={cn(
                  "h-2 w-2 rounded-full",
                  openStatus.isOpen ? "bg-emerald-500" : "bg-[#94A3B8]"
                )}
                aria-hidden="true"
              />
              {openStatus.shortLabel}
            </span>
          </div>

          {/* Google Maps style 3-tab bar */}
          <div
            role="tablist"
            aria-label="Información del taller"
            className="-mx-5 flex border-t border-[#E6EFF6] px-5 sm:-mx-6 sm:px-6"
          >
            {(
              [
                { id: "resumen", label: "Resumen" },
                { id: "servicios", label: "Servicios" },
                { id: "opiniones", label: `Opiniones (${displayReviewCount})` },
              ] as const
            ).map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={selected}
                  onClick={() => onTabChange(tab.id)}
                  className={cn(
                    "relative flex-1 cursor-pointer py-3 text-center text-xs font-bold transition-colors sm:text-sm",
                    selected
                      ? "text-[#023E8A]"
                      : "text-[#4A5872] hover:text-[#0077B6]"
                  )}
                >
                  {tab.label}
                  {selected && (
                    <motion.span
                      layoutId="workshop-drawer-tab-indicator"
                      transition={prefersReduced ? { duration: 0 } : TACTILE_SPRING}
                      aria-hidden="true"
                      className="absolute inset-x-3 bottom-0 h-[2.5px] rounded-full bg-[#023E8A]"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </DrawerHeader>

        {/* Scrollable Tab Body */}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeTab}
              initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? { opacity: 1 } : { opacity: 0, y: -4 }}
              transition={{
                duration: prefersReduced ? 0 : 0.2,
                ease: EDITORIAL_EASE,
              }}
            >
              {activeTab === "resumen" && (
            <div className="space-y-5">
              {displayDescription && (
                <p className="text-sm leading-relaxed text-[#0B132B]">
                  {displayDescription}
                </p>
              )}

              {/* Collapsible Weekly Opening Hours */}
              <div className="rounded-2xl border border-[#ADE8F4]/80 bg-[#F7FBFE]">
                <button
                  type="button"
                  aria-expanded={hoursExpanded}
                  onClick={() =>
                    setExpandedHoursSlug((prev) =>
                      prev === workshop.slug ? null : workshop.slug
                    )
                  }
                  className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left"
                >
                  <div className="flex items-center gap-2.5 text-sm">
                    <Clock
                      className="h-4 w-4 shrink-0 text-[#0077B6]"
                      aria-hidden="true"
                    />
                    <span>
                      <strong
                        className={cn(
                          "font-bold",
                          openStatus.isOpen
                            ? "text-emerald-700"
                            : "text-[#023E8A]"
                        )}
                      >
                        {openStatus.badgeLabel}
                      </strong>{" "}
                      <span className="text-[#4A5872]">
                        · {openStatus.detailLabel}
                      </span>
                    </span>
                  </div>
                  <ChevronDown
                    className={cn(
                      "h-4 w-4 shrink-0 text-[#4A5872] transition-transform duration-200",
                      hoursExpanded && "rotate-180"
                    )}
                    aria-hidden="true"
                  />
                </button>

                <AnimatePresence initial={false}>
                  {hoursExpanded && (
                    <motion.div
                      initial={
                        prefersReduced ? { opacity: 1 } : { height: 0, opacity: 0 }
                      }
                      animate={{ height: "auto", opacity: 1 }}
                      exit={
                        prefersReduced ? { opacity: 0 } : { height: 0, opacity: 0 }
                      }
                      transition={{
                        duration: prefersReduced ? 0 : 0.24,
                        ease: EDITORIAL_EASE,
                      }}
                      className="overflow-hidden border-t border-[#E6EFF6]"
                    >
                      <div className="px-4 py-3">
                        <ul className="space-y-2 text-xs sm:text-sm">
                          {ORDERED_DAYS.map((day) => {
                            const slot = displayOpeningHours[day.key];
                            const isToday = day.key === openStatus.todayKey;
                            return (
                              <li
                                key={day.key}
                                className={cn(
                                  "flex items-center justify-between rounded-lg px-2 py-1",
                                  isToday
                                    ? "bg-[#CAF0F8]/60 font-bold text-[#023E8A]"
                                    : "text-[#4A5872]"
                                )}
                              >
                                <span className="flex items-center gap-2">
                                  <span>{day.label}</span>
                                  {isToday && (
                                    <span className="rounded-full bg-[#023E8A] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                                      Hoy
                                    </span>
                                  )}
                                </span>
                                <span>
                                  {slot
                                    ? `${slot.open} – ${slot.close}`
                                    : "Cerrado"}
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Location & Google Maps link */}
              <div className="space-y-3 rounded-2xl border border-[#E6EFF6] bg-white p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-xs font-bold uppercase tracking-wide text-[#0077B6]">
                      Ubicación
                    </p>
                    <p className="text-sm font-semibold text-[#0B132B]">
                      {displayAddress}
                    </p>
                    <p className="text-xs text-[#4A5872]">
                      {communeLabel}, Región Metropolitana
                    </p>
                  </div>
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      buttonVariants({ variant: "outline", size: "sm" }),
                      "shrink-0 gap-1.5"
                    )}
                  >
                    Cómo llegar
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>

                <div className="flex items-start gap-2 rounded-xl bg-[#F7FBFE] px-3 py-2.5 text-xs text-[#4A5872]">
                  <Lock
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0077B6]"
                    aria-hidden="true"
                  />
                  <span>
                    El teléfono y contacto directo del taller se entregan al
                    confirmar tu reserva en icibici.
                  </span>
                </div>
              </div>

              {/* Technical Specialties & Brands */}
              <div className="space-y-3 rounded-2xl border border-[#E6EFF6] bg-white p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-[#0077B6]">
                  Especialidades técnicas y marcas
                </p>

                {displayBikeTypes.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-[#4A5872]">
                      Tipos de bicicleta
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {displayBikeTypes.map((slug) => {
                        const label =
                          BIKE_TYPES.find((b) => b.slug === slug)?.label ?? slug;
                        return (
                          <span
                            key={slug}
                            className="rounded-full border border-[#ADE8F4] bg-[#F7FBFE] px-2.5 py-1 text-xs font-semibold text-[#023E8A]"
                          >
                            {label}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {displayBrakes.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-[#4A5872]">
                        Frenos
                      </p>
                      <p className="text-xs font-medium text-[#0B132B]">
                        {displayBrakes
                          .map((b) => BRAKE_LABELS[b] ?? b)
                          .join(" · ")}
                      </p>
                    </div>
                  )}

                  {displayDrivetrains.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-[#4A5872]">
                        Transmisión
                      </p>
                      <p className="text-xs font-medium text-[#0B132B]">
                        {displayDrivetrains
                          .map((d) => DRIVETRAIN_LABELS[d] ?? d)
                          .join(" · ")}
                      </p>
                    </div>
                  )}
                </div>

                {displayAuthorizedBrands.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-[#4A5872]">
                      Servicio técnico autorizado
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {displayAuthorizedBrands.map((brand) => (
                        <span
                          key={brand}
                          className="inline-flex items-center gap-1 rounded-full bg-[#CAF0F8] px-2.5 py-1 text-xs font-bold text-[#023E8A]"
                        >
                          <CheckCircle2
                            className="h-3 w-3 text-[#0077B6]"
                            aria-hidden="true"
                          />
                          {brand}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[#4A5872]">
                    Marcas que atiende
                  </p>
                  <p className="text-xs font-medium text-[#0B132B]">
                    {displayAllBrands
                      ? "Todas las marcas de bicicletas"
                      : displaySupportedBrands.length > 0
                        ? displaySupportedBrands.join(", ")
                        : "Consultar compatibilidad al reservar"}
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === "servicios" && (
            <div className="space-y-3">
              {loading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className="h-24 animate-pulse rounded-2xl border border-[#E6EFF6] bg-[#F7FBFE]"
                    />
                  ))}
                </div>
              ) : fetchError ? (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-900">
                  {fetchError}
                </div>
              ) : sortedServices.length === 0 ? (
                <div className="rounded-2xl border border-[#E6EFF6] bg-[#F7FBFE] p-6 text-center text-sm text-[#4A5872]">
                  Este taller no tiene otros servicios publicados por ahora.
                </div>
              ) : (
                sortedServices.map((svc) => {
                  const meta = SERVICES.find((s) => s.slug === svc.service_slug);
                  const serviceLabel =
                    svc.is_custom && svc.custom_label
                      ? svc.custom_label
                      : (meta?.label ?? svc.service_slug);
                  const serviceCategory = svc.is_custom
                    ? svc.custom_category || "Otros"
                    : (meta?.category ?? null);
                  const isCurrent = svc.service_slug === selectedServiceSlug;
                  return (
                    <div
                      key={svc.service_slug}
                      className={cn(
                        "rounded-2xl border p-4 transition-colors",
                        isCurrent
                          ? "border-[#0077B6] bg-[#F7FBFE]"
                          : "border-[#E6EFF6] bg-white"
                      )}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-bold text-[#023E8A] sm:text-base">
                              {serviceLabel}
                            </h3>
                            {svc.is_custom && (
                              <span className="rounded-full bg-[#CAF0F8] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#023E8A]">
                                Propio del taller
                              </span>
                            )}
                            {isCurrent && (
                              <span className="rounded-full bg-[#023E8A] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                                Servicio buscado
                              </span>
                            )}
                          </div>
                          {serviceCategory && (
                            <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0077B6]">
                              <Wrench className="h-3 w-3" aria-hidden="true" />
                              {serviceCategory} · Entrega: {svc.estimated_delivery}
                            </p>
                          )}
                        </div>

                        <div className="shrink-0 text-right">
                          <p className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[#023E8A]">
                            {formatClp(svc.price_clp)}
                          </p>
                          <p className="text-[10px] font-medium text-[#4A5872]">
                            IVA incl.
                          </p>
                        </div>
                      </div>

                      {svc.includes_description && (
                        <p className="mt-2 text-xs leading-relaxed text-[#4A5872]">
                          {svc.includes_description}
                        </p>
                      )}

                      <div className="mt-3 flex justify-end">
                        <Link
                          href={buildReserveHref(svc.service_slug)}
                          className={cn(
                            buttonVariants({
                              variant: isCurrent ? "primary" : "outline",
                              size: "sm",
                            }),
                            "px-4"
                          )}
                        >
                          Reservar este servicio
                        </Link>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {activeTab === "opiniones" && (
            <div className="space-y-5">
              {loading ? (
                <div className="space-y-3">
                  <div className="h-32 animate-pulse rounded-2xl border border-[#E6EFF6] bg-[#F7FBFE]" />
                  <div className="h-28 animate-pulse rounded-2xl border border-[#E6EFF6] bg-[#F7FBFE]" />
                </div>
              ) : fetchError ? (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-900">
                  {fetchError}
                </div>
              ) : (
                <>
                  {/* Global score + 5 criteria breakdown */}
                  <div className="rounded-2xl border border-[#ADE8F4]/80 bg-[#F7FBFE] p-4 sm:p-5">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-4">
                        <div className="text-center">
                          <p className="font-[family-name:var(--font-display)] text-4xl font-extrabold leading-none text-[#023E8A]">
                            {displayRating.toFixed(1)}
                          </p>
                          <div className="mt-1.5 flex items-center justify-center gap-0.5">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                className={cn(
                                  "h-3.5 w-3.5",
                                  star <= Math.round(displayRating)
                                    ? "fill-[#0077B6] text-[#0077B6]"
                                    : "text-[#ADE8F4]"
                                )}
                                aria-hidden="true"
                              />
                            ))}
                          </div>
                        </div>
                        <div className="space-y-1">
                          <p className="text-sm font-bold text-[#023E8A]">
                            {displayReviewCount}{" "}
                            {displayReviewCount === 1
                              ? "calificación verificada"
                              : "calificaciones verificadas"}
                          </p>
                          <p className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#0077B6]">
                            <CheckCircle2
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                            Solo ciclistas que retiraron su bici
                          </p>
                        </div>
                      </div>
                    </div>

                    {detail?.criteriaAverages && (
                      <div className="mt-4 space-y-2.5 border-t border-[#E6EFF6] pt-4">
                        {EVALUATION_DIMENSIONS.map((dim) => {
                          const score =
                            detail.criteriaAverages![
                              dim.key as keyof CriteriaAverages
                            ];
                          const pct = Math.min(
                            100,
                            Math.max(0, (score / 5) * 100)
                          );
                          return (
                            <div
                              key={dim.key}
                              className="grid grid-cols-[1fr_auto] items-center gap-3 text-xs"
                            >
                              <div className="space-y-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-semibold text-[#0B132B]">
                                    {dim.label}
                                  </span>
                                  <span className="font-bold text-[#023E8A]">
                                    {score.toFixed(1)}
                                  </span>
                                </div>
                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E6EFF6]">
                                  <div
                                    className="h-full rounded-full bg-[#0077B6]"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Reviews List */}
                  {sortedReviews.length === 0 ? (
                    <div className="space-y-2 rounded-2xl border border-[#E6EFF6] bg-white p-6 text-center">
                      <MessageSquareText
                        className="mx-auto h-7 w-7 text-[#0077B6]/70"
                        aria-hidden="true"
                      />
                      <p className="text-sm font-bold text-[#023E8A]">
                        Aún no hay opiniones escritas
                      </p>
                      <p className="text-xs text-[#4A5872]">
                        Cuando un ciclista retire su bicicleta podrá dejar su
                        evaluación verificada aquí.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-bold uppercase tracking-wide text-[#4A5872]">
                          Opiniones recientes
                        </p>
                        <div className="flex items-center gap-1.5">
                          {(
                            [
                              { key: "recent", label: "Más recientes" },
                              { key: "highest", label: "Mejor puntuadas" },
                              { key: "lowest", label: "Menor puntuadas" },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.key}
                              type="button"
                              onClick={() =>
                                setReviewSortState({
                                  slug: workshop.slug,
                                  sort: opt.key,
                                })
                              }
                              className={cn(
                                "cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors",
                                reviewSort === opt.key
                                  ? "bg-[#023E8A] text-white"
                                  : "bg-[#F7FBFE] text-[#4A5872] hover:bg-[#CAF0F8] hover:text-[#023E8A]"
                              )}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {sortedReviews.map((review) => (
                        <article
                          key={review.id}
                          className="space-y-2.5 rounded-2xl border border-[#E6EFF6] bg-white p-4"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-2.5">
                              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#CAF0F8] text-xs font-bold text-[#023E8A]">
                                {getInitials(review.reviewer_name)}
                              </span>
                              <div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <p className="text-sm font-bold text-[#0B132B]">
                                    {review.reviewer_name}
                                  </p>
                                  <span className="inline-flex items-center gap-0.5 rounded-full bg-[#F7FBFE] px-2 py-0.5 text-[10px] font-semibold text-[#0077B6]">
                                    <CheckCircle2
                                      className="h-2.5 w-2.5"
                                      aria-hidden="true"
                                    />
                                    Retiro verificado
                                  </span>
                                </div>
                                <p className="text-[11px] text-[#4A5872]">
                                  {formatReviewDate(review.created_at)}
                                </p>
                              </div>
                            </div>

                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#F7FBFE] px-2.5 py-1 text-xs font-bold text-[#023E8A]">
                              <Star
                                className="h-3.5 w-3.5 fill-[#0077B6] text-[#0077B6]"
                                aria-hidden="true"
                              />
                              {review.overall_rating.toFixed(1)}
                            </span>
                          </div>

                          {review.comment && (
                            <p className="text-sm leading-relaxed text-[#0B132B]">
                              {review.comment}
                            </p>
                          )}

                          <div className="flex flex-wrap gap-1.5 pt-0.5 text-[10px] font-medium text-[#4A5872]">
                            <span className="rounded-md bg-[#F7FBFE] px-2 py-0.5">
                              Puntualidad {review.punctuality}/5
                            </span>
                            <span className="rounded-md bg-[#F7FBFE] px-2 py-0.5">
                              Trabajo {review.work_quality}/5
                            </span>
                            <span className="rounded-md bg-[#F7FBFE] px-2 py-0.5">
                              Trato {review.kindness}/5
                            </span>
                            <span className="rounded-md bg-[#F7FBFE] px-2 py-0.5">
                              Confianza {review.trust}/5
                            </span>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Sticky Footer */}
        <DrawerFooter className="flex-col gap-2.5 bg-white">
          <div className="flex w-full items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[#4A5872]">
                {selectedServiceLabel} · IVA incl.
              </p>
              <p className="font-[family-name:var(--font-display)] text-xl font-extrabold text-[#023E8A]">
                {formatClp(workshop.priceClp)}
              </p>
            </div>

            <Link
              href={buildReserveHref(selectedServiceSlug)}
              className={cn(
                buttonVariants({ variant: "primary", size: "md" }),
                "shrink-0 px-6"
              )}
            >
              Reservar hora
            </Link>
          </div>

          {!isAuthenticated && (
            <Link
              href={welcomeRegisterHref}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#00B4D8]/50 bg-[#F7FBFE] px-3 py-2 text-xs font-bold text-[#023E8A] transition-colors hover:border-[#0077B6] hover:bg-[#CAF0F8]/60"
            >
              <Gift
                className="h-3.5 w-3.5 shrink-0 text-[#0077B6]"
                aria-hidden="true"
              />
              <span>¿Sin cuenta? Inscríbete y obtén 10% dcto</span>
            </Link>
          )}
        </DrawerFooter>
          </>
        )}
      </DrawerContent>
    </Drawer>
  );
}
