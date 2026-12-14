"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  isValidChileanMobileDigits,
  isValidEmail,
  sanitizeChileanMobileDigits,
  toStoredChileanPhone,
} from "@/lib/auth/validation";
import { createClient } from "@/lib/supabase/server";

export interface RegisterActionState {
  error?: string;
  fieldErrors?: {
    first_name?: string;
    last_name?: string;
    email?: string;
    phone?: string;
    password?: string;
    accept_terms?: string;
  };
  values?: {
    first_name?: string;
    last_name?: string;
    email?: string;
    phone?: string;
  };
}

function sanitizeNextPath(raw: FormDataEntryValue | null): string {
  const value = typeof raw === "string" ? raw : "";
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return "/mi-cuenta";
  }
  return value;
}

function mapSignupError(message: string): {
  error: string;
  fieldErrors?: RegisterActionState["fieldErrors"];
} {
  const lower = message.toLowerCase();
  if (lower.includes("already registered") || lower.includes("already exists")) {
    return {
      error: "Ya existe una cuenta registrada con ese correo electrónico.",
      fieldErrors: {
        email: "Este correo ya está registrado. Prueba ingresando a tu cuenta.",
      },
    };
  }
  if (lower.includes("password")) {
    return {
      error: "La contraseña debe tener al menos 8 caracteres.",
      fieldErrors: {
        password: "Ingresa una contraseña de al menos 8 caracteres.",
      },
    };
  }
  if (lower.includes("rate limit") || lower.includes("too many requests")) {
    return {
      error:
        "Has realizado varios intentos seguidos. Espera un momento antes de volver a intentar.",
    };
  }
  return {
    error: "No pudimos crear tu cuenta. Revisa los datos e inténtalo nuevamente.",
  };
}

export async function signUpAction(
  _prevState: RegisterActionState,
  formData: FormData
): Promise<RegisterActionState> {
  const firstName = String(formData.get("first_name") ?? "").trim();
  const lastName = String(formData.get("last_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const rawPhone = String(formData.get("phone") ?? "").trim();
  const phoneDigits = sanitizeChileanMobileDigits(rawPhone);
  const password = String(formData.get("password") ?? "");
  const acceptedTerms = formData.get("accept_terms") === "on";
  const nextPath = sanitizeNextPath(formData.get("next"));

  const preservedValues = {
    first_name: firstName,
    last_name: lastName,
    email,
    phone: phoneDigits,
  };

  const fieldErrors: NonNullable<RegisterActionState["fieldErrors"]> = {};
  if (firstName.length < 2) {
    fieldErrors.first_name = "Ingresa tu nombre (mínimo 2 caracteres).";
  }
  if (lastName.length < 2) {
    fieldErrors.last_name = "Ingresa tu apellido (mínimo 2 caracteres).";
  }
  if (!isValidEmail(email)) {
    fieldErrors.email =
      "Ingresa un correo electrónico válido (ej. nombre@correo.cl).";
  }
  if (rawPhone.length > 0 && !isValidChileanMobileDigits(phoneDigits)) {
    fieldErrors.phone =
      "Ingresa un número móvil chileno de 9 dígitos (ej. 9 1234 5678).";
  }
  if (password.length < 8) {
    fieldErrors.password = "La contraseña debe tener al menos 8 caracteres.";
  }
  if (!acceptedTerms) {
    fieldErrors.accept_terms =
      "Debes declarar ser mayor de 18 años y aceptar los Términos y condiciones.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      error:
        Object.values(fieldErrors)[0] ??
        "Revisa los campos marcados para continuar.",
      fieldErrors,
      values: preservedValues,
    };
  }

  const fullName = `${firstName} ${lastName}`;
  const storedPhone = phoneDigits ? toStoredChileanPhone(phoneDigits) : "";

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
        first_name: firstName,
        last_name: lastName,
        phone: storedPhone,
      },
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
    },
  });

  if (error) {
    const mapped = mapSignupError(error.message);
    return {
      error: mapped.error,
      fieldErrors: mapped.fieldErrors,
      values: preservedValues,
    };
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
