"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { BIKE_TYPES, COMMUNES } from "@/lib/catalog";
import {
  isValidChileanMobileDigits,
  sanitizeChileanMobileDigits,
  toStoredChileanPhone,
} from "@/lib/auth/validation";

export interface ProfileActionState {
  error?: string;
  success?: string;
  profile?: {
    full_name: string;
    phone: string | null;
    preferred_commune_slug: string | null;
    preferred_notification_channel: string;
  };
}

export interface AvatarActionState {
  error?: string;
  success?: string;
  avatarUrl?: string | null;
}

export interface ChangePasswordActionState {
  error?: string;
  success?: string;
  fieldErrors?: {
    current_password?: string;
    new_password?: string;
    confirm_password?: string;
  };
}

export interface BikeActionState {
  error?: string;
  success?: string;
}

const MAX_AVATAR_BYTES = 60 * 1024;
const ALLOWED_AVATAR_UPLOAD_TYPES = new Map<string, string>([
  ["image/webp", "webp"],
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
]);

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

  const hasSplitName =
    formData.has("first_name") || formData.has("last_name");
  const firstName = String(formData.get("first_name") ?? "").trim();
  const lastName = String(formData.get("last_name") ?? "").trim();
  const rawFullName = String(formData.get("full_name") ?? "").trim();

  let fullName = rawFullName;
  if (hasSplitName) {
    if (firstName.length < 2) {
      return { error: "Ingresa tu nombre (mínimo 2 caracteres)." };
    }
    if (lastName.length < 2) {
      return { error: "Ingresa tu apellido (mínimo 2 caracteres)." };
    }
    fullName = `${firstName} ${lastName}`;
  } else if (!fullName || fullName.length < 2) {
    return { error: "Ingresa tu nombre completo." };
  }

  const rawPhone = String(formData.get("phone") ?? "").trim();
  let normalizedPhone: string | null = null;
  if (rawPhone) {
    const digits = sanitizeChileanMobileDigits(rawPhone);
    if (!isValidChileanMobileDigits(digits)) {
      return {
        error:
          "Ingresa un número móvil chileno de 9 dígitos (ej. 9 1234 5678).",
      };
    }
    normalizedPhone = toStoredChileanPhone(digits);
  }

  const communeRaw = String(formData.get("preferred_commune_slug") ?? "").trim();
  const channelRaw = String(
    formData.get("preferred_notification_channel") ?? "email"
  ).trim();

  const preferredCommuneSlug =
    communeRaw && VALID_COMMUNE_SLUGS.has(communeRaw) ? communeRaw : null;
  const preferredChannel = VALID_NOTIFICATION_CHANNELS.has(channelRaw)
    ? channelRaw
    : "email";

  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: fullName,
      phone: normalizedPhone,
      preferred_commune_slug: preferredCommuneSlug,
      preferred_notification_channel: preferredChannel,
    })
    .eq("id", user.id);

  if (error) {
    return { error: "No pudimos actualizar tus datos. Inténtalo nuevamente." };
  }

  const userMetadata: Record<string, string | null> = {
    full_name: fullName,
    phone: normalizedPhone,
  };
  if (hasSplitName) {
    userMetadata.first_name = firstName;
    userMetadata.last_name = lastName;
  }

  await supabase.auth.updateUser({
    data: userMetadata,
  });

  revalidatePath("/mi-perfil");
  revalidatePath("/mi-cuenta");
  revalidatePath("/", "layout");

  return {
    success: "Tus datos personales quedaron actualizados.",
    profile: {
      full_name: fullName,
      phone: normalizedPhone,
      preferred_commune_slug: preferredCommuneSlug,
      preferred_notification_channel: preferredChannel,
    },
  };
}

export async function uploadAvatarAction(
  formData: FormData
): Promise<AvatarActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Tu sesión expiró. Vuelve a ingresar para subir una foto." };
  }

  const file = formData.get("avatar");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Selecciona una imagen válida." };
  }

  if (file.size > MAX_AVATAR_BYTES) {
    return { error: "La imagen optimizada supera los 60 KB permitidos." };
  }

  const ext = ALLOWED_AVATAR_UPLOAD_TYPES.get(file.type);
  if (!ext) {
    return { error: "Formato no permitido. Usa WebP, JPG o PNG." };
  }

  const { data: existingFiles } = await supabase.storage
    .from("avatars")
    .list(user.id);

  const objectPath = `${user.id}/avatar-${Date.now()}.${ext}`;
  const fileBuffer = await file.arrayBuffer();

  const { error: uploadError } = await supabase.storage
    .from("avatars")
    .upload(objectPath, fileBuffer, {
      contentType: file.type,
      cacheControl: "31536000",
      upsert: true,
    });

  if (uploadError) {
    return {
      error: "No pudimos subir tu foto de perfil. Inténtalo nuevamente.",
    };
  }

  if (existingFiles && existingFiles.length > 0) {
    const stalePaths = existingFiles
      .map((item) => `${user.id}/${item.name}`)
      .filter((path) => path !== objectPath);
    if (stalePaths.length > 0) {
      await supabase.storage.from("avatars").remove(stalePaths);
    }
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from("avatars").getPublicUrl(objectPath);

  const { error: profileError } = await supabase
    .from("profiles")
    .update({ avatar_url: publicUrl })
    .eq("id", user.id);

  if (profileError) {
    return { error: "Subimos la foto, pero no pudimos guardarla en tu perfil." };
  }

  await supabase.auth.updateUser({
    data: { avatar_url: publicUrl },
  });

  revalidatePath("/", "layout");
  revalidatePath("/mi-cuenta");
  revalidatePath("/mi-perfil");

  return {
    success: "Foto de perfil actualizada.",
    avatarUrl: publicUrl,
  };
}

export async function removeAvatarAction(): Promise<AvatarActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Tu sesión expiró. Vuelve a ingresar." };
  }

  const { data: existingFiles } = await supabase.storage
    .from("avatars")
    .list(user.id);

  if (existingFiles && existingFiles.length > 0) {
    const paths = existingFiles.map((item) => `${user.id}/${item.name}`);
    await supabase.storage.from("avatars").remove(paths);
  }

  const { error: profileError } = await supabase
    .from("profiles")
    .update({ avatar_url: null })
    .eq("id", user.id);

  if (profileError) {
    return { error: "No pudimos quitar tu foto de perfil. Inténtalo nuevamente." };
  }

  await supabase.auth.updateUser({
    data: { avatar_url: null },
  });

  revalidatePath("/", "layout");
  revalidatePath("/mi-cuenta");
  revalidatePath("/mi-perfil");

  return {
    success: "Foto de perfil eliminada.",
    avatarUrl: null,
  };
}

export async function changePasswordAction(
  _prevState: ChangePasswordActionState,
  formData: FormData
): Promise<ChangePasswordActionState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !user.email) {
    return {
      error: "Tu sesión expiró. Vuelve a ingresar para cambiar tu contraseña.",
    };
  }

  const currentPassword = String(formData.get("current_password") ?? "");
  const newPassword = String(formData.get("new_password") ?? "");
  const confirmPassword = String(formData.get("confirm_password") ?? "");

  const fieldErrors: NonNullable<ChangePasswordActionState["fieldErrors"]> = {};
  if (!currentPassword) {
    fieldErrors.current_password = "Ingresa tu contraseña actual.";
  }
  if (newPassword.length < 8) {
    fieldErrors.new_password =
      "La nueva contraseña debe tener al menos 8 caracteres.";
  } else if (currentPassword && newPassword === currentPassword) {
    fieldErrors.new_password =
      "La nueva contraseña debe ser distinta a la actual.";
  }
  if (!confirmPassword) {
    fieldErrors.confirm_password = "Confirma tu nueva contraseña.";
  } else if (newPassword !== confirmPassword) {
    fieldErrors.confirm_password = "Las contraseñas no coinciden.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      error:
        Object.values(fieldErrors)[0] ??
        "Revisa los campos marcados para continuar.",
      fieldErrors,
    };
  }

  const { error: verifyError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: currentPassword,
  });

  if (verifyError) {
    return {
      error: "La contraseña actual no es correcta.",
      fieldErrors: {
        current_password: "La contraseña actual no es correcta.",
      },
    };
  }

  const { error: updateError } = await supabase.auth.updateUser({
    password: newPassword,
  });

  if (updateError) {
    return {
      error:
        "No pudimos actualizar tu contraseña. Verifica que cumpla los requisitos.",
    };
  }

  return {
    success: "Tu contraseña se actualizó correctamente.",
  };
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
