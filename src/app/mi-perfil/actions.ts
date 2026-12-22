"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { BIKE_TYPES, COMMUNES } from "@/lib/catalog";
import { VALID_EQUIPMENT_FLAG_KEYS } from "@/lib/maintenance/schedule-catalog";
import {
  sendBikeTransferAcceptedEmail,
  sendBikeTransferReceivedEmail,
  sendBikeTransferRejectedEmail,
} from "@/lib/email/resend";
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

export interface BikeTransferActionResult {
  error?: string;
  success?: string;
}

const MAX_AVATAR_BYTES = 60 * 1024;
const ALLOWED_AVATAR_UPLOAD_TYPES = new Map<string, string>([
  ["image/webp", "webp"],
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
]);

const BIKE_PHOTOS_BUCKET = "bike-photos";
const MAX_BIKE_PHOTO_BYTES = 380 * 1024;
const ALLOWED_BIKE_PHOTO_UPLOAD_TYPES = new Map<string, string>([
  ["image/webp", "webp"],
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
]);

function extractOwnedBikePhotoPath(
  publicUrl: string | null | undefined,
  userId: string
): string | null {
  if (!publicUrl) return null;
  const marker = `/storage/v1/object/public/${BIKE_PHOTOS_BUCKET}/`;
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return null;
  const rawPath = publicUrl.slice(idx + marker.length).split("?")[0];
  let decodedPath: string;
  try {
    decodedPath = decodeURIComponent(rawPath);
  } catch {
    decodedPath = rawPath;
  }
  return decodedPath.startsWith(`${userId}/`) ? decodedPath : null;
}

async function hasPendingBikeTransfer(
  supabase: Awaited<ReturnType<typeof createClient>>,
  bikeId: number
): Promise<boolean> {
  const { data } = await supabase
    .from("bike_transfers")
    .select("id")
    .eq("bike_id", bikeId)
    .eq("status", "pending")
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  return Boolean(data);
}

const VALID_BIKE_TYPE_SLUGS = new Set(BIKE_TYPES.map((b) => b.slug));
const VALID_COMMUNE_SLUGS = new Set(COMMUNES.map((c) => c.slug));
const VALID_BRAKE_TYPES = new Set(["mecanico", "hidraulico", "no_se"]);
const VALID_DRIVETRAIN_TYPES = new Set(["mecanica", "electronica", "no_se"]);
const VALID_USAGE_CONDITIONS = new Set(["normal", "severo"]);
const VALID_MAINTENANCE_ACTIONS = new Set(["inspeccion", "servicio", "cambio"]);
const VALID_NOTIFICATION_CHANNELS = new Set(["email", "whatsapp", "both"]);
const MAX_ODOMETER_KM = 500_000;

export interface BikeMaintenanceActionResult {
  error?: string;
  success?: string;
}

function parseOptionalOdometerKm(
  raw: string
): { value: number | null; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { value: null };
  const parsed = Number(trimmed);
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > MAX_ODOMETER_KM) {
    return {
      value: null,
      error: `Ingresa un kilometraje válido (número entero entre 0 y ${MAX_ODOMETER_KM.toLocaleString("es-CL")} km).`,
    };
  }
  return { value: parsed };
}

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
  const usageConditionRaw = String(formData.get("usage_condition") ?? "normal").trim();
  const hasOdometerField = formData.has("odometer_km");
  const odometerParsed = hasOdometerField
    ? parseOptionalOdometerKm(String(formData.get("odometer_km") ?? ""))
    : { value: null };
  const photoEntry = formData.get("photo");
  const removePhoto = String(formData.get("remove_photo") ?? "") === "1";

  if (odometerParsed.error) {
    return { error: odometerParsed.error };
  }

  const photoFile =
    photoEntry instanceof File && photoEntry.size > 0 ? photoEntry : null;

  if (photoFile) {
    if (photoFile.size > MAX_BIKE_PHOTO_BYTES) {
      return {
        error: "La foto de la bicicleta supera el límite de 380 KB permitidos.",
      };
    }
    if (!ALLOWED_BIKE_PHOTO_UPLOAD_TYPES.has(photoFile.type)) {
      return { error: "Formato de foto no permitido. Usa WebP, JPG o PNG." };
    }
  }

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
  const usageCondition = VALID_USAGE_CONDITIONS.has(usageConditionRaw)
    ? usageConditionRaw
    : "normal";

  const payload = {
    brand,
    model: model || null,
    nickname: nickname || null,
    bike_type_slug: bikeTypeSlug,
    brake_type: brakeType,
    drivetrain_type: drivetrainType,
    usage_condition: usageCondition,
  };

  async function uploadBikePhoto(
    file: File,
    tag: string
  ): Promise<{ objectPath: string; publicUrl: string } | { error: string }> {
    const ext = ALLOWED_BIKE_PHOTO_UPLOAD_TYPES.get(file.type) ?? "webp";
    const objectPath = `${user!.id}/bike-${tag}-${Date.now()}.${ext}`;
    const fileBuffer = await file.arrayBuffer();
    const { error: uploadError } = await supabase.storage
      .from(BIKE_PHOTOS_BUCKET)
      .upload(objectPath, fileBuffer, {
        contentType: file.type,
        cacheControl: "31536000",
        upsert: true,
      });

    if (uploadError) {
      return {
        error: "No pudimos subir la foto de tu bicicleta. Inténtalo nuevamente.",
      };
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from(BIKE_PHOTOS_BUCKET).getPublicUrl(objectPath);

    return { objectPath, publicUrl };
  }

  if (bikeIdRaw) {
    const bikeId = Number(bikeIdRaw);
    if (!Number.isInteger(bikeId) || bikeId <= 0) {
      return { error: "Identificador de bicicleta inválido." };
    }

    const { data: existingBike, error: fetchError } = await supabase
      .from("bikes")
      .select("id, photo_path, odometer_km")
      .eq("id", bikeId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (fetchError || !existingBike) {
      return { error: "No encontramos esa bicicleta en tu cuenta." };
    }

    if (await hasPendingBikeTransfer(supabase, bikeId)) {
      return {
        error:
          "Esta bicicleta tiene una transferencia pendiente. Cancélala primero para poder editarla.",
      };
    }

    let uploaded: { objectPath: string; publicUrl: string } | null = null;
    if (photoFile) {
      const uploadResult = await uploadBikePhoto(photoFile, String(bikeId));
      if ("error" in uploadResult) {
        return { error: uploadResult.error };
      }
      uploaded = uploadResult;
    }

    const updatePayload: typeof payload & {
      photo_path?: string | null;
      odometer_km?: number;
      odometer_source?: string;
      odometer_updated_at?: string;
    } = {
      ...payload,
    };
    if (hasOdometerField) {
      const nextOdometerKm = odometerParsed.value ?? 0;
      if (nextOdometerKm !== (existingBike.odometer_km ?? 0)) {
        updatePayload.odometer_km = nextOdometerKm;
        updatePayload.odometer_source = "manual";
        updatePayload.odometer_updated_at = new Date().toISOString();
      }
    }
    if (uploaded) {
      updatePayload.photo_path = uploaded.publicUrl;
    } else if (removePhoto) {
      updatePayload.photo_path = null;
    }

    const { error } = await supabase
      .from("bikes")
      .update(updatePayload)
      .eq("id", bikeId)
      .eq("user_id", user.id);

    if (error) {
      if (uploaded) {
        await supabase.storage
          .from(BIKE_PHOTOS_BUCKET)
          .remove([uploaded.objectPath]);
      }
      return { error: "No pudimos actualizar tu bicicleta. Inténtalo nuevamente." };
    }

    if ((uploaded || removePhoto) && existingBike.photo_path) {
      const oldPath = extractOwnedBikePhotoPath(existingBike.photo_path, user.id);
      if (oldPath && oldPath !== uploaded?.objectPath) {
        await supabase.storage.from(BIKE_PHOTOS_BUCKET).remove([oldPath]);
      }
    }

    revalidatePath("/mi-perfil");
    revalidatePath("/mi-cuenta");
    return { success: "Bicicleta actualizada." };
  }

  let uploaded: { objectPath: string; publicUrl: string } | null = null;
  if (photoFile) {
    const uploadResult = await uploadBikePhoto(photoFile, "new");
    if ("error" in uploadResult) {
      return { error: uploadResult.error };
    }
    uploaded = uploadResult;
  }

  const nowIso = new Date().toISOString();
  const hasInitialOdometer = odometerParsed.value !== null;

  const { error } = await supabase.from("bikes").insert({
    ...payload,
    user_id: user.id,
    photo_path: uploaded?.publicUrl ?? null,
    odometer_km: hasInitialOdometer ? odometerParsed.value : 0,
    odometer_source: "manual",
    odometer_updated_at: hasInitialOdometer ? nowIso : null,
    maintenance_started_at: nowIso,
    maintenance_baseline_km: 0,
  });

  if (error) {
    if (uploaded) {
      await supabase.storage
        .from(BIKE_PHOTOS_BUCKET)
        .remove([uploaded.objectPath]);
    }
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

  if (await hasPendingBikeTransfer(supabase, bikeId)) {
    return {
      error:
        "Esta bicicleta tiene una transferencia pendiente. Cancélala primero para poder archivarla.",
    };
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

export async function initiateBikeTransferAction(
  bikeId: number,
  recipientEmail: string,
  message?: string
): Promise<BikeTransferActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      error: "Tu sesión expiró. Vuelve a ingresar para transferir una bicicleta.",
    };
  }

  if (!Number.isInteger(bikeId) || bikeId <= 0) {
    return { error: "Identificador de bicicleta inválido." };
  }

  const trimmedEmail = recipientEmail.trim().toLowerCase();
  if (!trimmedEmail) {
    return { error: "Ingresa el correo electrónico de la persona destinataria." };
  }

  const trimmedMessage = message?.trim() || undefined;

  const { data, error } = await supabase.rpc("initiate_bike_transfer", {
    p_bike_id: bikeId,
    p_recipient_email: trimmedEmail,
    p_message: trimmedMessage,
  });

  if (error) {
    return {
      error: error.message || "No pudimos iniciar la transferencia de tu bicicleta.",
    };
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (row?.recipient_email) {
    try {
      await sendBikeTransferReceivedEmail(row.recipient_email, {
        recipientName: row.recipient_name,
        senderName: row.sender_name,
        bikeBrand: row.bike_brand,
        bikeModel: row.bike_model,
        bikeNickname: row.bike_nickname,
        bikeTypeSlug: row.bike_type_slug,
        completedServicesCount: Number(row.completed_services_count ?? 0),
        message: trimmedMessage ?? null,
        expiresAtIso: row.expires_at,
      });
    } catch (emailErr) {
      console.warn(
        "[icibici] No se pudo enviar el correo de transferencia recibida:",
        emailErr
      );
    }
  }

  revalidatePath("/mi-perfil");
  revalidatePath("/mi-cuenta");
  return {
    success:
      "Solicitud enviada. La otra persona deberá aceptarla desde su cuenta de icibici (vence en 7 días).",
  };
}

export async function respondBikeTransferAction(
  transferId: number,
  accept: boolean
): Promise<BikeTransferActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      error: "Tu sesión expiró. Vuelve a ingresar para responder la transferencia.",
    };
  }

  if (!Number.isInteger(transferId) || transferId <= 0) {
    return { error: "Identificador de transferencia inválido." };
  }

  const { data, error } = await supabase.rpc("respond_bike_transfer", {
    p_transfer_id: transferId,
    p_accept: accept,
  });

  if (error) {
    return {
      error: error.message || "No pudimos procesar tu respuesta.",
    };
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row) {
    return { error: "No encontramos el detalle de esta transferencia." };
  }

  if (row.outcome === "expired") {
    revalidatePath("/mi-perfil");
    revalidatePath("/mi-cuenta");
    return {
      error: "Esta solicitud de transferencia venció (plazo máximo de 7 días).",
    };
  }

  if (
    row.outcome === "accepted" &&
    row.old_photo_path &&
    row.from_user_id &&
    row.to_user_id
  ) {
    try {
      const admin = createAdminClient();
      const oldStoragePath = extractOwnedBikePhotoPath(
        row.old_photo_path,
        row.from_user_id
      );
      if (admin && oldStoragePath) {
        const ext = oldStoragePath.split(".").pop()?.toLowerCase() || "webp";
        const newStoragePath = `${row.to_user_id}/bike-${row.bike_id}-${Date.now()}.${ext}`;
        const { error: copyError } = await admin.storage
          .from(BIKE_PHOTOS_BUCKET)
          .copy(oldStoragePath, newStoragePath);
        if (!copyError) {
          const {
            data: { publicUrl },
          } = admin.storage.from(BIKE_PHOTOS_BUCKET).getPublicUrl(newStoragePath);
          const { error: photoUpdateError } = await admin
            .from("bikes")
            .update({ photo_path: publicUrl })
            .eq("id", row.bike_id)
            .eq("user_id", row.to_user_id);
          if (!photoUpdateError) {
            await admin.storage.from(BIKE_PHOTOS_BUCKET).remove([oldStoragePath]);
          } else {
            await admin.storage.from(BIKE_PHOTOS_BUCKET).remove([newStoragePath]);
          }
        }
      }
    } catch (storageErr) {
      console.warn(
        "[icibici] No se pudo reubicar la foto de la bicicleta transferida:",
        storageErr
      );
    }
  }

  if (row.sender_email) {
    try {
      const emailPayload = {
        senderName: row.sender_name || "ciclista",
        recipientName: row.recipient_name || "Un ciclista de icibici",
        bikeBrand: row.bike_brand || "Bicicleta",
        bikeModel: row.bike_model,
        bikeNickname: row.bike_nickname,
      };
      if (row.outcome === "accepted") {
        await sendBikeTransferAcceptedEmail(row.sender_email, emailPayload);
      } else if (row.outcome === "rejected") {
        await sendBikeTransferRejectedEmail(row.sender_email, emailPayload);
      }
    } catch (emailErr) {
      console.warn(
        "[icibici] No se pudo enviar el correo de respuesta de transferencia:",
        emailErr
      );
    }
  }

  revalidatePath("/mi-perfil");
  revalidatePath("/mi-cuenta");
  return {
    success:
      row.outcome === "accepted"
        ? "Bicicleta aceptada. Ya forma parte de tu cuenta junto con su hoja de vida técnica."
        : "Transferencia rechazada.",
  };
}

export async function cancelBikeTransferAction(
  transferId: number
): Promise<BikeTransferActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Tu sesión expiró. Vuelve a ingresar." };
  }

  if (!Number.isInteger(transferId) || transferId <= 0) {
    return { error: "Identificador de transferencia inválido." };
  }

  const { error } = await supabase.rpc("cancel_bike_transfer", {
    p_transfer_id: transferId,
  });

  if (error) {
    return {
      error: error.message || "No pudimos cancelar la transferencia.",
    };
  }

  revalidatePath("/mi-perfil");
  revalidatePath("/mi-cuenta");
  return { success: "Transferencia cancelada." };
}

export async function updateBikeMaintenanceSettingsAction(input: {
  bikeId: number;
  odometerKm?: number;
  usageCondition?: "normal" | "severo";
  equipmentFlags?: Record<string, boolean>;
}): Promise<BikeMaintenanceActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Tu sesión expiró. Vuelve a ingresar para guardar cambios." };
  }

  if (!Number.isInteger(input.bikeId) || input.bikeId <= 0) {
    return { error: "Identificador de bicicleta inválido." };
  }

  if (await hasPendingBikeTransfer(supabase, input.bikeId)) {
    return {
      error:
        "Esta bicicleta tiene una transferencia pendiente y no puede editarse ahora.",
    };
  }

  const updatePayload: {
    odometer_km?: number;
    odometer_source?: string;
    odometer_updated_at?: string;
    usage_condition?: string;
    equipment_flags?: Record<string, boolean>;
  } = {};

  if (input.odometerKm !== undefined) {
    if (
      !Number.isInteger(input.odometerKm) ||
      input.odometerKm < 0 ||
      input.odometerKm > MAX_ODOMETER_KM
    ) {
      return {
        error: `Ingresa un kilometraje entre 0 y ${MAX_ODOMETER_KM.toLocaleString("es-CL")} km.`,
      };
    }
    updatePayload.odometer_km = input.odometerKm;
    updatePayload.odometer_source = "manual";
    updatePayload.odometer_updated_at = new Date().toISOString();
  }

  if (input.usageCondition !== undefined) {
    if (!VALID_USAGE_CONDITIONS.has(input.usageCondition)) {
      return { error: "Condición de uso inválida." };
    }
    updatePayload.usage_condition = input.usageCondition;
  }

  if (input.equipmentFlags !== undefined) {
    const cleanFlags: Record<string, boolean> = {};
    for (const [key, val] of Object.entries(input.equipmentFlags)) {
      if (VALID_EQUIPMENT_FLAG_KEYS.has(key) && typeof val === "boolean") {
        cleanFlags[key] = val;
      }
    }
    updatePayload.equipment_flags = cleanFlags;
  }

  if (Object.keys(updatePayload).length === 0) {
    return { success: "Sin cambios por guardar." };
  }

  const { error } = await supabase
    .from("bikes")
    .update(updatePayload)
    .eq("id", input.bikeId)
    .eq("user_id", user.id);

  if (error) {
    return {
      error: "No pudimos actualizar la configuración de la pauta. Inténtalo nuevamente.",
    };
  }

  revalidatePath("/mi-cuenta");
  return { success: "Configuración de pauta actualizada." };
}

export async function logBikeComponentMaintenanceAction(input: {
  bikeId: number;
  componentKey: string;
  componentLabel: string;
  actionPerformed: "cambio" | "servicio" | "inspeccion";
  note?: string;
}): Promise<BikeMaintenanceActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Tu sesión expiró. Vuelve a ingresar para registrar la mantención." };
  }

  if (!Number.isInteger(input.bikeId) || input.bikeId <= 0) {
    return { error: "Identificador de bicicleta inválido." };
  }

  const componentKey = input.componentKey.trim();
  const componentLabel = input.componentLabel.trim();
  if (!componentKey || !componentLabel) {
    return { error: "Falta identificar el componente." };
  }

  if (!VALID_MAINTENANCE_ACTIONS.has(input.actionPerformed)) {
    return { error: "Tipo de mantención inválido." };
  }

  const cleanNote = input.note?.trim().slice(0, 240) || null;

  const { data: bike, error: bikeError } = await supabase
    .from("bikes")
    .select("id, odometer_km")
    .eq("id", input.bikeId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (bikeError || !bike) {
    return { error: "No encontramos esa bicicleta en tu cuenta." };
  }

  if (await hasPendingBikeTransfer(supabase, input.bikeId)) {
    return {
      error:
        "Esta bicicleta tiene una transferencia pendiente y no admite cambios ahora.",
    };
  }

  const nowIso = new Date().toISOString();
  const currentKm = Math.max(0, bike.odometer_km ?? 0);

  const { error } = await supabase.from("bike_component_statuses").upsert(
    {
      bike_id: input.bikeId,
      user_id: user.id,
      component_key: componentKey,
      component_label: componentLabel,
      status: "bien",
      note: cleanNote,
      workshop_name: null,
      source: "cyclist",
      action_performed: input.actionPerformed,
      last_serviced_km: currentKm,
      last_serviced_at: nowIso,
      checked_at: nowIso,
    },
    { onConflict: "bike_id,component_key" }
  );

  if (error) {
    return {
      error: "No pudimos registrar la mantención de esta pieza. Inténtalo nuevamente.",
    };
  }

  revalidatePath("/mi-cuenta");
  return {
    success:
      input.actionPerformed === "cambio"
        ? `${componentLabel}: cambio registrado.`
        : `${componentLabel}: mantención registrada.`,
  };
}

export async function resetCyclistComponentLogAction(input: {
  bikeId: number;
  componentKey: string;
}): Promise<BikeMaintenanceActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Tu sesión expiró. Vuelve a ingresar." };
  }

  if (!Number.isInteger(input.bikeId) || input.bikeId <= 0) {
    return { error: "Identificador de bicicleta inválido." };
  }

  const componentKey = input.componentKey.trim();
  if (!componentKey) {
    return { error: "Identificador de pieza inválido." };
  }

  if (await hasPendingBikeTransfer(supabase, input.bikeId)) {
    return {
      error:
        "Esta bicicleta tiene una transferencia pendiente y no admite cambios ahora.",
    };
  }

  const { error } = await supabase
    .from("bike_component_statuses")
    .delete()
    .eq("bike_id", input.bikeId)
    .eq("user_id", user.id)
    .eq("component_key", componentKey)
    .eq("source", "cyclist");

  if (error) {
    return { error: "No pudimos deshacer el registro manual." };
  }

  revalidatePath("/mi-cuenta");
  return { success: "Registro manual eliminado." };
}
