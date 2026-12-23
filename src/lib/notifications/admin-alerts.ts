import { COMMUNES } from "@/lib/catalog";
import { sendAdminNewWorkshopApplicationEmail } from "@/lib/email/resend";
import { createAdminClient, hasAdminClientEnv } from "@/lib/supabase/admin";

export interface NotifySuperadminsWorkshopInput {
  workshopName: string;
  communeSlug: string;
  address: string;
  phone: string;
  ownerName: string;
  ownerEmail: string;
  servicesCount: number;
  isResubmission?: boolean;
}

/**
 * Best-effort notification to all active Superadmins (and optional ADMIN_NOTIFICATION_EMAIL)
 * whenever a workshop submits or resubmits an application. Never throws.
 */
export async function notifySuperadminsNewWorkshopApplication(
  input: NotifySuperadminsWorkshopInput
): Promise<void> {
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

    if (adminEmails.size === 0) return;

    const communeLabel =
      COMMUNES.find((c) => c.slug === input.communeSlug)?.label ??
      input.communeSlug;

    const workshopDisplayName = input.isResubmission
      ? `${input.workshopName} (Reenvío tras correcciones)`
      : input.workshopName;

    await Promise.allSettled(
      Array.from(adminEmails).map((email) =>
        sendAdminNewWorkshopApplicationEmail(email, {
          workshopName: workshopDisplayName,
          communeLabel,
          address: input.address,
          phone: input.phone,
          ownerName: input.ownerName,
          ownerEmail: input.ownerEmail,
          servicesCount: input.servicesCount,
        })
      )
    );
  } catch (notifyErr) {
    console.error(
      "[icibici onboarding] No se pudo notificar al superadmin por correo:",
      notifyErr
    );
  }
}
