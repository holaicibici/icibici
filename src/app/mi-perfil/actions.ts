"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { BIKE_TYPES, COMMUNES } from "@/lib/catalog";

export interface ProfileActionState {
  error?: string;
  success?: string;
}

export interface BikeActionState {
  error?: string;
  success?: string;
}

const VALID_BIKE_TYPE_SLUGS = new Set(BIKE_TYPES.map((b) => b.slug));
const VALID_COMMUNE_SLUGS = new Set(COMMUNES.map((c) => c.slug));
const VALID_BRAKE_TYPES = new Set(["mecanico", "hidraulico", "no_se"]);
const VALID_DRIVETRAIN_TYPES = new Set(["mecanica", "electronica", "no_se"]);
const VALID_NOTIFICATION_CHANNELS = new Set(["email", "whatsapp", "both"]);

export async function updateProfileAction(
  _prevState: ProfileActionState,
  formData: FormData
): Promise<ProfileActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Tu sesión expiró. Vuelve a ingresar para guardar cambios." };
  }

  const fullName = String(formData.get("full_name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const communeRaw = String(formData.get("preferred_commune_slug") ?? "").trim();
  const channelRaw = String(
    formData.get("preferred_notification_channel") ?? "email"
  ).trim();

  if (!fullName || fullName.length < 2) {
    return { error: "Ingresa tu nombre completo." };
  }

  const preferredCommuneSlug =
    communeRaw && VALID_COMMUNE_SLUGS.has(communeRaw) ? communeRaw : null;
  const preferredChannel = VALID_NOTIFICATION_CHANNELS.has(channelRaw)
    ? channelRaw
    : "email";

  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: fullName,
      phone: phone || null,
      preferred_commune_slug: preferredCommuneSlug,
      preferred_notification_channel: preferredChannel,
    })
    .eq("id", user.id);

  if (error) {
    return { error: "No pudimos actualizar tus datos. Inténtalo nuevamente." };
  }

  await supabase.auth.updateUser({
    data: {
      full_name: fullName,
      phone: phone || null,
    },
  });

  revalidatePath("/mi-perfil");
  revalidatePath("/mi-cuenta");
  revalidatePath("/", "layout");

  return { success: "Tus datos personales quedaron actualizados." };
}

export async function saveBikeAction(
  _prevState: BikeActionState,
  formData: FormData
): Promise<BikeActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Tu sesión expiró. Vuelve a ingresar para guardar tu bicicleta." };
  }

  const bikeIdRaw = String(formData.get("bike_id") ?? "").trim();
  const brandChoice = String(formData.get("brand") ?? "").trim();
  const customBrand = String(formData.get("custom_brand") ?? "").trim();
  const brand = brandChoice === "Otra" ? customBrand : brandChoice;
  const model = String(formData.get("model") ?? "").trim();
  const nickname = String(formData.get("nickname") ?? "").trim();
  const bikeTypeSlug = String(formData.get("bike_type_slug") ?? "").trim();
  const brakeRaw = String(formData.get("brake_type") ?? "no_se").trim();
  const drivetrainRaw = String(formData.get("drivetrain_type") ?? "no_se").trim();

  if (!brand) {
    return { error: "Indica la marca de tu bicicleta." };
  }
  if (!bikeTypeSlug || !VALID_BIKE_TYPE_SLUGS.has(bikeTypeSlug)) {
    return { error: "Selecciona el tipo de bicicleta (obligatorio)." };
  }

  const brakeType = VALID_BRAKE_TYPES.has(brakeRaw) ? brakeRaw : "no_se";
  const drivetrainType = VALID_DRIVETRAIN_TYPES.has(drivetrainRaw)
    ? drivetrainRaw
    : "no_se";

  const payload = {
    brand,
    model: model || null,
    nickname: nickname || null,
    bike_type_slug: bikeTypeSlug,
    brake_type: brakeType,
    drivetrain_type: drivetrainType,
  };

  if (bikeIdRaw) {
    const bikeId = Number(bikeIdRaw);
    if (!Number.isInteger(bikeId) || bikeId <= 0) {
      return { error: "Identificador de bicicleta inválido." };
    }
    const { error } = await supabase
      .from("bikes")
      .update(payload)
      .eq("id", bikeId)
      .eq("user_id", user.id);

    if (error) {
      return { error: "No pudimos actualizar tu bicicleta. Inténtalo nuevamente." };
    }

    revalidatePath("/mi-perfil");
    revalidatePath("/mi-cuenta");
    return { success: "Bicicleta actualizada." };
  }

  const { error } = await supabase.from("bikes").insert({
    ...payload,
    user_id: user.id,
  });

  if (error) {
    return { error: "No pudimos agregar tu bicicleta. Inténtalo nuevamente." };
  }

  revalidatePath("/mi-perfil");
  revalidatePath("/mi-cuenta");
  return { success: "Bicicleta agregada a tu perfil." };
}

export async function archiveBikeAction(
  bikeId: number
): Promise<{ error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Sesión expirada." };
  }

  const { error } = await supabase
    .from("bikes")
    .update({ archived_at: new Date().toISOString() })
    .eq("id", bikeId)
    .eq("user_id", user.id);

  if (error) {
    return { error: "No pudimos archivar la bicicleta." };
  }

  revalidatePath("/mi-perfil");
  revalidatePath("/mi-cuenta");
  return {};
}

export async function restoreBikeAction(
  bikeId: number
): Promise<{ error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Sesión expirada." };
  }

  const { error } = await supabase
    .from("bikes")
    .update({ archived_at: null })
    .eq("id", bikeId)
    .eq("user_id", user.id);

  if (error) {
    return { error: "No pudimos restaurar la bicicleta." };
  }

  revalidatePath("/mi-perfil");
  revalidatePath("/mi-cuenta");
  return {};
}
