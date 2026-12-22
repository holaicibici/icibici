import type { User } from "@supabase/supabase-js";
import type { ProfileDrawerUser } from "@/components/perfil/ProfileDrawer";
import type { CyclistNavCounts } from "@/components/cuenta/CyclistAppFrame";
import { ACTIVE_BOOKING_STATUSES } from "@/lib/bookings";
import type { createClient } from "@/lib/supabase/server";

type ServerSupabaseClient = Awaited<ReturnType<typeof createClient>>;

export interface CyclistShellData {
  user: ProfileDrawerUser;
  counts: CyclistNavCounts;
}

/**
 * Fetches lightweight profile and sidebar badge counts needed to render
 * `CyclistAppFrame` consistently across authenticated cyclist pages (e.g. /buscar).
 */
export async function getCyclistShellData(
  supabase: ServerSupabaseClient,
  authUser: User
): Promise<CyclistShellData> {
  const [
    { data: profile },
    { count: activeBikesCount },
    { data: bookingStatuses },
    { data: transferRows },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "role, full_name, phone, preferred_commune_slug, preferred_notification_channel, avatar_url"
      )
      .eq("id", authUser.id)
      .maybeSingle(),
    supabase
      .from("bikes")
      .select("id", { count: "exact", head: true })
      .eq("user_id", authUser.id)
      .is("archived_at", null),
    supabase.from("bookings").select("status").eq("user_id", authUser.id),
    supabase.rpc("get_my_pending_bike_transfers"),
  ]);

  const metaName =
    typeof authUser.user_metadata?.full_name === "string"
      ? authUser.user_metadata.full_name
      : "";
  const metaPhone =
    typeof authUser.user_metadata?.phone === "string"
      ? authUser.user_metadata.phone
      : null;
  const metaAvatar =
    typeof authUser.user_metadata?.avatar_url === "string"
      ? authUser.user_metadata.avatar_url
      : null;

  let activeBookings = 0;
  let pastBookings = 0;
  for (const row of bookingStatuses ?? []) {
    if (ACTIVE_BOOKING_STATUSES.has(row.status)) {
      activeBookings += 1;
    } else {
      pastBookings += 1;
    }
  }

  const incomingTransfers = (
    Array.isArray(transferRows) ? transferRows : []
  ).filter((row) => row.direction === "incoming").length;

  return {
    user: {
      id: authUser.id,
      email: authUser.email ?? "",
      fullName: profile?.full_name || metaName || "",
      phone: profile?.phone || metaPhone || null,
      preferredCommuneSlug: profile?.preferred_commune_slug ?? null,
      preferredNotificationChannel:
        profile?.preferred_notification_channel ?? "email",
      avatarUrl: profile?.avatar_url || metaAvatar || null,
      role: profile?.role ?? "cyclist",
    },
    counts: {
      bikes: activeBikesCount ?? 0,
      activeBookings,
      pastBookings,
      incomingTransfers,
    },
  };
}
