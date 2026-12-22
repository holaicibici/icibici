"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  Bike,
  Calendar,
  Clock,
  CreditCard,
  MapPin,
  ShieldCheck,
  Star,
  Tag,
  X,
} from "lucide-react";
import {
  BIKE_BRANDS,
  BIKE_TYPES,
  BRAKE_LABELS,
  COMMUNES,
  DRIVETRAIN_LABELS,
  formatClp,
} from "@/lib/catalog";
import { formatBookingDate, formatBookingTime } from "@/lib/bookings";
import {
  isValidChileanMobileDigits,
  isValidEmail,
  sanitizeChileanMobileDigits,
  suggestEmailCorrection,
} from "@/lib/auth/validation";
import { ChilePhoneInput } from "@/components/auth/ChilePhoneInput";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  createBookingAction,
  validateCouponAction,
  type BookingActionState,
  type CouponValidationResult,
} from "@/app/reservar/[slug]/actions";

export interface AvailableSlotOption {
  slot_date: string;
  slot_time: string;
  remaining_capacity: number;
  is_available: boolean;
}

export interface SavedBikeOption {
  id: number;
  nickname: string | null;
  brand: string;
  model: string | null;
  bike_type_slug: string;
  brake_type: string;
  drivetrain_type: string;
}

interface BookingFlowClientProps {
  workshop: {
    id: number;
    slug: string;
    name: string;
    communeSlug: string;
    address: string;
    ratingAvg: number;
    reviewCount: number;
    minAdvanceHours: number;
    supportedBikeTypes: string[];
    supportedBrakes: string[];
    supportedDrivetrains: string[];
  };
  service: {
    slug: string;
    label: string;
    priceClp: number;
    estimatedDelivery: string;
    includesDescription: string;
  };
  availableSlots: AvailableSlotOption[];
  isAuthenticated: boolean;
  initialProfile: {
    fullName: string;
    email: string;
    phone: string;
    preferredChannel: string;
  };
  savedBikes: SavedBikeOption[];
  initialBikeId: number | null;
  initialTipo: string;
  initialFrenos: string;
  initialTransmision: string;
  initialNotes?: string;
  maintenancePrefill?: {
    pendingCount: number;
    urgentCount: number;
    soonCount: number;
    singleLabel?: string;
  } | null;
  loginNextUrl: string;
  initialCoupon?: CouponValidationResult | null;
  initialCouponNotice?: string;
  mercadoPagoEnabled?: boolean;
}

function resolveBrandParts(brand: string): { choice: string; custom: string } {
  if (!brand) return { choice: "Specialized", custom: "" };
  const match = BIKE_BRANDS.find((b) => b !== "Otra" && b === brand);
  if (match) return { choice: match, custom: "" };
  return { choice: "Otra", custom: brand };
}

export function BookingFlowClient({
  workshop,
  service,
  availableSlots,
  isAuthenticated,
  initialProfile,
  savedBikes,
  initialBikeId,
  initialTipo,
  initialFrenos,
  initialTransmision,
  initialNotes = "",
  maintenancePrefill = null,
  loginNextUrl,
  initialCoupon = null,
  initialCouponNotice,
  mercadoPagoEnabled = false,
}: BookingFlowClientProps) {
  const openSlots = React.useMemo(
    () => availableSlots.filter((s) => s.is_available && s.remaining_capacity > 0),
    [availableSlots]
  );

  const groupedDates = React.useMemo(() => {
    const map = new Map<string, AvailableSlotOption[]>();
    for (const slot of openSlots) {
      const list = map.get(slot.slot_date) ?? [];
      list.push(slot);
      map.set(slot.slot_date, list);
    }
    return Array.from(map.entries()).map(([date, slots]) => ({ date, slots }));
  }, [openSlots]);

  const [selectedDate, setSelectedDate] = React.useState<string>(
    groupedDates[0]?.date ?? ""
  );
  const [selectedTime, setSelectedTime] = React.useState<string>(
    groupedDates[0]?.slots[0]?.slot_time ?? ""
  );

  // Pick initial saved bike if provided or first compatible saved bike
  const preselectedSavedBike = React.useMemo(() => {
    if (savedBikes.length === 0) return null;
    if (initialBikeId) {
      const exact = savedBikes.find((b) => b.id === initialBikeId);
      if (exact) return exact;
    }
    return (
      savedBikes.find((b) =>
        workshop.supportedBikeTypes.includes(b.bike_type_slug)
      ) ?? null
    );
  }, [savedBikes, initialBikeId, workshop.supportedBikeTypes]);

  const initialBrand = resolveBrandParts(preselectedSavedBike?.brand ?? "");
  const defaultCompatibleType =
    (initialTipo && workshop.supportedBikeTypes.includes(initialTipo)
      ? initialTipo
      : preselectedSavedBike &&
          workshop.supportedBikeTypes.includes(preselectedSavedBike.bike_type_slug)
        ? preselectedSavedBike.bike_type_slug
        : workshop.supportedBikeTypes[0]) ?? "urbana";

  const [selectedBikeId, setSelectedBikeId] = React.useState<string>(
    preselectedSavedBike ? String(preselectedSavedBike.id) : ""
  );
  const [brandChoice, setBrandChoice] = React.useState<string>(initialBrand.choice);
  const [brandCustom, setBrandCustom] = React.useState<string>(initialBrand.custom);
  const [bikeModel, setBikeModel] = React.useState<string>(
    preselectedSavedBike?.model ?? ""
  );
  const [bikeTypeSlug, setBikeTypeSlug] = React.useState<string>(
    defaultCompatibleType
  );
  const [bikeBrakeType, setBikeBrakeType] = React.useState<string>(
    initialFrenos || preselectedSavedBike?.brake_type || "no_se"
  );
  const [bikeDrivetrainType, setBikeDrivetrainType] = React.useState<string>(
    initialTransmision || preselectedSavedBike?.drivetrain_type || "no_se"
  );
  const [notes, setNotes] = React.useState<string>(initialNotes);

  const [customerName, setCustomerName] = React.useState<string>(
    initialProfile.fullName
  );
  const [customerEmail, setCustomerEmail] = React.useState<string>(
    initialProfile.email
  );
  const [emailTouched, setEmailTouched] = React.useState<boolean>(false);
  const [phoneDigits, setPhoneDigits] = React.useState<string>(() =>
    sanitizeChileanMobileDigits(initialProfile.phone)
  );
  const [phoneTouched, setPhoneTouched] = React.useState<boolean>(false);
  const [preferredChannel, setPreferredChannel] = React.useState<string>(
    initialProfile.preferredChannel || "email"
  );

  const emailSuggestion = React.useMemo(
    () => suggestEmailCorrection(customerEmail),
    [customerEmail]
  );
  const emailHasError =
    emailTouched && customerEmail.trim().length > 0 && !isValidEmail(customerEmail);
  const phoneHasError =
    phoneTouched && !isValidChileanMobileDigits(phoneDigits);
  const [paymentMethod, setPaymentMethod] = React.useState<"credito" | "debito">(
    "credito"
  );
  const [acceptTerms, setAcceptTerms] = React.useState<boolean>(false);

  const [state, setState] = React.useState<BookingActionState>({});
  const [isPending, startTransition] = React.useTransition();
  const [couponInput, setCouponInput] = React.useState(
    initialCoupon?.code ?? ""
  );
  const [appliedCoupon, setAppliedCoupon] =
    React.useState<CouponValidationResult | null>(initialCoupon);
  const [couponFeedback, setCouponFeedback] = React.useState<{
    error?: string;
    success?: string;
  }>(() =>
    initialCoupon
      ? { success: "Cupón de bienvenida aplicado automáticamente." }
      : initialCouponNotice
        ? { error: initialCouponNotice }
        : {}
  );
  const [isValidatingCoupon, startCouponTransition] = React.useTransition();

  const displayedPriceClp = appliedCoupon
    ? appliedCoupon.finalPriceClp
    : service.priceClp;

  function handleApplyCoupon() {
    const trimmed = couponInput.trim().toUpperCase();
    if (!trimmed) {
      setCouponFeedback({ error: "Ingresa un código de cupón." });
      return;
    }
    setCouponFeedback({});
    startCouponTransition(async () => {
      const result = await validateCouponAction({
        code: trimmed,
        workshopId: workshop.id,
        priceClp: service.priceClp,
      });
      if (!result.valid) {
        setAppliedCoupon(null);
        setCouponFeedback({ error: result.message });
        return;
      }
      setAppliedCoupon(result);
      setCouponInput(result.code);
      setCouponFeedback({ success: result.message });
    });
  }

  function handleRemoveCoupon() {
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponFeedback({});
  }

  const currentDateGroup = groupedDates.find((d) => d.date === selectedDate);
  const communeLabel =
    COMMUNES.find((c) => c.slug === workshop.communeSlug)?.label ??
    workshop.communeSlug;
  const bikeTypeLabel =
    BIKE_TYPES.find((t) => t.slug === bikeTypeSlug)?.label ?? bikeTypeSlug;

  const isSelectedBikeSupported = workshop.supportedBikeTypes.includes(bikeTypeSlug);

  function applySavedBike(bikeIdStr: string) {
    setSelectedBikeId(bikeIdStr);
    if (!bikeIdStr) return;
    const found = savedBikes.find((b) => String(b.id) === bikeIdStr);
    if (!found) return;
    const parts = resolveBrandParts(found.brand);
    setBrandChoice(parts.choice);
    setBrandCustom(parts.custom);
    setBikeModel(found.model ?? "");
    setBikeTypeSlug(found.bike_type_slug);
    setBikeBrakeType(found.brake_type);
    setBikeDrivetrainType(found.drivetrain_type);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await createBookingAction({}, formData);
      if (res?.error) {
        setState(res);
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <input type="hidden" name="workshop_id" value={String(workshop.id)} />
      <input type="hidden" name="service_slug" value={service.slug} />
      <input type="hidden" name="scheduled_date" value={selectedDate} />
      <input type="hidden" name="scheduled_time" value={selectedTime} />
      <input type="hidden" name="bike_id" value={selectedBikeId} />
      <input
        type="hidden"
        name="coupon_code"
        value={appliedCoupon?.code ?? ""}
      />

      {/* Left 8 cols: 3 clear steps */}
      <div className="space-y-6 lg:col-span-8">
        {state.error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-900"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
            <span>{state.error}</span>
          </div>
        )}

        {/* Step 1: Date & Time (P6) */}
        <section
          id="paso-fecha"
          className="rounded-3xl border border-[#ADE8F4] bg-white p-6 shadow-[0_10px_30px_rgba(2,62,138,0.05)] sm:p-8 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#0077B6]">
                Paso 1 de 3
              </p>
              <h2 className="text-xl font-bold text-[#023E8A]">
                Elige cuándo entregar tu bicicleta
              </h2>
            </div>
            <span className="text-xs text-[#4A5872]">
              Anticipación mínima: {workshop.minAdvanceHours} h
            </span>
          </div>

          <p className="text-sm text-[#4A5872]">
            La hora seleccionada corresponde al bloque de recepción en el taller. Plazo estimado de entrega: <strong className="text-[#023E8A]">{service.estimatedDelivery}</strong>.
          </p>

          {groupedDates.length === 0 ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
              Este taller no tiene bloques disponibles en los próximos 14 días. Vuelve al listado para elegir otro taller cercano.
            </div>
          ) : (
            <div className="space-y-5">
              <div>
                <p className="mb-2.5 text-xs font-bold uppercase tracking-wide text-[#023E8A]">
                  Días disponibles
                </p>
                <div className="flex flex-wrap gap-2">
                  {groupedDates.slice(0, 8).map((group) => {
                    const isActive = group.date === selectedDate;
                    return (
                      <button
                        key={group.date}
                        type="button"
                        onClick={() => {
                          setSelectedDate(group.date);
                          setSelectedTime(group.slots[0]?.slot_time ?? "");
                        }}
                        className={cn(
                          "min-h-[44px] rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer sm:text-sm",
                          isActive
                            ? "border-[#023E8A] bg-[#023E8A] text-white"
                            : "border-[#ADE8F4] bg-[#F7FBFE] text-[#023E8A] hover:border-[#0077B6]"
                        )}
                      >
                        {formatBookingDate(group.date)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {currentDateGroup && (
                <div>
                  <p className="mb-2.5 text-xs font-bold uppercase tracking-wide text-[#023E8A]">
                    Horarios de recepción
                  </p>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {currentDateGroup.slots.map((slot) => {
                      const isPicked = slot.slot_time === selectedTime;
                      return (
                        <button
                          key={slot.slot_time}
                          type="button"
                          onClick={() => setSelectedTime(slot.slot_time)}
                          className={cn(
                            "flex min-h-[52px] flex-col items-center justify-center rounded-xl border px-3 py-2 text-center transition-colors cursor-pointer",
                            isPicked
                              ? "border-[#023E8A] bg-[#CAF0F8]/70 text-[#023E8A] ring-2 ring-[#023E8A]"
                              : "border-[#ADE8F4] bg-white text-[#0B132B] hover:border-[#0077B6]"
                          )}
                        >
                          <span className="text-sm font-bold">
                            {formatBookingTime(slot.slot_time)}
                          </span>
                          <span className="text-[11px] text-[#4A5872]">
                            {slot.remaining_capacity}{" "}
                            {slot.remaining_capacity === 1 ? "cupo" : "cupos"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Step 2: Bike & Contact info (P4 + M1) */}
        <section
          id="paso-datos"
          className="rounded-3xl border border-[#ADE8F4] bg-white p-6 shadow-[0_10px_30px_rgba(2,62,138,0.05)] sm:p-8 space-y-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#0077B6]">
                Paso 2 de 3
              </p>
              <h2 className="text-xl font-bold text-[#023E8A]">
                Tu bicicleta y datos de contacto
              </h2>
            </div>

            {!isAuthenticated && (
              <Link
                href={`/ingresar?next=${encodeURIComponent(loginNextUrl)}`}
                className="text-xs font-bold text-[#0077B6] hover:text-[#023E8A] underline"
              >
                ¿Ya tienes cuenta? Ingresa para usar tus bicis guardadas
              </Link>
            )}
          </div>

          {isAuthenticated && savedBikes.length > 0 && (
            <div className="space-y-2.5 rounded-2xl border border-[#E6EFF6] bg-[#F7FBFE] p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-[#023E8A]">
                Usar una bicicleta guardada
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {savedBikes.map((bike) => {
                  const chosen = selectedBikeId === String(bike.id);
                  const compatible = workshop.supportedBikeTypes.includes(
                    bike.bike_type_slug
                  );
                  return (
                    <button
                      key={bike.id}
                      type="button"
                      onClick={() => applySavedBike(String(bike.id))}
                      className={cn(
                        "flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition-colors cursor-pointer",
                        chosen
                          ? "border-[#023E8A] bg-white ring-2 ring-[#023E8A]"
                          : "border-[#ADE8F4] bg-white hover:border-[#0077B6]"
                      )}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#023E8A]">
                          {bike.nickname
                            ? `${bike.nickname} (${bike.brand})`
                            : `${bike.brand}${bike.model ? ` ${bike.model}` : ""}`}
                        </p>
                        <p className="text-xs text-[#4A5872]">
                          {BIKE_TYPES.find((t) => t.slug === bike.bike_type_slug)?.label ??
                            bike.bike_type_slug}
                          {!compatible && " · No atendida por este taller"}
                        </p>
                      </div>
                      <Bike className="h-4 w-4 shrink-0 text-[#0077B6]" aria-hidden="true" />
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => applySavedBike("")}
                  className={cn(
                    "flex items-center justify-center rounded-xl border p-3 text-xs font-bold transition-colors cursor-pointer",
                    selectedBikeId === ""
                      ? "border-[#023E8A] bg-white text-[#023E8A] ring-2 ring-[#023E8A]"
                      : "border-dashed border-[#ADE8F4] bg-white/60 text-[#4A5872] hover:border-[#0077B6]"
                  )}
                >
                  + Ingresar otra bicicleta
                </button>
              </div>
            </div>
          )}

          {/* Bike technical fields */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#023E8A]">
              Datos de la bicicleta
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="book-brand"
                  className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                >
                  Marca *
                </label>
                <select
                  id="book-brand"
                  name="bike_brand_choice"
                  value={brandChoice}
                  onChange={(e) => setBrandChoice(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-sm text-[#0B132B]"
                >
                  {BIKE_BRANDS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              {brandChoice === "Otra" ? (
                <div className="space-y-1.5">
                  <label
                    htmlFor="book-brand-custom"
                    className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                  >
                    ¿Qué marca es? *
                  </label>
                  <input
                    id="book-brand-custom"
                    name="bike_brand_custom"
                    type="text"
                    required
                    value={brandCustom}
                    onChange={(e) => setBrandCustom(e.target.value)}
                    placeholder="Ej: Bianchi, Kona, Marin"
                    className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 text-sm text-[#0B132B]"
                  />
                </div>
              ) : (
                <div className="space-y-1.5">
                  <label
                    htmlFor="book-model"
                    className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                  >
                    Modelo (opcional)
                  </label>
                  <input
                    id="book-model"
                    name="bike_model"
                    type="text"
                    value={bikeModel}
                    onChange={(e) => setBikeModel(e.target.value)}
                    placeholder="Ej: Allez, FX 3, Talon"
                    className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 text-sm text-[#0B132B]"
                  />
                </div>
              )}
            </div>

            {brandChoice === "Otra" && (
              <div className="space-y-1.5">
                <label
                  htmlFor="book-model-alt"
                  className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                >
                  Modelo (opcional)
                </label>
                <input
                  id="book-model-alt"
                  name="bike_model"
                  type="text"
                  value={bikeModel}
                  onChange={(e) => setBikeModel(e.target.value)}
                  placeholder="Ej: Oltre, C-Sport"
                  className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 text-sm text-[#0B132B]"
                />
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="book-type"
                  className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                >
                  Tipo de bicicleta *
                </label>
                <select
                  id="book-type"
                  name="bike_type_slug"
                  required
                  value={bikeTypeSlug}
                  onChange={(e) => setBikeTypeSlug(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-sm text-[#0B132B]"
                >
                  {BIKE_TYPES.map((t) => (
                    <option key={t.slug} value={t.slug}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="book-brakes"
                  className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                >
                  Frenos
                </label>
                <select
                  id="book-brakes"
                  name="bike_brake_type"
                  value={bikeBrakeType}
                  onChange={(e) => setBikeBrakeType(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-sm text-[#0B132B]"
                >
                  <option value="mecanico">Mecánicos</option>
                  <option value="hidraulico">Hidráulicos</option>
                  <option value="no_se">No sé</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="book-drivetrain"
                  className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                >
                  Transmisión
                </label>
                <select
                  id="book-drivetrain"
                  name="bike_drivetrain_type"
                  value={bikeDrivetrainType}
                  onChange={(e) => setBikeDrivetrainType(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-sm text-[#0B132B]"
                >
                  <option value="mecanica">Mecánica</option>
                  <option value="electronica">Electrónica</option>
                  <option value="no_se">No sé</option>
                </select>
              </div>
            </div>

            {!isSelectedBikeSupported && (
              <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
                Este taller no atiende bicicletas tipo <strong>{bikeTypeLabel}</strong>. Elige otro tipo compatible o selecciona otro taller.
              </p>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="book-notes"
                className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
              >
                Comentario para el mecánico (opcional)
              </label>
              {maintenancePrefill && maintenancePrefill.pendingCount > 0 && (
                <p className="rounded-xl border border-[#0077B6]/30 bg-[#EAF7FC]/80 px-3 py-2 text-xs font-medium text-[#023E8A]">
                  Precargado desde tu pauta (
                  {maintenancePrefill.singleLabel
                    ? maintenancePrefill.singleLabel
                    : `${maintenancePrefill.pendingCount} ${
                        maintenancePrefill.pendingCount === 1
                          ? "pieza pendiente"
                          : "piezas pendientes"
                      }`}
                  ). Puedes editar este texto antes de confirmar.
                </p>
              )}
              <textarea
                id="book-notes"
                name="notes"
                rows={initialNotes ? 4 : 2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ej: Suena un roce en el freno delantero al bajar."
                className="w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] p-3 text-sm text-[#0B132B]"
              />
            </div>
          </div>

          {/* Customer contact fields */}
          <div className="space-y-4 border-t border-[#E6EFF6] pt-5">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#023E8A]">
              Datos de contacto para confirmaciones y retiro QR
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="book-name"
                  className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                >
                  Nombre completo *
                </label>
                <input
                  id="book-name"
                  name="customer_name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Tu nombre y apellido"
                  className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 text-sm text-[#0B132B]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="book-email"
                  className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                >
                  Correo electrónico *
                </label>
                <input
                  id="book-email"
                  name="customer_email"
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  onBlur={() => setEmailTouched(true)}
                  aria-invalid={emailHasError || undefined}
                  placeholder="tu@correo.cl"
                  className={cn(
                    "h-12 w-full rounded-xl border px-3.5 text-sm text-[#0B132B] focus:outline-none focus:ring-4",
                    emailHasError
                      ? "border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-200/60"
                      : "border-[#ADE8F4] bg-[#F7FBFE] focus:border-[#0077B6] focus:bg-white focus:ring-[#00B4D8]/20"
                  )}
                />
                {emailHasError && (
                  <p className="text-xs font-medium text-rose-700">
                    Revisa el formato de tu correo para recibir tu código QR.
                  </p>
                )}
                {emailSuggestion && (
                  <p className="text-xs text-[#4A5872]">
                    ¿Quisiste decir{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setCustomerEmail(emailSuggestion);
                        setEmailTouched(true);
                      }}
                      className="font-bold text-[#0077B6] underline hover:text-[#023E8A] cursor-pointer"
                    >
                      {emailSuggestion}
                    </button>
                    ?
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="book-phone"
                  className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                >
                  Teléfono móvil (WhatsApp) *
                </label>
                <ChilePhoneInput
                  id="book-phone"
                  name="customer_phone"
                  digits={phoneDigits}
                  onDigitsChange={setPhoneDigits}
                  onBlur={() => setPhoneTouched(true)}
                  hasError={phoneHasError}
                />
                {phoneHasError && (
                  <p className="text-xs font-medium text-rose-700">
                    Ingresa los 9 dígitos de tu celular (ej. 9 1234 5678).
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="book-channel"
                  className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                >
                  Aviso cuando esté lista
                </label>
                <select
                  id="book-channel"
                  name="preferred_notification_channel"
                  value={preferredChannel}
                  onChange={(e) => setPreferredChannel(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-sm text-[#0B132B]"
                >
                  <option value="email">Correo electrónico</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="both">Correo y WhatsApp</option>
                </select>
              </div>
            </div>
          </div>
        </section>

        {/* Step 3: Check-in, Payment & Terms (P7 + P8 + M2 + Q6) */}
        <section
          id="paso-pago"
          className="rounded-3xl border border-[#ADE8F4] bg-white p-6 shadow-[0_10px_30px_rgba(2,62,138,0.05)] sm:p-8 space-y-5"
        >
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#0077B6]">
              Paso 3 de 3
            </p>
            <h2 className="text-xl font-bold text-[#023E8A]">
              Medio de pago y condiciones
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {(
              [
                { value: "credito", label: "Tarjeta de crédito" },
                { value: "debito", label: "Tarjeta de débito (Redcompra / Webpay)" },
              ] as const
            ).map((opt) => {
              const selected = paymentMethod === opt.value;
              return (
                <label
                  key={opt.value}
                  className={cn(
                    "flex min-h-[52px] cursor-pointer items-center gap-3 rounded-2xl border p-4 text-sm font-semibold transition-colors",
                    selected
                      ? "border-[#023E8A] bg-[#CAF0F8]/40 text-[#023E8A]"
                      : "border-[#ADE8F4] bg-[#F7FBFE] text-[#0B132B]"
                  )}
                >
                  <input
                    type="radio"
                    name="payment_method"
                    value={opt.value}
                    checked={selected}
                    onChange={() => setPaymentMethod(opt.value)}
                    className="h-4 w-4 accent-[#023E8A]"
                  />
                  <CreditCard className="h-4 w-4 text-[#0077B6]" aria-hidden="true" />
                  <span>{opt.label}</span>
                </label>
              );
            })}
          </div>

          <div className="rounded-2xl border border-[#E6EFF6] bg-[#F7FBFE] p-4 text-xs leading-relaxed text-[#4A5872] space-y-1.5">
            <p className="font-bold text-[#023E8A]">
              Condiciones del servicio y cancelación
            </p>
            <p>
              • Puedes <strong>reagendar una vez sin costo</strong> o cancelar con{" "}
              <strong>reembolso del 100%</strong> hasta 24 horas antes de tu hora.
            </p>
            <p>
              • Cancelaciones con menos de 24 horas tienen retención del 50%. Si el taller cancela, la devolución es 100%.
            </p>
            <p>
              • Cualquier repuesto o trabajo adicional detectado en la revisión requiere tu{" "}
              <strong>aprobación previa</strong> y se paga directamente al retirar en el taller.
            </p>
            <p className="font-semibold text-[#0077B6]">
              {mercadoPagoEnabled && displayedPriceClp > 0
                ? "Pago seguro en línea vía Mercado Pago Split directo: tu reserva se confirma automáticamente al aprobarse el pago."
                : "Modo de reserva sin cobro en tarjeta: la hora se confirma de inmediato y puedes gestionar o cancelar desde tu enlace."}
            </p>
          </div>

          <label className="flex items-start gap-2.5 text-xs leading-relaxed text-[#4A5872] cursor-pointer">
            <input
              type="checkbox"
              name="accept_terms"
              checked={acceptTerms}
              onChange={(e) => setAcceptTerms(e.target.checked)}
              required
              className="mt-0.5 h-4 w-4 rounded border-[#ADE8F4] accent-[#023E8A]"
            />
            <span>
              Acepto los{" "}
              <Link
                href="/terminos"
                target="_blank"
                className="font-semibold text-[#0077B6] underline hover:text-[#023E8A]"
              >
                Términos y condiciones y política de cancelación
              </Link>{" "}
              de icibici.
            </span>
          </label>

          <Button
            type="submit"
            size="lg"
            disabled={isPending || groupedDates.length === 0 || !isSelectedBikeSupported}
            className="w-full sm:w-auto px-8"
          >
            {isPending
              ? mercadoPagoEnabled && displayedPriceClp > 0
                ? "Redirigiendo a Mercado Pago..."
                : "Confirmando reserva..."
              : mercadoPagoEnabled && displayedPriceClp > 0
                ? "Ir a pagar con Mercado Pago"
                : "Confirmar reserva"}
          </Button>
        </section>
      </div>

      {/* Right 4 cols: Sticky Check-in Summary (P7) */}
      <aside className="lg:col-span-4">
        <div className="sticky top-24 rounded-3xl border border-[#ADE8F4] bg-white p-6 shadow-[0_14px_40px_rgba(2,62,138,0.08)] space-y-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-[#023E8A]">{workshop.name}</h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#CAF0F8] px-2.5 py-0.5 text-xs font-bold text-[#023E8A]">
                <Star className="h-3 w-3 fill-[#0077B6] text-[#0077B6]" aria-hidden="true" />
                {workshop.ratingAvg.toFixed(1)}
              </span>
            </div>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-[#4A5872]">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0077B6]" aria-hidden="true" />
              {workshop.address} · {communeLabel}
            </p>
          </div>

          <div className="space-y-3 border-y border-[#E6EFF6] py-4 text-sm">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[#4A5872]">Servicio</p>
                <p className="font-bold text-[#023E8A]">{service.label}</p>
                <p className="mt-0.5 flex items-center gap-1 text-xs text-[#4A5872]">
                  <Clock className="h-3.5 w-3.5 text-[#0077B6]" aria-hidden="true" />
                  Entrega estimada: {service.estimatedDelivery}
                </p>
              </div>
              <p className="font-bold text-[#023E8A]">
                {formatClp(service.priceClp)}
              </p>
            </div>

            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[#4A5872]">Fecha y recepción</p>
                <p className="flex items-center gap-1.5 font-semibold text-[#0B132B]">
                  <Calendar className="h-3.5 w-3.5 text-[#0077B6]" aria-hidden="true" />
                  {selectedDate && selectedTime
                    ? `${formatBookingDate(selectedDate)} · ${formatBookingTime(selectedTime)}`
                    : "Por seleccionar"}
                </p>
              </div>
              <a
                href="#paso-fecha"
                className="text-xs font-semibold text-[#0077B6] hover:underline"
              >
                Editar
              </a>
            </div>

            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[#4A5872]">Tu bicicleta</p>
                <p className="font-semibold text-[#0B132B]">
                  {brandChoice === "Otra"
                    ? brandCustom || "Bicicleta"
                    : brandChoice}{" "}
                  {bikeModel ? `${bikeModel} · ` : "· "}
                  {bikeTypeLabel}
                </p>
                <p className="text-xs text-[#4A5872]">
                  Frenos: {BRAKE_LABELS[bikeBrakeType] ?? bikeBrakeType} · Transmisión:{" "}
                  {DRIVETRAIN_LABELS[bikeDrivetrainType] ?? bikeDrivetrainType}
                </p>
              </div>
              <a
                href="#paso-datos"
                className="text-xs font-semibold text-[#0077B6] hover:underline"
              >
                Editar
              </a>
            </div>
          </div>

          <div className="space-y-3 border-b border-[#E6EFF6] pb-4">
            <p className="text-xs font-bold uppercase tracking-wide text-[#023E8A]">
              ¿Tienes un cupón de descuento?
            </p>
            {appliedCoupon ? (
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-900">
                <span className="inline-flex items-center gap-1.5">
                  <Tag className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                  {appliedCoupon.code} (-{formatClp(appliedCoupon.discountClp)})
                </span>
                <button
                  type="button"
                  onClick={handleRemoveCoupon}
                  aria-label="Quitar cupón"
                  className="inline-flex items-center gap-1 text-emerald-800 hover:text-emerald-950 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Quitar
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Ej: PEDAL20"
                  aria-label="Código de cupón"
                  className="h-10 min-w-0 flex-1 rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-xs font-semibold uppercase text-[#0B132B]"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isValidatingCoupon}
                  onClick={handleApplyCoupon}
                >
                  {isValidatingCoupon ? "..." : "Aplicar"}
                </Button>
              </div>
            )}
            {couponFeedback.error && (
              <p className="text-xs font-medium text-rose-700">
                {couponFeedback.error}
              </p>
            )}
            {couponFeedback.success && (
              <p className="text-xs font-medium text-emerald-700">
                {couponFeedback.success}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            {appliedCoupon && (
              <div className="flex items-center justify-between text-xs text-[#4A5872]">
                <span>Descuento ({appliedCoupon.code})</span>
                <span className="font-semibold text-emerald-700 tabular-nums">
                  -{formatClp(appliedCoupon.discountClp)}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-[#4A5872]">
                Total fijo (IVA incl.)
              </span>
              <span className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[#023E8A] tabular-nums">
                {formatClp(displayedPriceClp)}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-2xl bg-[#F7FBFE] p-3.5 text-xs text-[#4A5872]">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-[#0077B6]"
              aria-hidden="true"
            />
            <span>
              Al confirmar recibirás tu código QR único para validar el retiro en el taller.
            </span>
          </div>
        </div>
      </aside>
    </form>
  );
}
