"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isValidEmail } from "@/lib/auth/validation";
import { createClient } from "@/lib/supabase/server";

export interface AuthActionState {
  error?: string;
  fieldErrors?: {
    email?: string;
    password?: string;
  };
  values?: {
    email?: string;
  };
  unconfirmedEmail?: string;
}

function sanitizeNextPath(raw: FormDataEntryValue | null): string | null {
  const value = typeof raw === "string" ? raw.trim() : "";
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return null;
  }
  return value;
}

function mapLoginError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return "Correo o contraseña incorrectos.";
  }
  if (lower.includes("email not confirmed")) {
    return "Tu correo aún no está verificado. Revisa tu bandeja de entrada o solicita un nuevo enlace.";
  }
  if (lower.includes("too many requests") || lower.includes("rate limit")) {
    return "Demasiados intentos seguidos. Espera unos minutos e inténtalo nuevamente.";
  }
  return "No pudimos iniciar sesión. Verifica tus datos e inténtalo otra vez.";
}

export async function signInAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const nextPath = sanitizeNextPath(formData.get("next"));

  const fieldErrors: AuthActionState["fieldErrors"] = {};
  if (!email) {
    fieldErrors.email = "Ingresa tu correo electrónico.";
  } else if (!isValidEmail(email)) {
    fieldErrors.email =
      "Ingresa un correo electrónico válido (ej. nombre@correo.cl).";
  }
  if (!password) {
    fieldErrors.password = "Ingresa tu contraseña.";
  }

  if (fieldErrors.email || fieldErrors.password) {
    return {
      error: "Revisa los campos marcados para continuar.",
      fieldErrors,
      values: { email },
    };
  }

  const supabase = await createClient();
  const { data: authData, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    const isUnconfirmed = error.message.toLowerCase().includes("email not confirmed");
    return {
      error: mapLoginError(error.message),
      values: { email },
      ...(isUnconfirmed ? { unconfirmedEmail: email } : {}),
    };
  }

  let destination = nextPath;
  if (authData.user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role, is_suspended, suspended_reason")
      .eq("id", authData.user.id)
      .maybeSingle();

    if (profile?.is_suspended) {
      await supabase.auth.signOut();
      return {
        error: profile.suspended_reason
          ? `Tu cuenta está suspendida: ${profile.suspended_reason}`
          : "Tu cuenta está suspendida. Contáctanos si crees que es un error.",
        values: { email },
      };
    }

    if (!destination) {
      if (profile?.role === "admin") {
        destination = "/admin";
      } else if (profile?.role === "workshop") {
        destination = "/talleres";
      } else {
        destination = "/mi-cuenta";
      }
    }
  }

  revalidatePath("/", "layout");
  redirect(destination || "/mi-cuenta");
}
