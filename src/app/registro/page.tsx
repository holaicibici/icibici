"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, Check, Gift, Loader2, Mail, User } from "lucide-react";
import { AuthShell, type AuthSidePanel } from "@/components/auth/AuthShell";
import { ChilePhoneInput } from "@/components/auth/ChilePhoneInput";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { Button } from "@/components/ui/button";
import {
  isValidChileanMobileDigits,
  isValidEmail,
  sanitizeChileanMobileDigits,
  suggestEmailCorrection,
} from "@/lib/auth/validation";
import {
  WELCOME_COUPON_CODE,
  WELCOME_COUPON_PERCENT,
} from "@/lib/coupons";
import { cn } from "@/lib/utils";
import { signUpAction, type RegisterActionState } from "./actions";

const initialState: RegisterActionState = {};

const REGISTER_SIDE_PANEL: AuthSidePanel = {
  imageSrc: "/images/hero-slide-4.jpeg",
  imageAlt: "Dos ciclistas subiendo una ruta costera de montaña al atardecer",
  imagePosition: "object-[46%_center]",
  eyebrow: "Cuenta gratuita",
  title: "Tu bici siempre lista para la próxima salida",
  subtitle:
    "Crea tu perfil en menos de un minuto y lleva el control completo de cada mantención.",
  highlights: [
    {
      icon: "bell",
      title: "Avisos antes de que algo falle",
      description:
        "Te recordamos cuándo toca revisar cadena, frenos o transmisión.",
    },
    {
      icon: "history",
      title: "Hoja de vida por bicicleta",
      description:
        "Guarda tus bicis con su medida y todo el historial realizado en taller.",
    },
    {
      icon: "qr",
      title: "Reserva en minutos",
      description:
        "Agenda sin chatear toda la tarde y retira con tu código QR.",
    },
  ],
};

function RegistroForm() {
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") ?? "";
  const [state, formAction, isPending] = React.useActionState(
    signUpAction,
    initialState
  );

  const [firstName, setFirstName] = React.useState(
    state.values?.first_name ?? ""
  );
  const [lastName, setLastName] = React.useState(
    state.values?.last_name ?? ""
  );
  const [email, setEmail] = React.useState(state.values?.email ?? "");
  const [phoneDigits, setPhoneDigits] = React.useState(() =>
    sanitizeChileanMobileDigits(state.values?.phone ?? "")
  );
  const [password, setPassword] = React.useState("");
  const [acceptTerms, setAcceptTerms] = React.useState(false);

  const [clientErrors, setClientErrors] = React.useState<{
    email?: string;
    phone?: string;
  }>({});

  const [dismissedFields, setDismissedFields] = React.useState<{
    first_name?: boolean;
    last_name?: boolean;
    email?: boolean;
    phone?: boolean;
    password?: boolean;
    accept_terms?: boolean;
  }>({});

  const firstNameError = !dismissedFields.first_name
    ? state.fieldErrors?.first_name
    : undefined;
  const lastNameError = !dismissedFields.last_name
    ? state.fieldErrors?.last_name
    : undefined;
  const emailError =
    clientErrors.email ??
    (!dismissedFields.email ? state.fieldErrors?.email : undefined);
  const phoneError =
    clientErrors.phone ??
    (!dismissedFields.phone ? state.fieldErrors?.phone : undefined);
  const passwordError = !dismissedFields.password
    ? state.fieldErrors?.password
    : undefined;
  const termsError = !dismissedFields.accept_terms
    ? state.fieldErrors?.accept_terms
    : undefined;

  const hasMinPasswordLength = password.length >= 8;
  const rawEmailSuggestion = suggestEmailCorrection(email);
  const emailSuggestion =
    rawEmailSuggestion && rawEmailSuggestion !== email.trim().toLowerCase()
      ? rawEmailSuggestion
      : null;

  const loginHref = nextPath
    ? `/ingresar?next=${encodeURIComponent(nextPath)}`
    : "/ingresar";

  let hasWelcomeCoupon = false;
  if (nextPath && nextPath.startsWith("/")) {
    try {
      const parsedNext = new URL(nextPath, "http://localhost");
      hasWelcomeCoupon =
        parsedNext.searchParams.get("cupon")?.toUpperCase() ===
        WELCOME_COUPON_CODE;
    } catch {
      hasWelcomeCoupon = false;
    }
  }

  return (
    <div>
      <div className="space-y-2">
        <h1 className="text-2xl font-extrabold tracking-tight text-[#023E8A] sm:text-3xl">
          Crea tu cuenta de ciclista
        </h1>
        <p className="text-sm leading-relaxed text-[#4A5872] sm:text-base">
          Guarda tus bicicletas, consulta el estado de sus piezas y conserva tu
          historial de mantenciones.
        </p>
      </div>

      {hasWelcomeCoupon && (
        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-[#00B4D8]/60 bg-[#CAF0F8]/45 p-3.5 text-xs text-[#023E8A] sm:text-sm">
          <Gift
            className="mt-0.5 h-4 w-4 shrink-0 text-[#0077B6]"
            aria-hidden="true"
          />
          <div className="space-y-0.5">
            <p className="font-bold">
              {WELCOME_COUPON_PERCENT}% de descuento reservado para tu primera mantención
            </p>
            <p className="text-[#4A5872]">
              Al terminar tu registro volverás al taller elegido con el cupón{" "}
              <strong className="text-[#023E8A]">{WELCOME_COUPON_CODE}</strong>{" "}
              aplicado automáticamente.
            </p>
          </div>
        </div>
      )}

      {state.error && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-900 sm:text-sm"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
            aria-hidden="true"
          />
          <span>{state.error}</span>
        </div>
      )}

      <form
        action={formAction}
        onSubmit={() => {
          setDismissedFields({});
          setClientErrors({});
        }}
        noValidate
        className="mt-6 space-y-4"
      >
        <input type="hidden" name="next" value={nextPath} />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="reg-first-name"
              className="flex min-h-5 items-center gap-1 text-xs font-bold uppercase tracking-wide text-[#023E8A]"
            >
              Nombre <span aria-hidden="true">*</span>
            </label>
            <div className="relative">
              <User
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4A5872]"
                aria-hidden="true"
              />
              <input
                id="reg-first-name"
                name="first_name"
                type="text"
                required
                autoComplete="given-name"
                value={firstName}
                onChange={(e) => {
                  setFirstName(e.target.value);
                  if (
                    !dismissedFields.first_name &&
                    state.fieldErrors?.first_name
                  ) {
                    setDismissedFields((prev) => ({
                      ...prev,
                      first_name: true,
                    }));
                  }
                }}
                aria-invalid={Boolean(firstNameError) || undefined}
                aria-describedby={
                  firstNameError ? "reg-first-name-error" : undefined
                }
                placeholder="Camila"
                className={cn(
                  "h-12 w-full rounded-xl border bg-[#F7FBFE] pl-10 pr-3.5 font-sans text-base text-[#0B132B] placeholder:text-[#4A5872]/70 transition-colors focus:bg-white focus:outline-none focus:ring-4 sm:text-sm",
                  firstNameError
                    ? "border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-200/60"
                    : "border-[#ADE8F4] focus:border-[#0077B6] focus:ring-[#00B4D8]/20"
                )}
              />
            </div>
            {firstNameError && (
              <p
                id="reg-first-name-error"
                className="text-xs font-medium text-rose-700"
              >
                {firstNameError}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="reg-last-name"
              className="flex min-h-5 items-center gap-1 text-xs font-bold uppercase tracking-wide text-[#023E8A]"
            >
              Apellido <span aria-hidden="true">*</span>
            </label>
            <div className="relative">
              <User
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4A5872]"
                aria-hidden="true"
              />
              <input
                id="reg-last-name"
                name="last_name"
                type="text"
                required
                autoComplete="family-name"
                value={lastName}
                onChange={(e) => {
                  setLastName(e.target.value);
                  if (
                    !dismissedFields.last_name &&
                    state.fieldErrors?.last_name
                  ) {
                    setDismissedFields((prev) => ({ ...prev, last_name: true }));
                  }
                }}
                aria-invalid={Boolean(lastNameError) || undefined}
                aria-describedby={
                  lastNameError ? "reg-last-name-error" : undefined
                }
                placeholder="Rojas"
                className={cn(
                  "h-12 w-full rounded-xl border bg-[#F7FBFE] pl-10 pr-3.5 font-sans text-base text-[#0B132B] placeholder:text-[#4A5872]/70 transition-colors focus:bg-white focus:outline-none focus:ring-4 sm:text-sm",
                  lastNameError
                    ? "border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-200/60"
                    : "border-[#ADE8F4] focus:border-[#0077B6] focus:ring-[#00B4D8]/20"
                )}
              />
            </div>
            {lastNameError && (
              <p
                id="reg-last-name-error"
                className="text-xs font-medium text-rose-700"
              >
                {lastNameError}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="reg-email"
            className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
          >
            Correo electrónico <span aria-hidden="true">*</span>
          </label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4A5872]"
              aria-hidden="true"
            />
            <input
              id="reg-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => {
                const nextEmail = e.target.value;
                setEmail(nextEmail);
                if (
                  clientErrors.email &&
                  (nextEmail.trim() === "" || isValidEmail(nextEmail))
                ) {
                  setClientErrors((prev) => ({ ...prev, email: undefined }));
                }
                if (!dismissedFields.email && state.fieldErrors?.email) {
                  setDismissedFields((prev) => ({ ...prev, email: true }));
                }
              }}
              onBlur={() => {
                const trimmed = email.trim();
                if (trimmed && !isValidEmail(trimmed)) {
                  setClientErrors((prev) => ({
                    ...prev,
                    email:
                      "Ingresa un correo electrónico válido (ej. nombre@correo.cl).",
                  }));
                }
              }}
              aria-invalid={Boolean(emailError) || undefined}
              aria-describedby={emailError ? "reg-email-error" : undefined}
              placeholder="camila@correo.cl"
              className={cn(
                "h-12 w-full rounded-xl border bg-[#F7FBFE] pl-10 pr-3.5 font-sans text-base text-[#0B132B] placeholder:text-[#4A5872]/70 transition-colors focus:bg-white focus:outline-none focus:ring-4 sm:text-sm",
                emailError
                  ? "border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-200/60"
                  : "border-[#ADE8F4] focus:border-[#0077B6] focus:ring-[#00B4D8]/20"
              )}
            />
          </div>
          {emailSuggestion && (
            <p
              role="status"
              className="flex flex-wrap items-center gap-1 rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 py-2 text-xs text-[#4A5872]"
            >
              <span>¿Quisiste decir</span>
              <button
                type="button"
                onClick={() => {
                  setEmail(emailSuggestion);
                  setClientErrors((prev) => ({ ...prev, email: undefined }));
                  if (state.fieldErrors?.email) {
                    setDismissedFields((prev) => ({ ...prev, email: true }));
                  }
                }}
                className="font-bold text-[#023E8A] underline underline-offset-2 hover:text-[#0077B6] cursor-pointer"
              >
                {emailSuggestion}
              </button>
              <span>?</span>
            </p>
          )}
          {emailError && (
            <p id="reg-email-error" className="text-xs font-medium text-rose-700">
              {emailError}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="reg-phone"
            className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#023E8A]"
          >
            <span>Teléfono móvil</span>
            <span className="font-normal lowercase text-[#4A5872]">
              (opcional)
            </span>
          </label>
          <ChilePhoneInput
            id="reg-phone"
            name="phone"
            digits={phoneDigits}
            onDigitsChange={(nextDigits) => {
              setPhoneDigits(nextDigits);
              if (
                clientErrors.phone &&
                (nextDigits.length === 0 ||
                  isValidChileanMobileDigits(nextDigits))
              ) {
                setClientErrors((prev) => ({ ...prev, phone: undefined }));
              }
              if (!dismissedFields.phone && state.fieldErrors?.phone) {
                setDismissedFields((prev) => ({ ...prev, phone: true }));
              }
            }}
            onBlur={() => {
              if (
                phoneDigits.length > 0 &&
                !isValidChileanMobileDigits(phoneDigits)
              ) {
                setClientErrors((prev) => ({
                  ...prev,
                  phone:
                    "Ingresa un número móvil chileno de 9 dígitos (ej. 9 1234 5678).",
                }));
              }
            }}
            hasError={Boolean(phoneError)}
            ariaDescribedBy={
              phoneError ? "reg-phone-error reg-phone-help" : "reg-phone-help"
            }
          />
          <p id="reg-phone-help" className="text-xs text-[#4A5872]">
            Para avisos por WhatsApp cuando tu bici esté lista.
          </p>
          {phoneError && (
            <p id="reg-phone-error" className="text-xs font-medium text-rose-700">
              {phoneError}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="reg-password"
            className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
          >
            Contraseña <span aria-hidden="true">*</span>
          </label>
          <PasswordInput
            id="reg-password"
            name="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (!dismissedFields.password && state.fieldErrors?.password) {
                setDismissedFields((prev) => ({ ...prev, password: true }));
              }
            }}
            hasError={Boolean(passwordError)}
            ariaDescribedBy={
              passwordError
                ? "reg-password-error reg-password-help"
                : "reg-password-help"
            }
          />
          <p
            id="reg-password-help"
            className={cn(
              "flex items-center gap-1.5 text-xs transition-colors",
              hasMinPasswordLength
                ? "font-semibold text-emerald-700"
                : "text-[#4A5872]"
            )}
          >
            <Check
              className={cn(
                "h-3.5 w-3.5 shrink-0",
                hasMinPasswordLength ? "text-emerald-600" : "text-[#4A5872]/60"
              )}
              aria-hidden="true"
            />
            <span>
              Mínimo 8 caracteres
              {hasMinPasswordLength ? " (requisito cumplido)" : ""}
            </span>
          </p>
          {passwordError && (
            <p
              id="reg-password-error"
              className="text-xs font-medium text-rose-700"
            >
              {passwordError}
            </p>
          )}
        </div>

        <div className="space-y-1.5 pt-1">
          <label className="flex items-start gap-2.5 text-xs leading-relaxed text-[#4A5872] cursor-pointer sm:text-sm">
            <input
              type="checkbox"
              name="accept_terms"
              required
              checked={acceptTerms}
              onChange={(e) => {
                setAcceptTerms(e.target.checked);
                if (
                  !dismissedFields.accept_terms &&
                  state.fieldErrors?.accept_terms
                ) {
                  setDismissedFields((prev) => ({ ...prev, accept_terms: true }));
                }
              }}
              aria-invalid={Boolean(termsError) || undefined}
              aria-describedby={termsError ? "reg-terms-error" : undefined}
              className="mt-1 h-4 w-4 shrink-0 rounded border-[#ADE8F4] text-[#023E8A] focus:ring-2 focus:ring-[#0077B6]"
            />
            <span>
              Declaro ser mayor de 18 años y acepto los{" "}
              <Link
                href="/terminos"
                className="font-semibold text-[#0077B6] underline underline-offset-2 hover:text-[#023E8A]"
              >
                Términos y condiciones
              </Link>{" "}
              y el uso de mis datos para gestionar mis reservas y bicicletas.
            </span>
          </label>
          {termsError && (
            <p id="reg-terms-error" className="text-xs font-medium text-rose-700">
              {termsError}
            </p>
          )}
        </div>

        <Button type="submit" size="lg" disabled={isPending} className="w-full">
          {isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Creando cuenta...
            </>
          ) : (
            "Crear cuenta gratis"
          )}
        </Button>
      </form>

      <div className="mt-7 space-y-2 border-t border-[#E6EFF6] pt-5 text-center text-sm text-[#4A5872]">
        <p>
          ¿Ya tienes cuenta?{" "}
          <Link
            href={loginHref}
            className="font-bold text-[#0077B6] hover:text-[#023E8A]"
          >
            Ingresar
          </Link>
        </p>
        <p className="text-xs text-[#4A5872]">
          ¿Tienes un taller de bicicletas?{" "}
          <Link
            href="/para-talleres"
            className="font-semibold text-[#0077B6] hover:text-[#023E8A] hover:underline"
          >
            Inscríbelo aquí
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function RegistroPage() {
  return (
    <AuthShell
      variant="split"
      backHref="/"
      backLabel="Volver al inicio"
      sidePanel={REGISTER_SIDE_PANEL}
    >
      <React.Suspense
        fallback={
          <div className="py-10 text-sm text-[#4A5872]">
            Cargando formulario de registro...
          </div>
        }
      >
        <RegistroForm />
      </React.Suspense>
    </AuthShell>
  );
}
