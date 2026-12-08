import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import {
  AdminWorkshopsClient,
  type AdminWorkshopRow,
} from "@/components/admin/AdminWorkshopsClient";
import { buttonVariants } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

async function AdminTalleresContent() {
  await io();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/ingresar?next=/admin/talleres");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.role !== "admin") {
    return (
      <div className="rounded-3xl border border-[#ADE8F4] bg-white p-10 text-center space-y-4">
        <h1 className="text-2xl font-extrabold text-[#023E8A]">
          Acceso restringido
        </h1>
        <p className="mx-auto max-w-md text-sm text-[#4A5872]">
          Esta sección es exclusiva para el equipo administrador de icibici.
        </p>
        <Link
          href="/mi-cuenta"
          className={cn(buttonVariants({ variant: "primary", size: "md" }))}
        >
          Volver a Mi cuenta
        </Link>
      </div>
    );
  }

  const { data: rows } = await supabase
    .from("workshops")
    .select(
      `
      id,
      slug,
      name,
      commune_slug,
      address,
      phone,
      status,
      rejection_reason,
      supported_bike_types,
      rating_avg,
      review_count,
      workshop_services(service_slug, price_clp, active)
    `
    )
    .order("created_at", { ascending: false });

  const workshops: AdminWorkshopRow[] = (rows ?? []).map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    commune_slug: row.commune_slug,
    address: row.address,
    phone: row.phone,
    status: row.status,
    rejection_reason: row.rejection_reason,
    supported_bike_types: row.supported_bike_types,
    rating_avg: Number(row.rating_avg),
    review_count: row.review_count,
    services: Array.isArray(row.workshop_services) ? row.workshop_services : [],
  }));

  return <AdminWorkshopsClient workshops={workshops} />;
}

export default function AdminTalleresPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F7FBFE]">
      <Navbar />
      <main className="flex-1 py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Suspense
            fallback={
              <div className="rounded-3xl border border-[#ADE8F4] bg-white p-8 text-sm text-[#4A5872]">
                Cargando solicitudes de talleres...
              </div>
            }
          >
            <AdminTalleresContent />
          </Suspense>
        </div>
      </main>
      <Footer />
    </div>
  );
}
