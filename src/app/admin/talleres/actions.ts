"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function adminReviewWorkshopAction(input: {
  workshopId: number;
  decision: "approved" | "rejected" | "suspended";
  reason?: string;
}): Promise<{ error?: string; success?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_review_workshop", {
    p_workshop_id: input.workshopId,
    p_decision: input.decision,
    p_reason: input.reason?.trim() || undefined,
  });

  if (error) {
    return {
      error: error.message || "No pudimos actualizar el estado del taller.",
    };
  }

  revalidatePath("/admin/talleres");
  revalidatePath("/buscar");
  revalidatePath("/talleres");
  return {
    success:
      input.decision === "approved"
        ? "Taller aprobado y publicado en el buscador."
        : input.decision === "rejected"
          ? "Taller marcado como rechazado."
          : "Taller suspendido.",
  };
}
