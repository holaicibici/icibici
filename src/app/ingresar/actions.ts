"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export interface AuthActionState {
  error?: string;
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

  if (!email || !password) {
    return { error: "Ingresa tu correo electrónico y tu contraseña." };
  }

  const supabase = await createClient();
  const { data: authData, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { error: mapLoginError(error.message) };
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
