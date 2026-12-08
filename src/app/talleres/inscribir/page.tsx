import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { WorkshopOnboardingForm } from "@/components/talleres/WorkshopOnboardingForm";
import { createClient } from "@/lib/supabase/server";

async function InscribirContent() {
  await io();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let initialOwnerName = "";
  let initialPhone = "";

  if (user) {
    const [{ data: existingWorkshop }, { data: profile }] = await Promise.all([
      supabase
        .from("workshops")
        .select("id")
        .eq("owner_id", user.id)
        .maybeSingle(),
      supabase
        .from("profiles")
        .select("full_name, phone")
        .eq("id", user.id)
        .maybeSingle(),
    ]);

    if (existingWorkshop) {
      redirect("/talleres");
    }

    initialOwnerName = profile?.full_name ?? "";
    initialPhone = profile?.phone ?? "";
  }

  return (
    <WorkshopOnboardingForm
      isSignedIn={Boolean(user)}
      userEmail={user?.email ?? ""}
      initialOwnerName={initialOwnerName}
      initialPhone={initialPhone}
    />
  );
}

export default function InscribirTallerPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F7FBFE]">
      <Navbar />
      <main className="flex-1 py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
          <div>
            <Link
              href="/para-talleres"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#0077B6] hover:text-[#023E8A]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Volver a icibici Talleres
            </Link>
          </div>

          <div className="space-y-1.5">
            <h1 className="text-3xl font-extrabold tracking-tight text-[#023E8A] sm:text-4xl">
              Inscribe tu taller
            </h1>
            <p className="text-sm text-[#4A5872] sm:text-base">
              Configura tus datos, tarifas fijas y compatibilidad técnica en un solo paso.
            </p>
          </div>

          <Suspense
            fallback={
              <div className="rounded-3xl border border-[#ADE8F4] bg-white p-8 text-sm text-[#4A5872]">
                Cargando formulario de inscripción...
              </div>
            }
          >
            <InscribirContent />
          </Suspense>
        </div>
      </main>
      <Footer />
    </div>
  );
}
