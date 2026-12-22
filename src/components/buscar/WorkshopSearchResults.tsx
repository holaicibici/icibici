"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Gift,
  MapPin,
  MessageSquareText,
  Star,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import {
  WorkshopDetailDrawer,
  type WorkshopDrawerTab,
} from "@/components/buscar/WorkshopDetailDrawer";
import { COMMUNES, formatClp } from "@/lib/catalog";
import { buildWelcomeRegisterHref } from "@/lib/coupons";
import { formatBookingDate, formatBookingTime } from "@/lib/bookings";
import {
  getWorkshopOpenStatus,
  type WeeklyOpeningHours,
} from "@/lib/opening-hours";
import { cn } from "@/lib/utils";

export interface WorkshopSearchCardItem {
  id: number;
  slug: string;
  name: string;
  commune_slug: string;
  address: string;
  description: string | null;
  photo_path: string | null;
  openingHours: WeeklyOpeningHours;
  supported_bike_types: string[];
  supported_brakes: string[];
  supported_drivetrains: string[];
  allBrands: boolean;
  supportedBrands: string[];
  authorized_brands: string[];
  rating_avg: number;
  review_count: number;
  isFeatured: boolean;
  priceClp: number;
  estimatedDelivery: string;
  includesDescription: string;
  nextSlotDate: string | null;
  nextSlotTime: string | null;
}

interface WorkshopSearchResultsProps {
  workshops: WorkshopSearchCardItem[];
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
  initialOpenSlug?: string;
  initialTab?: string;
  isAuthenticated: boolean;
}

function normalizeTab(tab?: string): WorkshopDrawerTab {
  if (tab === "servicios" || tab === "opiniones") {
    return tab;
  }
  return "resumen";
}

export function WorkshopSearchResults({
  workshops,
  selectedServiceSlug,
  selectedServiceLabel,
  filterParams,
  initialOpenSlug,
  initialTab,
  isAuthenticated,
}: WorkshopSearchResultsProps) {
  const matchedInitialSlug =
    initialOpenSlug && workshops.some((w) => w.slug === initialOpenSlug)
      ? initialOpenSlug
      : null;

  const [selectedSlug, setSelectedSlug] = React.useState<string | null>(
    matchedInitialSlug
  );
  const [isDrawerOpen, setIsDrawerOpen] = React.useState<boolean>(
    Boolean(matchedInitialSlug)
  );
  const [activeTab, setActiveTab] = React.useState<WorkshopDrawerTab>(
    normalizeTab(initialTab)
  );

  const syncUrlParams = React.useCallback(
    (slug: string | null, tab: WorkshopDrawerTab) => {
      if (typeof window === "undefined") return;
      const url = new URL(window.location.href);
      const isAccountRoute = url.pathname.startsWith("/mi-cuenta");
      if (slug) {
        url.searchParams.set("taller", slug);
        if (!isAccountRoute) {
          if (tab !== "resumen") {
            url.searchParams.set("tab", tab);
          } else {
            url.searchParams.delete("tab");
          }
        }
      } else {
        url.searchParams.delete("taller");
        if (!isAccountRoute) {
          url.searchParams.delete("tab");
        }
      }
      window.history.replaceState(null, "", url.pathname + url.search);
    },
    []
  );

  function openWorkshop(slug: string, tab: WorkshopDrawerTab = "resumen") {
    setSelectedSlug(slug);
    setActiveTab(tab);
    setIsDrawerOpen(true);
    syncUrlParams(slug, tab);
  }

  function handleOpenChange(open: boolean) {
    setIsDrawerOpen(open);
    if (!open) {
      syncUrlParams(null, "resumen");
    }
  }

  function handleTabChange(nextTab: WorkshopDrawerTab) {
    setActiveTab(nextTab);
    if (selectedSlug) {
      syncUrlParams(selectedSlug, nextTab);
    }
  }

  const selectedWorkshop =
    workshops.find((w) => w.slug === selectedSlug) ?? null;

  return (
    <>
      <div className="space-y-4">
        <p className="text-xs font-semibold text-[#4A5872]">
          {workshops.length}{" "}
          {workshops.length === 1
            ? "taller compatible encontrado"
            : "talleres compatibles encontrados"}
        </p>

        {workshops.map((workshop) => {
          const reserveParams = new URLSearchParams();
          reserveParams.set("servicio", selectedServiceSlug);
          if (filterParams.tipo) reserveParams.set("tipo", filterParams.tipo);
          if (filterParams.frenos) {
            reserveParams.set("frenos", filterParams.frenos);
          }
          if (filterParams.transmision) {
            reserveParams.set("transmision", filterParams.transmision);
          }
          if (filterParams.bici) reserveParams.set("bici", filterParams.bici);
          if (filterParams.pauta === "1") {
            reserveParams.set("pauta", "1");
            if (filterParams.pieza) {
              reserveParams.set("pieza", filterParams.pieza);
            }
          }

          const communeLabel =
            COMMUNES.find((c) => c.slug === workshop.commune_slug)?.label ??
            workshop.commune_slug;
          const openStatus = getWorkshopOpenStatus(workshop.openingHours);

          return (
            <article
              key={workshop.id}
              className="flex flex-col justify-between gap-6 overflow-hidden rounded-3xl border border-[#ADE8F4] bg-white p-5 shadow-[0_8px_24px_rgba(2,62,138,0.05)] transition-shadow hover:shadow-[0_12px_32px_rgba(2,62,138,0.09)] sm:p-6 lg:flex-row lg:items-center"
            >
              <div className="flex flex-1 flex-col gap-5 sm:flex-row sm:items-start">
                <button
                  type="button"
                  onClick={() => openWorkshop(workshop.slug, "resumen")}
                  aria-label={`Ver detalles de ${workshop.name}`}
                  className="group relative h-44 w-full shrink-0 cursor-pointer overflow-hidden rounded-2xl bg-[#CAF0F8] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0077B6] sm:h-36 sm:w-44"
                >
                  <Image
                    src={workshop.photo_path || "/images/eval-puntualidad.jpg"}
                    alt={workshop.name}
                    fill
                    sizes="(max-width: 640px) 100vw, 176px"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </button>

                <div className="min-w-0 flex-1 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-xl font-bold text-[#023E8A]">
                      <button
                        type="button"
                        onClick={() => openWorkshop(workshop.slug, "resumen")}
                        className="cursor-pointer text-left transition-colors hover:text-[#0077B6] hover:underline"
                      >
                        {workshop.name}
                      </button>
                    </h2>

                    {workshop.isFeatured && (
                      <span className="inline-flex items-center rounded-full bg-[#023E8A] px-2.5 py-0.5 text-[11px] font-bold text-white">
                        Destacado
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => openWorkshop(workshop.slug, "opiniones")}
                      aria-label={`Ver ${workshop.review_count} opiniones de ${workshop.name}`}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#CAF0F8] px-2.5 py-0.5 text-xs font-bold text-[#023E8A] transition-colors hover:bg-[#ADE8F4]"
                    >
                      <Star
                        className="h-3.5 w-3.5 fill-[#0077B6] text-[#0077B6]"
                        aria-hidden="true"
                      />
                      {workshop.rating_avg.toFixed(1)} ({workshop.review_count})
                    </button>
                  </div>

                  <p className="flex items-center gap-1.5 text-sm text-[#4A5872]">
                    <MapPin
                      className="h-4 w-4 shrink-0 text-[#0077B6]"
                      aria-hidden="true"
                    />
                    <span>
                      {workshop.address} · {communeLabel}
                    </span>
                  </p>

                  {workshop.includesDescription && (
                    <p className="text-sm leading-relaxed text-[#0B132B]">
                      {workshop.includesDescription}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 pt-1 text-xs text-[#4A5872]">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 font-semibold",
                        openStatus.isOpen ? "text-emerald-700" : "text-[#4A5872]"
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

                    <span aria-hidden="true" className="text-[#ADE8F4]">
                      ·
                    </span>

                    <span className="inline-flex items-center gap-1 font-medium text-[#0B132B]">
                      <Clock
                        className="h-3.5 w-3.5 text-[#0077B6]"
                        aria-hidden="true"
                      />
                      Entrega: {workshop.estimatedDelivery}
                    </span>

                    <span aria-hidden="true" className="text-[#ADE8F4]">
                      ·
                    </span>

                    <span className="inline-flex items-center gap-1 font-medium text-[#0B132B]">
                      <Calendar
                        className="h-3.5 w-3.5 text-[#0077B6]"
                        aria-hidden="true"
                      />
                      {workshop.nextSlotDate && workshop.nextSlotTime
                        ? `Próxima hora: ${formatBookingDate(workshop.nextSlotDate)} ${formatBookingTime(workshop.nextSlotTime)}`
                        : "Sin horas próximas"}
                    </span>

                    {workshop.authorized_brands.length > 0 && (
                      <>
                        <span aria-hidden="true" className="text-[#ADE8F4]">
                          ·
                        </span>
                        <span className="inline-flex items-center gap-1 font-medium text-[#0B132B]">
                          <CheckCircle2
                            className="h-3.5 w-3.5 text-[#0077B6]"
                            aria-hidden="true"
                          />
                          Autorizado: {workshop.authorized_brands.join(", ")}
                        </span>
                      </>
                    )}
                  </div>

                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => openWorkshop(workshop.slug, "resumen")}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#0077B6]/35 bg-white px-4 py-2 text-xs font-bold text-[#023E8A] shadow-[0_2px_8px_rgba(2,62,138,0.06)] transition-colors hover:border-[#0077B6] hover:bg-[#F7FBFE]"
                    >
                      <MessageSquareText
                        className="h-3.5 w-3.5 shrink-0 text-[#0077B6]"
                        aria-hidden="true"
                      />
                      <span>Ver taller y opiniones</span>
                      <ChevronRight
                        className="h-3.5 w-3.5 shrink-0 text-[#0077B6]"
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-3 border-t border-[#E6EFF6] pt-4 sm:flex-row sm:items-center sm:justify-between lg:w-60 lg:shrink-0 lg:flex-col lg:items-end lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                <div className="lg:text-right">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#4A5872]">
                    Precio fijo IVA incl.
                  </p>
                  <p className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[#023E8A]">
                    {formatClp(workshop.priceClp)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 lg:w-full lg:flex-col lg:items-stretch">
                  <Link
                    href={`/reservar/${workshop.slug}?${reserveParams.toString()}`}
                    className={cn(
                      buttonVariants({ variant: "primary", size: "md" }),
                      "px-5 text-center"
                    )}
                  >
                    Reservar hora
                  </Link>
                  {!isAuthenticated && (
                    <Link
                      href={buildWelcomeRegisterHref(workshop.slug, reserveParams)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#00B4D8]/55 bg-[#CAF0F8]/55 px-3.5 py-2 text-center text-xs font-bold text-[#023E8A] transition-colors hover:border-[#0077B6] hover:bg-[#CAF0F8]"
                    >
                      <Gift
                        className="h-3.5 w-3.5 shrink-0 text-[#0077B6]"
                        aria-hidden="true"
                      />
                      <span>Inscríbete y obtén 10% dcto</span>
                    </Link>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <WorkshopDetailDrawer
        workshop={selectedWorkshop}
        open={isDrawerOpen && Boolean(selectedWorkshop)}
        activeTab={activeTab}
        onTabChange={handleTabChange}
        onOpenChange={handleOpenChange}
        selectedServiceSlug={selectedServiceSlug}
        selectedServiceLabel={selectedServiceLabel}
        filterParams={filterParams}
        isAuthenticated={isAuthenticated}
      />
    </>
  );
}
