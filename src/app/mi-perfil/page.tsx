import { Suspense } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import {
  MiPerfilTabs,
  type PerfilTabKey,
} from "@/components/perfil/MiPerfilTabs";
import { createClient } from "@/lib/supabase/server";

interface MiPerfilPageProps {
  searchParams: Promise<{
    tab?: string;
  }>;
}

function normalizeTab(raw?: string): PerfilTabKey {
  if (raw === "reservas" || raw === "bicicletas" || raw === "historial" || raw === "datos") {
    return raw;
  }
  return "bicicletas";
}

async function MiPerfilContent({ searchParams }: MiPerfilPageProps) {
  await io();
  const params = await searchParams;
  const initialTab = normalizeTab(params.tab);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/ingresar?next=${encodeURIComponent(`/mi-perfil?tab=${initialTab}`)}`);
  }

  const [{ data: profileRow }, { data: bikeRows }, { data: statusRows }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("id, full_name, phone, preferred_commune_slug, preferred_notification_channel")
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("bikes")
        .select("id, nickname, brand, model, bike_type_slug, brake_type, drivetrain_type, archived_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("bike_component_statuses")
        .select("id, bike_id, component_key, component_label, status, note, workshop_name, checked_at")
        .eq("user_id", user.id),
    ]);

  const fallbackName =
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : "";
  const fallbackPhone =
    typeof user.user_metadata?.phone === "string" ? user.user_metadata.phone : null;

  const profile = profileRow ?? {
    id: user.id,
    full_name: fallbackName,
    phone: fallbackPhone,
    preferred_commune_slug: null,
    preferred_notification_channel: "email",
  };

  return (
    <MiPerfilTabs
      userEmail={user.email ?? ""}
      profile={profile}
      bikes={bikeRows ?? []}
      componentStatuses={statusRows ?? []}
      initialTab={initialTab}
    />
  );
}

export default function MiPerfilPage({ searchParams }: MiPerfilPageProps) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F7FBFE]">
      <Navbar />
      <main className="flex-1 py-10 sm:py-14">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <Suspense
            fallback={
              <div className="rounded-3xl border border-[#ADE8F4] bg-white p-8 text-sm text-[#4A5872]">
                Cargando tu perfil...
              </div>
            }
          >
            <MiPerfilContent searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
      <Footer />
    </div>
  );
}
