"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import {
  BIKE_BRANDS,
  BIKE_TYPES,
  COMMUNES,
  SERVICES,
  formatClp,
} from "@/lib/catalog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { registerWorkshopAction } from "@/app/talleres/inscribir/actions";

interface WorkshopOnboardingFormProps {
  isSignedIn: boolean;
  userEmail: string;
  initialOwnerName: string;
  initialPhone: string;
}

const PHOTO_PRESETS = [
  { label: "Fachada luminosa", path: "/images/eval-puntualidad.jpg" },
  { label: "Banco de taller", path: "/images/eval-respuesta.jpg" },
  { label: "Mecánica de ruta", path: "/images/eval-trabajo.jpg" },
  { label: "Centrado de ruedas", path: "/images/eval-confianza.jpg" },
];

export function WorkshopOnboardingForm({
  isSignedIn,
  userEmail,
  initialOwnerName,
  initialPhone,
}: WorkshopOnboardingFormProps) {
  // T2 Data
  const [name, setName] = React.useState("");
  const [communeSlug, setCommuneSlug] = React.useState("providencia");
  const [address, setAddress] = React.useState("");
  const [phone, setPhone] = React.useState(initialPhone);
  const [description, setDescription] = React.useState("");
  const [photoPath, setPhotoPath] = React.useState("/images/eval-puntualidad.jpg");

  // Account credentials if guest
  const [ownerName, setOwnerName] = React.useState(initialOwnerName);
  const [email, setEmail] = React.useState(userEmail);
  const [password, setPassword] = React.useState("");

  // T4 Capabilities
  const [bikeTypes, setBikeTypes] = React.useState<string[]>(["urbana", "ruta"]);
  const [brakes, setBrakes] = React.useState<string[]>(["mecanico", "hidraulico"]);
  const [drivetrains, setDrivetrains] = React.useState<string[]>(["mecanica"]);
  const [allBrands, setAllBrands] = React.useState(true);
  const [supportedBrands, setSupportedBrands] = React.useState<string[]>([]);
  const [authorizedBrands, setAuthorizedBrands] = React.useState<string[]>([]);

  // T3 Services map
  const [serviceConfigs, setServiceConfigs] = React.useState<
    Record<
      string,
      { enabled: boolean; price: string; delivery: string; includes: string }
    >
  >(() => {
    const initial: Record<
      string,
      { enabled: boolean; price: string; delivery: string; includes: string }
    > = {};
    for (const s of SERVICES) {
      initial[s.slug] = {
        enabled: s.slug === "mantencion-general" || s.slug === "revision-de-frenos",
        price: s.slug === "mantencion-general" ? "45000" : "16000",
        delivery: s.estimatedDeliveryDefault,
        includes: s.shortDescription,
      };
    }
    return initial;
  });

  const [error, setError] = React.useState<string | undefined>();
  const [isPending, startTransition] = React.useTransition();

  function toggleItem(list: string[], value: string, setter: (next: string[]) => void) {
    if (list.includes(value)) {
      setter(list.filter((v) => v !== value));
    } else {
      setter([...list, value]);
    }
  }

  const enabledServices = SERVICES.filter((s) => serviceConfigs[s.slug]?.enabled).map(
    (s) => ({
      service_slug: s.slug,
      label: s.label,
      price_clp: Number(serviceConfigs[s.slug]?.price || 0),
      estimated_delivery: serviceConfigs[s.slug]?.delivery || s.estimatedDeliveryDefault,
      includes_description: serviceConfigs[s.slug]?.includes || s.shortDescription,
    })
  );

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(undefined);

    const invalidPrice = enabledServices.find(
      (s) => !Number.isFinite(s.price_clp) || s.price_clp <= 0
    );
    if (invalidPrice) {
      setError(`Ingresa un precio válido en CLP para "${invalidPrice.label}".`);
      return;
    }

    startTransition(async () => {
      const res = await registerWorkshopAction({
        name,
        communeSlug,
        address,
        phone,
        description,
        photoPath,
        email: isSignedIn ? undefined : email,
        password: isSignedIn ? undefined : password,
        ownerName: isSignedIn ? undefined : ownerName,
        supportedBikeTypes: bikeTypes,
        supportedBrakes: brakes,
        supportedDrivetrains: drivetrains,
        allBrands,
        supportedBrands,
        authorizedBrands,
        services: enabledServices.map(({ label: _l, ...rest }) => {
          void _l;
          return rest;
        }),
      });
      if (res?.error) {
        setError(res.error);
      }
    });
  }

  const brandOptions = BIKE_BRANDS.filter((b) => b !== "Otra");

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-900"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Section T2: Datos del taller */}
      <section className="rounded-3xl border border-[#ADE8F4] bg-white p-6 shadow-[0_10px_30px_rgba(2,62,138,0.05)] sm:p-8 space-y-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#0077B6]">
            Paso 1 · Datos del taller (T2)
          </p>
          <h2 className="text-xl font-bold text-[#023E8A]">
            Información general y acceso
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="ws-name"
              className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
            >
              Nombre del taller *
            </label>
            <input
              id="ws-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej: Taller Bicis del Parque"
              className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 text-sm text-[#0B132B]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="ws-commune"
              className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
            >
              Comuna *
            </label>
            <select
              id="ws-commune"
              value={communeSlug}
              onChange={(e) => setCommuneSlug(e.target.value)}
              className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-sm text-[#0B132B]"
            >
              {COMMUNES.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="ws-address"
              className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
            >
              Dirección *
            </label>
            <input
              id="ws-address"
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Ej: Av. Pocuro 2140"
              className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 text-sm text-[#0B132B]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="ws-phone"
              className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
            >
              Teléfono móvil (WhatsApp) *
            </label>
            <input
              id="ws-phone"
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+56 9 1234 5678"
              className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 text-sm text-[#0B132B]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="ws-description"
              className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
            >
              Descripción corta (opcional)
            </label>
            <textarea
              id="ws-description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Especialidades, experiencia o referencias de ubicación."
              className="w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] p-3 text-sm text-[#0B132B]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="ws-photo"
              className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
            >
              Fotografía de portada
            </label>
            <select
              id="ws-photo"
              value={photoPath}
              onChange={(e) => setPhotoPath(e.target.value)}
              className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 text-sm text-[#0B132B]"
            >
              {PHOTO_PRESETS.map((p) => (
                <option key={p.path} value={p.path}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {!isSignedIn ? (
          <div className="grid grid-cols-1 gap-4 border-t border-[#E6EFF6] pt-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label
                htmlFor="ws-owner-name"
                className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
              >
                Tu nombre *
              </label>
              <input
                id="ws-owner-name"
                type="text"
                required
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="Nombre del responsable"
                className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 text-sm text-[#0B132B]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="ws-email"
                className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
              >
                Correo de acceso *
              </label>
              <input
                id="ws-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="taller@tutienda.cl"
                className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 text-sm text-[#0B132B]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="ws-password"
                className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
              >
                Contraseña (mín. 8 caracteres) *
              </label>
              <input
                id="ws-password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 text-sm text-[#0B132B]"
              />
            </div>
          </div>
        ) : (
          <p className="rounded-2xl bg-[#F7FBFE] px-4 py-3 text-xs text-[#023E8A]">
            Inscribiendo el taller con tu sesión iniciada: <strong>{userEmail}</strong>
          </p>
        )}
      </section>

      {/* Section T3: Servicios y precios fijos */}
      <section className="rounded-3xl border border-[#ADE8F4] bg-white p-6 shadow-[0_10px_30px_rgba(2,62,138,0.05)] sm:p-8 space-y-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#0077B6]">
            Paso 2 · Servicios y tarifas (T3)
          </p>
          <h2 className="text-xl font-bold text-[#023E8A]">
            Elige los servicios que ofreces con precio fijo IVA incluido
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {SERVICES.map((service) => {
            const cfg = serviceConfigs[service.slug];
            return (
              <div
                key={service.slug}
                className={cn(
                  "rounded-2xl border p-4 transition-colors space-y-3",
                  cfg?.enabled
                    ? "border-[#023E8A] bg-[#F7FBFE]"
                    : "border-[#E6EFF6] bg-white"
                )}
              >
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cfg?.enabled ?? false}
                    onChange={(e) =>
                      setServiceConfigs((prev) => ({
                        ...prev,
                        [service.slug]: {
                          ...prev[service.slug],
                          enabled: e.target.checked,
                        },
                      }))
                    }
                    className="mt-1 h-4 w-4 rounded accent-[#023E8A]"
                  />
                  <div>
                    <p className="text-sm font-bold text-[#023E8A]">{service.label}</p>
                    <p className="text-xs text-[#4A5872]">{service.category}</p>
                  </div>
                </label>

                {cfg?.enabled && (
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="space-y-1">
                      <label
                        htmlFor={`price-${service.slug}`}
                        className="text-[11px] font-bold text-[#023E8A]"
                      >
                        Precio CLP (IVA incl.)
                      </label>
                      <input
                        id={`price-${service.slug}`}
                        type="number"
                        min={1000}
                        step={500}
                        value={cfg.price}
                        onChange={(e) =>
                          setServiceConfigs((prev) => ({
                            ...prev,
                            [service.slug]: {
                              ...prev[service.slug],
                              price: e.target.value,
                            },
                          }))
                        }
                        className="h-10 w-full rounded-xl border border-[#ADE8F4] bg-white px-3 text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <label
                        htmlFor={`delivery-${service.slug}`}
                        className="text-[11px] font-bold text-[#023E8A]"
                      >
                        Plazo entrega
                      </label>
                      <select
                        id={`delivery-${service.slug}`}
                        value={cfg.delivery}
                        onChange={(e) =>
                          setServiceConfigs((prev) => ({
                            ...prev,
                            [service.slug]: {
                              ...prev[service.slug],
                              delivery: e.target.value,
                            },
                          }))
                        }
                        className="h-10 w-full rounded-xl border border-[#ADE8F4] bg-white px-2.5 text-sm"
                      >
                        <option value="En el día">En el día</option>
                        <option value="24 horas">24 horas</option>
                        <option value="48 horas">48 horas</option>
                      </select>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Section T4: Bicicletas que atiende */}
      <section className="rounded-3xl border border-[#ADE8F4] bg-white p-6 shadow-[0_10px_30px_rgba(2,62,138,0.05)] sm:p-8 space-y-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#0077B6]">
            Paso 3 · Compatibilidad técnica (T4)
          </p>
          <h2 className="text-xl font-bold text-[#023E8A]">
            Qué bicicletas y sistemas atiende tu taller
          </h2>
        </div>

        <div className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-wide text-[#023E8A]">
            Tipos de bicicleta *
          </p>
          <div className="flex flex-wrap gap-2">
            {BIKE_TYPES.map((t) => {
              const active = bikeTypes.includes(t.slug);
              return (
                <button
                  key={t.slug}
                  type="button"
                  onClick={() => toggleItem(bikeTypes, t.slug, setBikeTypes)}
                  className={cn(
                    "min-h-[40px] rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                    active
                      ? "border-[#023E8A] bg-[#023E8A] text-white"
                      : "border-[#ADE8F4] bg-[#F7FBFE] text-[#023E8A]"
                  )}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div className="space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wide text-[#023E8A]">
              Frenos que repara *
            </p>
            <div className="flex flex-wrap gap-2">
              {[
                { key: "mecanico", label: "Mecánicos" },
                { key: "hidraulico", label: "Hidráulicos" },
              ].map((item) => {
                const active = brakes.includes(item.key);
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => toggleItem(brakes, item.key, setBrakes)}
                    className={cn(
                      "min-h-[40px] rounded-full border px-4 py-1.5 text-xs font-semibold cursor-pointer",
                      active
                        ? "border-[#023E8A] bg-[#023E8A] text-white"
                        : "border-[#ADE8F4] bg-[#F7FBFE] text-[#023E8A]"
                    )}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wide text-[#023E8A]">
              Transmisiones que ajusta *
            </p>
            <div className="flex flex-wrap gap-2">
              {[
                { key: "mecanica", label: "Mecánica" },
                { key: "electronica", label: "Electrónica (Di2 / AXS)" },
              ].map((item) => {
                const active = drivetrains.includes(item.key);
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => toggleItem(drivetrains, item.key, setDrivetrains)}
                    className={cn(
                      "min-h-[40px] rounded-full border px-4 py-1.5 text-xs font-semibold cursor-pointer",
                      active
                        ? "border-[#023E8A] bg-[#023E8A] text-white"
                        : "border-[#ADE8F4] bg-[#F7FBFE] text-[#023E8A]"
                    )}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="space-y-3 border-t border-[#E6EFF6] pt-4">
          <label className="flex items-center gap-2 text-sm font-semibold text-[#023E8A] cursor-pointer">
            <input
              type="checkbox"
              checked={allBrands}
              onChange={(e) => setAllBrands(e.target.checked)}
              className="h-4 w-4 rounded accent-[#023E8A]"
            />
            Atendemos todas las marcas de bicicletas
          </label>

          {!allBrands && (
            <div className="flex flex-wrap gap-2">
              {brandOptions.map((brand) => {
                const active = supportedBrands.includes(brand);
                return (
                  <button
                    key={brand}
                    type="button"
                    onClick={() =>
                      toggleItem(supportedBrands, brand, setSupportedBrands)
                    }
                    className={cn(
                      "min-h-[36px] rounded-full border px-3.5 py-1 text-xs font-semibold cursor-pointer",
                      active
                        ? "border-[#023E8A] bg-[#023E8A] text-white"
                        : "border-[#ADE8F4] bg-[#F7FBFE] text-[#023E8A]"
                    )}
                  >
                    {brand}
                  </button>
                );
              })}
            </div>
          )}

          <div className="space-y-2 pt-2">
            <p className="text-xs font-bold uppercase tracking-wide text-[#023E8A]">
              ¿Es taller autorizado oficial de alguna marca? (opcional)
            </p>
            <div className="flex flex-wrap gap-2">
              {brandOptions.map((brand) => {
                const active = authorizedBrands.includes(brand);
                return (
                  <button
                    key={brand}
                    type="button"
                    onClick={() =>
                      toggleItem(authorizedBrands, brand, setAuthorizedBrands)
                    }
                    className={cn(
                      "min-h-[36px] rounded-full border px-3.5 py-1 text-xs font-semibold cursor-pointer",
                      active
                        ? "border-[#0077B6] bg-[#CAF0F8] text-[#023E8A]"
                        : "border-[#E6EFF6] bg-white text-[#4A5872]"
                    )}
                  >
                    {brand}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Section T5: Revisar y publicar */}
      <section className="rounded-3xl border border-[#ADE8F4] bg-[#023E8A] p-6 text-white sm:p-8 space-y-4">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider text-[#90E0EF]">
              Paso 4 · Revisar y enviar (T5)
            </p>
            <h2 className="text-xl font-extrabold">
              {name || "Tu taller"} · {enabledServices.length} servicios configurados
            </h2>
            <p className="text-xs text-[#CAF0F8]">
              {enabledServices
                .slice(0, 3)
                .map((s) => `${s.label} (${formatClp(s.price_clp)})`)
                .join(" · ")}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/para-talleres"
              className="text-xs font-semibold text-[#CAF0F8] hover:text-white underline"
            >
              Cancelar
            </Link>
            <Button
              type="submit"
              variant="white"
              size="lg"
              disabled={isPending}
              className="px-7"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {isPending ? "Enviando..." : "Enviar inscripción"}
            </Button>
          </div>
        </div>
      </section>
    </form>
  );
}
