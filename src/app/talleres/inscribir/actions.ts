"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { COMMUNES } from "@/lib/catalog";
import { sendAdminNewWorkshopApplicationEmail } from "@/lib/email/resend";
import { createAdminClient, hasAdminClientEnv } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export interface OnboardingActionState {
  error?: string;
}

export async function registerWorkshopAction(
  payload: {
    name: string;
    communeSlug: string;
    address: string;
    phone: string;
    description: string;
    photoPath: string;
    email?: string;
    password?: string;
    ownerName?: string;
    supportedBikeTypes: string[];
    supportedBrakes: string[];
    supportedDrivetrains: string[];
    allBrands: boolean;
    supportedBrands: string[];
    authorizedBrands: string[];
    services: {
      service_slug: string;
      price_clp: number;
      estimated_delivery: string;
      includes_description: string;
    }[];
  }
): Promise<OnboardingActionState> {
  if (!payload.name.trim() || !payload.address.trim() || !payload.communeSlug) {
    return { error: "Completa el nombre, dirección y comuna de tu taller." };
  }
  if (!payload.phone.trim()) {
    return { error: "Ingresa un teléfono móvil (WhatsApp) de contacto." };
  }
  if (payload.supportedBikeTypes.length === 0) {
    return { error: "Selecciona al menos un tipo de bicicleta que atiendes." };
  }
  if (payload.supportedBrakes.length === 0 || payload.supportedDrivetrains.length === 0) {
    return { error: "Indica los tipos de frenos y transmisiones que atiendes." };
  }
  if (payload.services.length === 0) {
    return { error: "Activa al menos un servicio con su tarifa fija IVA incluido." };
  }

  const supabase = await createClient();
  const {
    data: { user: existingUser },
  } = await supabase.auth.getUser();

  if (!existingUser) {
    const email = (payload.email ?? "").trim().toLowerCase();
    const password = payload.password ?? "";
    const ownerName = (payload.ownerName ?? payload.name).trim();

    if (!email || !email.includes("@")) {
      return { error: "Ingresa un correo electrónico válido para tu acceso." };
    }
    if (password.length < 8) {
      return { error: "La contraseña debe tener al menos 8 caracteres." };
    }

    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: ownerName,
          phone: payload.phone.trim(),
        },
      },
    });

    if (signUpError) {
      return {
        error:
          signUpError.message.toLowerCase().includes("already")
            ? "Ese correo ya tiene una cuenta. Inicia sesión primero desde Ingresar a mi panel."
            : "No pudimos crear la cuenta del taller. Verifica el correo e inténtalo otra vez.",
      };
    }

    if (!signUpData.session) {
      return {
        error:
          "Revisa tu correo para confirmar tu cuenta y luego ingresa para completar la inscripción de tu taller.",
      };
    }
  }

  const { error: rpcError } = await supabase.rpc("register_workshop", {
    p_name: payload.name.trim(),
    p_commune_slug: payload.communeSlug,
    p_address: payload.address.trim(),
    p_phone: payload.phone.trim(),
    p_description: payload.description.trim(),
    p_photo_path: payload.photoPath.trim() || "/images/eval-puntualidad.jpg",
    p_supported_bike_types: payload.supportedBikeTypes,
    p_supported_brakes: payload.supportedBrakes,
    p_supported_drivetrains: payload.supportedDrivetrains,
    p_all_brands: payload.allBrands,
    p_supported_brands: payload.allBrands ? [] : payload.supportedBrands,
    p_authorized_brands: payload.authorizedBrands,
    p_services: payload.services,
  });

  if (rpcError) {
    return {
      error: rpcError.message || "No pudimos guardar la inscripción del taller.",
    };
  }

  try {
    const adminEmails = new Set<string>();
    const fallbackAdminEmail = process.env.ADMIN_NOTIFICATION_EMAIL?.trim();
    if (fallbackAdminEmail && fallbackAdminEmail.includes("@")) {
      adminEmails.add(fallbackAdminEmail.toLowerCase());
    }

    if (hasAdminClientEnv()) {
      const adminClient = createAdminClient();
      if (adminClient) {
        const { data: adminProfiles } = await adminClient
          .from("profiles")
          .select("id")
          .eq("role", "admin")
          .eq("is_suspended", false);

        if (adminProfiles && adminProfiles.length > 0) {
          const userLookups = await Promise.allSettled(
            adminProfiles.map((row) => adminClient.auth.admin.getUserById(row.id))
          );
          for (const result of userLookups) {
            if (result.status === "fulfilled") {
              const email = result.value.data.user?.email?.trim().toLowerCase();
              if (email && email.includes("@")) {
                adminEmails.add(email);
              }
            }
          }
        }
      }
    }

    if (adminEmails.size > 0) {
      const communeLabel =
        COMMUNES.find((c) => c.slug === payload.communeSlug)?.label ??
        payload.communeSlug;
      const ownerEmail =
        existingUser?.email?.trim() || payload.email?.trim() || "Sin correo";
      const ownerName =
        (payload.ownerName ?? "").trim() ||
        (typeof existingUser?.user_metadata?.full_name === "string"
          ? existingUser.user_metadata.full_name.trim()
          : "") ||
        payload.name.trim();

      await Promise.allSettled(
        Array.from(adminEmails).map((email) =>
          sendAdminNewWorkshopApplicationEmail(email, {
            workshopName: payload.name.trim(),
            communeLabel,
            address: payload.address.trim(),
            phone: payload.phone.trim(),
            ownerName,
            ownerEmail,
            servicesCount: payload.services.length,
          })
        )
      );
    }
  } catch (notifyErr) {
    console.error(
      "[icibici onboarding] No se pudo notificar al superadmin por correo:",
      notifyErr
    );
  }

  revalidatePath("/", "layout");
  revalidatePath("/admin");
  revalidatePath("/talleres");
  revalidatePath("/admin/talleres");
  redirect("/talleres");
}
