"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2, Mail } from "lucide-react";
import { AuthShell, type AuthSidePanel } from "@/components/auth/AuthShell";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { Button } from "@/components/ui/button";
import { isValidEmail } from "@/lib/auth/validation";
import { cn } from "@/lib/utils";
import { signInAction, type AuthActionState } from "./actions";

const initialState: AuthActionState = {};

const LOGIN_SIDE_PANEL: AuthSidePanel = {
  imageSrc: "/images/hero-cyclist.jpg",
  imageAlt: "Ciclistas rodando en carretera al amanecer",
  eyebrow: "Acceso icibici",
  title: "Todo tu historial de mantención en un solo lugar",
  subtitle:
    "Ingresa como ciclista para gestionar tus bicis y reservas, o entra directo a tu panel de taller.",
  highlights: [
    {
      icon: "history",
      title: "Ficha pieza por pieza",
      description:
        "Consulta el estado de cadena, frenos y transmisión tras cada visita.",
    },
    {
      icon: "qr",
      title: "Retiro validado con QR",
      description:
        "Sigue el avance de tu reserva y retira tu bici sin confusiones.",
    },
    {
      icon: "shield",
      title: "Precios fijos y aprobación previa",
      description:
        "Apruebas o rechazas en línea cualquier servicio extra antes del trabajo.",
    },
  ],
};

function IngresarForm() {
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") ?? "";
  const urlError = searchParams.get("error");
  const verified = searchParams.get("verified");
  const [state, formAction, isPending] = React.useActionState(
    signInAction,
    initialState
  );

  const [email, setEmail] = React.useState(state.values?.email ?? "");
  const [password, setPassword] = React.useState("");
  const [clientEmailError, setClientEmailError] = React.useState<
    string | undefined
  >(undefined);
  const [dismissedFields, setDismissedFields] = React.useState<{
    email?: boolean;
    password?: boolean;
  }>({});

  const emailError =
    clientEmailError ??
    (!dismissedFields.email ? state.fieldErrors?.email : undefined);
  const passwordError = !dismissedFields.password
    ? state.fieldErrors?.password
    : undefined;

  const registerHref = nextPath
    ? `/registro?next=${encodeURIComponent(nextPath)}`
    : "/registro";

  const resendHref = state.unconfirmedEmail
    ? `/registro/revisa-tu-correo?email=${encodeURIComponent(state.unconfirmedEmail)}${
        nextPath ? `&next=${encodeURIComponent(nextPath)}` : ""
      }`
    : "/registro/revisa-tu-correo";

  return (
    <div>
      <div className="space-y-2">
        <h1 className="text-2xl font-extrabold tracking-tight text-[#023E8A] sm:text-3xl">
          Ingresa a tu cuenta
        </h1>
        <p className="text-sm leading-relaxed text-[#4A5872] sm:text-base">
          Accede a tus bicicletas, reservas activas o a tu panel de taller.
        </p>
      </div>

      {verified === "1" && (
        <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900 sm:text-sm">
          <CheckCircle2
            className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
            aria-hidden="true"
          />
          <span>Tu correo quedó verificado. Ya puedes ingresar a tu cuenta.</span>
        </div>
      )}

      {urlError === "link-invalido" && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 sm:text-sm"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
            aria-hidden="true"
          />
          <span>
            El enlace de verificación expiró o ya fue utilizado. Inicia sesión o
            solicita uno nuevo.
          </span>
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
          <div className="space-y-1.5">
            <p>{state.error}</p>
            {state.unconfirmedEmail && (
              <Link
                href={resendHref}
                className="inline-block font-bold text-[#023E8A] underline underline-offset-2 hover:text-[#0077B6]"
              >
                Reenviar enlace de verificación
              </Link>
            )}
          </div>
        </div>
      )}

      <form
        action={formAction}
        onSubmit={() => {
          setDismissedFields({});
          setClientEmailError(undefined);
        }}
        noValidate
        className="mt-6 space-y-5"
      >
        <input type="hidden" name="next" value={nextPath} />

        <div className="space-y-1.5">
          <label
            htmlFor="login-email"
            className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
          >
            Correo electrónico
          </label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4A5872]"
              aria-hidden="true"
            />
            <input
              id="login-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => {
                const nextEmail = e.target.value;
                setEmail(nextEmail);
                if (
                  clientEmailError &&
                  (nextEmail.trim() === "" || isValidEmail(nextEmail))
                ) {
                  setClientEmailError(undefined);
                }
                if (!dismissedFields.email && state.fieldErrors?.email) {
                  setDismissedFields((prev) => ({ ...prev, email: true }));
                }
              }}
              onBlur={() => {
                const trimmed = email.trim();
                if (trimmed && !isValidEmail(trimmed)) {
                  setClientEmailError(
                    "Ingresa un correo electrónico válido (ej. nombre@correo.cl)."
                  );
                }
              }}
              aria-invalid={Boolean(emailError) || undefined}
              aria-describedby={emailError ? "login-email-error" : undefined}
              placeholder="camila@correo.cl"
              className={cn(
                "h-12 w-full rounded-xl border bg-[#F7FBFE] pl-10 pr-3.5 font-sans text-base text-[#0B132B] placeholder:text-[#4A5872]/70 transition-colors focus:bg-white focus:outline-none focus:ring-4 sm:text-sm",
                emailError
                  ? "border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-200/60"
                  : "border-[#ADE8F4] focus:border-[#0077B6] focus:ring-[#00B4D8]/20"
              )}
            />
          </div>
          {emailError && (
            <p id="login-email-error" className="text-xs font-medium text-rose-700">
              {emailError}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="login-password"
              className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
            >
              Contraseña
            </label>
            <Link
              href="/recuperar-clave"
              className="text-xs font-semibold text-[#0077B6] hover:text-[#023E8A] hover:underline"
            >
              Olvidé mi contraseña
            </Link>
          </div>
          <PasswordInput
            id="login-password"
            name="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (!dismissedFields.password && state.fieldErrors?.password) {
                setDismissedFields((prev) => ({ ...prev, password: true }));
              }
            }}
            hasError={Boolean(passwordError)}
            ariaDescribedBy={passwordError ? "login-password-error" : undefined}
          />
          {passwordError && (
            <p
              id="login-password-error"
              className="text-xs font-medium text-rose-700"
            >
              {passwordError}
            </p>
          )}
        </div>

        <Button type="submit" size="lg" disabled={isPending} className="w-full">
          {isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Ingresando...
            </>
          ) : (
            "Ingresar"
          )}
        </Button>
      </form>

      <div className="mt-7 space-y-2 border-t border-[#E6EFF6] pt-5 text-center text-sm text-[#4A5872]">
        <p>
          ¿Aún no tienes cuenta?{" "}
          <Link
            href={registerHref}
            className="font-bold text-[#0077B6] hover:text-[#023E8A]"
          >
            Crear cuenta gratis
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function IngresarPage() {
  return (
    <AuthShell
      variant="split"
      backHref="/"
      backLabel="Volver al inicio"
      sidePanel={LOGIN_SIDE_PANEL}
    >
      <React.Suspense
        fallback={
          <div className="py-10 text-sm text-[#4A5872]">
            Cargando formulario de ingreso...
          </div>
        }
      >
        <IngresarForm />
      </React.Suspense>
    </AuthShell>
  );
}
