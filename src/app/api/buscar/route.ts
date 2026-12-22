import { NextRequest, NextResponse } from "next/server";
import { runWorkshopSearch } from "@/lib/buscar/search-workshops";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  try {
    const payload = await runWorkshopSearch(supabase, user, {
      servicio: sp.get("servicio") ?? undefined,
      comuna: sp.get("comuna") ?? undefined,
      ubicacion: sp.get("ubicacion") ?? undefined,
      tipo: sp.get("tipo") ?? undefined,
      frenos: sp.get("frenos") ?? undefined,
      transmision: sp.get("transmision") ?? undefined,
      orden: sp.get("orden") ?? undefined,
      bici: sp.get("bici") ?? undefined,
      pauta: sp.get("pauta") ?? undefined,
      pieza: sp.get("pieza") ?? undefined,
    });

    return NextResponse.json(payload, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    console.error("[icibici] Error en /api/buscar:", err);
    return NextResponse.json(
      { error: "No pudimos buscar talleres en este momento." },
      { status: 500 }
    );
  }
}
