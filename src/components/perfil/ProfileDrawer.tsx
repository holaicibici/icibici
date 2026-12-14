"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Camera,
  Check,
  CheckCircle2,
  KeyRound,
  Loader2,
  LogOut,
  Trash2,
  User,
  X,
} from "lucide-react";
import {
  changePasswordAction,
  removeAvatarAction,
  updateProfileAction,
  uploadAvatarAction,
  type ChangePasswordActionState,
  type ProfileActionState,
} from "@/app/mi-perfil/actions";
import { ChilePhoneInput } from "@/components/auth/ChilePhoneInput";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { UserAvatar } from "@/components/ui/UserAvatar";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  isValidChileanMobileDigits,
  sanitizeChileanMobileDigits,
} from "@/lib/auth/validation";
import { COMMUNES } from "@/lib/catalog";
import { optimizeAvatarImage } from "@/lib/media/avatar-optimizer";
import { cn } from "@/lib/utils";

export type ProfileDrawerTab = "perfil" | "seguridad";

export interface ProfileDrawerUser {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  preferredCommuneSlug: string | null;
  preferredNotificationChannel: string;
  avatarUrl: string | null;
  role: string;
}

const OPEN_PROFILE_DRAWER_EVENT = "icibici:open-profile-drawer";

/** Dispatches a global event to open the Navbar ProfileDrawer from any client button. */
export function openProfileDrawer(tab: ProfileDrawerTab = "perfil") {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<{ tab: ProfileDrawerTab }>(OPEN_PROFILE_DRAWER_EVENT, {
      detail: { tab },
    })
  );
}

export { OPEN_PROFILE_DRAWER_EVENT };

function splitFullName(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: "", lastName: "" };
  if (parts.length === 1) return { firstName: parts[0], lastName: "" };
  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(" "),
  };
}

function computeInitials(fullName?: string | null, email?: string | null): string {
  const source = (fullName || "").trim();
  if (source) {
    const parts = source.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return source.slice(0, 2).toUpperCase();
  }
  return (email || "IB").slice(0, 2).toUpperCase();
}

function subscribeDesktopMedia(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia("(min-width: 768px)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getDesktopSnapshot() {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(min-width: 768px)").matches;
}

function getDesktopServerSnapshot() {
  return true;
}

interface ProfileDrawerBodyProps {
  user: ProfileDrawerUser;
  activeTab: ProfileDrawerTab;
  onTabChange: (tab: ProfileDrawerTab) => void;
  onProfileUpdated: (patch: Partial<ProfileDrawerUser>) => void;
}

function ProfileDrawerBody({
  user,
  activeTab,
  onTabChange,
  onProfileUpdated,
}: ProfileDrawerBodyProps) {
  const router = useRouter();
  const initialNames = splitFullName(user.fullName);

  const [firstName, setFirstName] = React.useState(initialNames.firstName);
  const [lastName, setLastName] = React.useState(initialNames.lastName);
  const [phoneDigits, setPhoneDigits] = React.useState(() =>
    sanitizeChileanMobileDigits(user.phone ?? "")
  );
  const [commune, setCommune] = React.useState(user.preferredCommuneSlug ?? "");
  const [channel, setChannel] = React.useState(
    user.preferredNotificationChannel || "email"
  );
  const [profileState, setProfileState] = React.useState<ProfileActionState>({});
  const [isSavingProfile, setIsSavingProfile] = React.useState(false);

  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [avatarUrl, setAvatarUrl] = React.useState<string | null>(user.avatarUrl);
  const [avatarStatus, setAvatarStatus] = React.useState<{
    error?: string;
    info?: string;
  }>({});
  const [isUploadingAvatar, setIsUploadingAvatar] = React.useState(false);

  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [passwordState, setPasswordState] =
    React.useState<ChangePasswordActionState>({});
  const [isChangingPassword, setIsChangingPassword] = React.useState(false);

  const initials = computeInitials(
    `${firstName} ${lastName}`.trim() || user.fullName,
    user.email
  );
  const displayName =
    `${firstName} ${lastName}`.trim() || user.fullName || user.email || "Mi perfil";

  async function handleAvatarSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setAvatarStatus({});
    setIsUploadingAvatar(true);

    try {
      const optimized = await optimizeAvatarImage(file);
      const fd = new FormData();
      fd.set("avatar", optimized.file);

      const res = await uploadAvatarAction(fd);
      if (res.error) {
        setAvatarStatus({ error: res.error });
        return;
      }

      const nextUrl = res.avatarUrl ?? null;
      const kb = Math.max(1, Math.round(optimized.sizeBytes / 1024));
      setAvatarUrl(nextUrl);
      setAvatarStatus({
        info: `Foto actualizada y optimizada a ${kb} KB (${optimized.width}×${optimized.width} px).`,
      });
      onProfileUpdated({ avatarUrl: nextUrl });
      router.refresh();
    } catch (err) {
      setAvatarStatus({
        error:
          err instanceof Error
            ? err.message
            : "No pudimos optimizar ni subir la imagen seleccionada.",
      });
    } finally {
      setIsUploadingAvatar(false);
    }
  }

  async function handleRemoveAvatar() {
    setAvatarStatus({});
    setIsUploadingAvatar(true);
    try {
      const res = await removeAvatarAction();
      if (res.error) {
        setAvatarStatus({ error: res.error });
        return;
      }
      setAvatarUrl(null);
      setAvatarStatus({ info: "Foto eliminada. Volvimos a tus iniciales." });
      onProfileUpdated({ avatarUrl: null });
      router.refresh();
    } finally {
      setIsUploadingAvatar(false);
    }
  }

  async function handleProfileSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setProfileState({});

    if (phoneDigits.length > 0 && !isValidChileanMobileDigits(phoneDigits)) {
      setProfileState({
        error: "Ingresa un número móvil chileno de 9 dígitos (ej. 9 1234 5678).",
      });
      return;
    }

    setIsSavingProfile(true);
    try {
      const fd = new FormData(e.currentTarget);
      const res = await updateProfileAction({}, fd);
      setProfileState(res);
      if (res.success && res.profile) {
        onProfileUpdated({
          fullName: res.profile.full_name,
          phone: res.profile.phone,
          preferredCommuneSlug: res.profile.preferred_commune_slug,
          preferredNotificationChannel: res.profile.preferred_notification_channel,
        });
        router.refresh();
      }
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function handlePasswordSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPasswordState({});
    setIsChangingPassword(true);
    try {
      const fd = new FormData(e.currentTarget);
      const res = await changePasswordAction({}, fd);
      setPasswordState(res);
      if (res.success) {
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      }
    } finally {
      setIsChangingPassword(false);
    }
  }

  const hasMinPasswordLength = newPassword.length >= 8;
  const passwordsMatch =
    confirmPassword.length > 0 && newPassword === confirmPassword;

  return (
    <>
      <DrawerHeader className="bg-[#F7FBFE]/80 px-5 py-3.5 sm:px-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <UserAvatar
              avatarUrl={avatarUrl}
              initials={initials}
              alt={displayName}
              size="md"
              className="h-11 w-11 text-sm"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <DrawerTitle className="truncate">{displayName}</DrawerTitle>
                {user.role === "workshop" && (
                  <Badge variant="ice">Taller</Badge>
                )}
                {user.role === "admin" && (
                  <Badge variant="navy">Admin</Badge>
                )}
              </div>
              <DrawerDescription className="truncate">
                {user.email}
              </DrawerDescription>
            </div>
          </div>

          <DrawerClose
            aria-label="Cerrar panel de perfil"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#ADE8F4] bg-white text-[#4A5872] transition-colors hover:border-[#0077B6] hover:text-[#023E8A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0077B6] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </DrawerClose>
        </div>

        {/* Segmented tabs */}
        <div
          role="tablist"
          aria-label="Secciones de perfil"
          className="mt-3 grid grid-cols-2 gap-1 rounded-2xl border border-[#ADE8F4] bg-white p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "perfil"}
            onClick={() => onTabChange("perfil")}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-colors cursor-pointer",
              activeTab === "perfil"
                ? "bg-[#023E8A] text-white shadow-xs"
                : "text-[#4A5872] hover:bg-[#F7FBFE] hover:text-[#023E8A]"
            )}
          >
            <User className="h-3.5 w-3.5" aria-hidden="true" />
            Perfil
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "seguridad"}
            onClick={() => onTabChange("seguridad")}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-colors cursor-pointer",
              activeTab === "seguridad"
                ? "bg-[#023E8A] text-white shadow-xs"
                : "text-[#4A5872] hover:bg-[#F7FBFE] hover:text-[#023E8A]"
            )}
          >
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            Seguridad
          </button>
        </div>
      </DrawerHeader>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6">
        {activeTab === "perfil" ? (
          <div role="tabpanel" className="space-y-4">
            {/* Foto de perfil */}
            <section className="rounded-2xl border border-[#ADE8F4] bg-[#F7FBFE] p-3.5">
              <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center">
                <UserAvatar
                  avatarUrl={avatarUrl}
                  initials={initials}
                  alt={displayName}
                  size="lg"
                  className="mx-auto h-14 w-14 text-base sm:mx-0"
                />
                <div className="min-w-0 flex-1 space-y-2 text-center sm:text-left">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#023E8A]">
                      Foto de perfil
                    </h3>
                    <p className="text-xs text-[#4A5872]">
                      JPG, PNG o WebP. Se optimiza automáticamente a máx. 60 KB.
                    </p>
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleAvatarSelect}
                    className="sr-only"
                    aria-label="Seleccionar foto de perfil"
                  />

                  <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isUploadingAvatar}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      {isUploadingAvatar ? (
                        <>
                          <Loader2
                            className="h-3.5 w-3.5 animate-spin"
                            aria-hidden="true"
                          />
                          Optimizando...
                        </>
                      ) : (
                        <>
                          <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                          {avatarUrl ? "Cambiar foto" : "Subir foto"}
                        </>
                      )}
                    </Button>

                    {avatarUrl && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={isUploadingAvatar}
                        onClick={handleRemoveAvatar}
                        className="text-rose-700 hover:bg-rose-50 hover:text-rose-800"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Quitar
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              {avatarStatus.error && (
                <div
                  role="alert"
                  className="mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-900"
                >
                  <AlertCircle
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600"
                    aria-hidden="true"
                  />
                  <span>{avatarStatus.error}</span>
                </div>
              )}

              {avatarStatus.info && (
                <div
                  role="status"
                  className="mt-3 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-900"
                >
                  <CheckCircle2
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600"
                    aria-hidden="true"
                  />
                  <span>{avatarStatus.info}</span>
                </div>
              )}
            </section>

            {/* Datos personales */}
            <form
              onSubmit={handleProfileSubmit}
              noValidate
              className="space-y-3"
            >
              {profileState.error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-900"
                >
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
                    aria-hidden="true"
                  />
                  <span>{profileState.error}</span>
                </div>
              )}

              {profileState.success && (
                <div
                  role="status"
                  className="flex items-start gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-medium text-emerald-900"
                >
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                    aria-hidden="true"
                  />
                  <span>{profileState.success}</span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="drawer-first-name"
                    className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                  >
                    Nombre *
                  </label>
                  <input
                    id="drawer-first-name"
                    name="first_name"
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => {
                      setFirstName(e.target.value);
                      if (profileState.error || profileState.success) {
                        setProfileState({});
                      }
                    }}
                    className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 font-sans text-base text-[#0B132B] transition-colors focus:border-[#0077B6] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#00B4D8]/20 sm:text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="drawer-last-name"
                    className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                  >
                    Apellido *
                  </label>
                  <input
                    id="drawer-last-name"
                    name="last_name"
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => {
                      setLastName(e.target.value);
                      if (profileState.error || profileState.success) {
                        setProfileState({});
                      }
                    }}
                    className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3.5 font-sans text-base text-[#0B132B] transition-colors focus:border-[#0077B6] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#00B4D8]/20 sm:text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="drawer-email"
                  className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                >
                  Correo electrónico
                </label>
                <input
                  id="drawer-email"
                  type="email"
                  value={user.email}
                  disabled
                  className="h-11 w-full rounded-xl border border-[#E6EFF6] bg-[#F7FBFE]/80 px-3.5 font-sans text-base text-[#4A5872] sm:text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="drawer-phone"
                  className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                >
                  <span>Teléfono móvil</span>
                  <span className="font-normal lowercase text-[#4A5872]">
                    (opcional)
                  </span>
                </label>
                <ChilePhoneInput
                  id="drawer-phone"
                  name="phone"
                  digits={phoneDigits}
                  onDigitsChange={(next) => {
                    setPhoneDigits(next);
                    if (profileState.error || profileState.success) {
                      setProfileState({});
                    }
                  }}
                />
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="drawer-commune"
                    className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                  >
                    Comuna habitual
                  </label>
                  <select
                    id="drawer-commune"
                    name="preferred_commune_slug"
                    value={commune}
                    onChange={(e) => setCommune(e.target.value)}
                    className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 font-sans text-base text-[#0B132B] focus:border-[#0077B6] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#00B4D8]/20 sm:text-sm"
                  >
                    <option value="">Selecciona una comuna</option>
                    {COMMUNES.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="drawer-channel"
                    className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                  >
                    Canal de aviso
                  </label>
                  <select
                    id="drawer-channel"
                    name="preferred_notification_channel"
                    value={channel}
                    onChange={(e) => setChannel(e.target.value)}
                    className="h-11 w-full rounded-xl border border-[#ADE8F4] bg-[#F7FBFE] px-3 font-sans text-base text-[#0B132B] focus:border-[#0077B6] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#00B4D8]/20 sm:text-sm"
                  >
                    <option value="email">Correo electrónico</option>
                    <option value="whatsapp">WhatsApp</option>
                    <option value="both">Correo y WhatsApp</option>
                  </select>
                </div>
              </div>

              <Button
                type="submit"
                size="md"
                disabled={isSavingProfile}
                className="w-full"
              >
                {isSavingProfile ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                    Guardando cambios...
                  </>
                ) : (
                  "Guardar cambios"
                )}
              </Button>
            </form>
          </div>
        ) : (
          <div role="tabpanel" className="space-y-4">
            <section className="space-y-3.5">
              <div>
                <h3 className="text-base font-extrabold text-[#023E8A]">
                  Cambiar contraseña
                </h3>
                <p className="mt-0.5 text-xs text-[#4A5872]">
                  Confirma tu contraseña actual antes de definir una nueva.
                </p>
              </div>

              {passwordState.error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-900"
                >
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
                    aria-hidden="true"
                  />
                  <span>{passwordState.error}</span>
                </div>
              )}

              {passwordState.success && (
                <div
                  role="status"
                  className="flex items-start gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-medium text-emerald-900"
                >
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                    aria-hidden="true"
                  />
                  <span>{passwordState.success}</span>
                </div>
              )}

              <form
                onSubmit={handlePasswordSubmit}
                noValidate
                className="space-y-3.5"
              >
                <div className="space-y-1.5">
                  <label
                    htmlFor="drawer-current-password"
                    className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                  >
                    Contraseña actual *
                  </label>
                  <PasswordInput
                    id="drawer-current-password"
                    name="current_password"
                    required
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(e) => {
                      setCurrentPassword(e.target.value);
                      if (passwordState.fieldErrors?.current_password) {
                        setPasswordState((prev) => ({
                          ...prev,
                          fieldErrors: {
                            ...prev.fieldErrors,
                            current_password: undefined,
                          },
                        }));
                      }
                    }}
                    hasError={Boolean(
                      passwordState.fieldErrors?.current_password
                    )}
                    ariaDescribedBy={
                      passwordState.fieldErrors?.current_password
                        ? "drawer-current-password-error"
                        : undefined
                    }
                    className="h-11"
                  />
                  {passwordState.fieldErrors?.current_password && (
                    <p
                      id="drawer-current-password-error"
                      className="text-xs font-medium text-rose-700"
                    >
                      {passwordState.fieldErrors.current_password}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="drawer-new-password"
                    className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                  >
                    Nueva contraseña *
                  </label>
                  <PasswordInput
                    id="drawer-new-password"
                    name="new_password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      if (passwordState.fieldErrors?.new_password) {
                        setPasswordState((prev) => ({
                          ...prev,
                          fieldErrors: {
                            ...prev.fieldErrors,
                            new_password: undefined,
                          },
                        }));
                      }
                    }}
                    hasError={Boolean(passwordState.fieldErrors?.new_password)}
                    ariaDescribedBy={
                      passwordState.fieldErrors?.new_password
                        ? "drawer-new-password-error drawer-new-password-help"
                        : "drawer-new-password-help"
                    }
                    placeholder="Mínimo 8 caracteres"
                    className="h-11"
                  />
                  <p
                    id="drawer-new-password-help"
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
                        hasMinPasswordLength
                          ? "text-emerald-600"
                          : "text-[#4A5872]/60"
                      )}
                      aria-hidden="true"
                    />
                    <span>
                      Mínimo 8 caracteres
                      {hasMinPasswordLength ? " (requisito cumplido)" : ""}
                    </span>
                  </p>
                  {passwordState.fieldErrors?.new_password && (
                    <p
                      id="drawer-new-password-error"
                      className="text-xs font-medium text-rose-700"
                    >
                      {passwordState.fieldErrors.new_password}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="drawer-confirm-password"
                    className="text-xs font-bold uppercase tracking-wide text-[#023E8A]"
                  >
                    Confirmar nueva contraseña *
                  </label>
                  <PasswordInput
                    id="drawer-confirm-password"
                    name="confirm_password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (passwordState.fieldErrors?.confirm_password) {
                        setPasswordState((prev) => ({
                          ...prev,
                          fieldErrors: {
                            ...prev.fieldErrors,
                            confirm_password: undefined,
                          },
                        }));
                      }
                    }}
                    hasError={Boolean(
                      passwordState.fieldErrors?.confirm_password
                    )}
                    ariaDescribedBy={
                      passwordState.fieldErrors?.confirm_password
                        ? "drawer-confirm-password-error"
                        : undefined
                    }
                    placeholder="Repite la nueva contraseña"
                    className="h-11"
                  />
                  {confirmPassword.length > 0 && (
                    <p
                      className={cn(
                        "flex items-center gap-1.5 text-xs",
                        passwordsMatch
                          ? "font-semibold text-emerald-700"
                          : "font-medium text-amber-700"
                      )}
                    >
                      {passwordsMatch ? (
                        <>
                          <Check
                            className="h-3.5 w-3.5 shrink-0 text-emerald-600"
                            aria-hidden="true"
                          />
                          <span>Las contraseñas coinciden</span>
                        </>
                      ) : (
                        <span>Debe coincidir con la nueva contraseña</span>
                      )}
                    </p>
                  )}
                  {passwordState.fieldErrors?.confirm_password && (
                    <p
                      id="drawer-confirm-password-error"
                      className="text-xs font-medium text-rose-700"
                    >
                      {passwordState.fieldErrors.confirm_password}
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  size="md"
                  disabled={isChangingPassword}
                  className="w-full"
                >
                  {isChangingPassword ? (
                    <>
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                      Actualizando contraseña...
                    </>
                  ) : (
                    "Actualizar contraseña"
                  )}
                </Button>
              </form>
            </section>

            <section className="rounded-2xl border border-[#E6EFF6] bg-[#F7FBFE] p-4">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-bold text-[#023E8A]">
                    Sesión en este dispositivo
                  </p>
                  <p className="text-xs text-[#4A5872]">
                    Cierra tu sesión si estás usando un computador compartido.
                  </p>
                </div>
                <form action="/auth/signout" method="post">
                  <Button type="submit" variant="outline" size="sm">
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    Cerrar sesión
                  </Button>
                </form>
              </div>
            </section>
          </div>
        )}
      </div>
    </>
  );
}

interface ProfileDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activeTab: ProfileDrawerTab;
  onTabChange: (tab: ProfileDrawerTab) => void;
  user: ProfileDrawerUser;
  onProfileUpdated: (patch: Partial<ProfileDrawerUser>) => void;
}

/** Responsive shadcn Base UI Drawer (right side on desktop, bottom sheet on mobile). */
export function ProfileDrawer({
  open,
  onOpenChange,
  activeTab,
  onTabChange,
  user,
  onProfileUpdated,
}: ProfileDrawerProps) {
  const isDesktop = React.useSyncExternalStore(
    subscribeDesktopMedia,
    getDesktopSnapshot,
    getDesktopServerSnapshot
  );

  return (
    <Drawer
      open={open}
      onOpenChange={onOpenChange}
      direction={isDesktop ? "right" : "bottom"}
    >
      <DrawerContent>
        <ProfileDrawerBody
          key={open ? user.id : "closed"}
          user={user}
          activeTab={activeTab}
          onTabChange={onTabChange}
          onProfileUpdated={onProfileUpdated}
        />
      </DrawerContent>
    </Drawer>
  );
}
