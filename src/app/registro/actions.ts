"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export interface RegisterActionState {
  error?: string;
}

function sanitizeNextPath(raw: FormDataEntryValue | null): string {
  const value = typeof raw === "string" ? raw : "";
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return "/mi-cuenta";
  }
  return value;
}

function mapSignupError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("already registered") || lower.includes("already exists")) {
    return "Ya existe una cuenta registrada con ese correo electrónico.";
  }
  if (lower.includes("password")) {
    return "La contraseña debe tener al menos 8 caracteres.";
  }
  if (lower.includes("rate limit") || lower.includes("too many requests")) {
    return "Has realizado varios intentos seguidos. Espera un momento antes de volver a intentar.";
  }
  return "No pudimos crear tu cuenta. Revisa los datos e inténtalo nuevamente.";
}

export async function signUpAction(
  _prevState: RegisterActionState,
  formData: FormData
): Promise<RegisterActionState> {
  const fullName = String(formData.get("full_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const phone = String(formData.get("phone") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const acceptedTerms = formData.get("accept_terms") === "on";
  const nextPath = sanitizeNextPath(formData.get("next"));

  if (!fullName || fullName.length < 2) {
    return { error: "Ingresa tu nombre completo." };
  }
  if (!email) {
    return { error: "Ingresa un correo electrónico válido." };
  }
  if (password.length < 8) {
    return { error: "La contraseña debe tener al menos 8 caracteres." };
  }
  if (!acceptedTerms) {
    return { error: "Debes aceptar los Términos y condiciones para continuar." };
  }

  const hdrs = await headers();
  const origin =
    hdrs.get("origin") ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "http://localhost:3000";

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
        phone,
      },
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
    },
  });

  if (error) {
    return { error: mapSignupError(error.message) };
  }

  // If confirmation is disabled or immediate session is active, proceed without blocking (M6)
  if (data.session) {
    revalidatePath("/", "layout");
    redirect(nextPath);
  }

  const verifyUrl = new URLSearchParams({ email });
  if (nextPath !== "/mi-cuenta") {
    verifyUrl.set("next", nextPath);
  }
  redirect(`/registro/revisa-tu-correo?${verifyUrl.toString()}`);
}
