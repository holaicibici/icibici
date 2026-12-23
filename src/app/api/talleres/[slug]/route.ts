import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { normalizeOpeningHours } from "@/lib/opening-hours";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  if (!slug) {
    return NextResponse.json(
      { error: "Falta el identificador del taller." },
      { status: 400 }
    );
  }

  const supabase = await createClient();

  const { data: workshop, error: workshopError } = await supabase
    .from("workshops")
    .select(
      "id, slug, name, commune_slug, address, description, photo_path, opening_hours, supported_bike_types, supported_brakes, supported_drivetrains, supported_brands, all_brands, authorized_brands, rating_avg, review_count, is_featured, min_advance_hours"
    )
    .eq("slug", slug)
    .eq("status", "approved")
    .maybeSingle();

  if (workshopError) {
    return NextResponse.json(
      { error: "No pudimos cargar los datos del taller." },
      { status: 500 }
    );
  }

  if (!workshop) {
    return NextResponse.json(
      { error: "Taller no encontrado." },
      { status: 404 }
    );
  }

  const [{ data: serviceRows }, { data: reviewRows }] = await Promise.all([
    supabase
      .from("workshop_services")
      .select(
        "service_slug, price_clp, estimated_delivery, includes_description, is_custom, custom_label, custom_category"
      )
      .eq("workshop_id", workshop.id)
      .eq("active", true),
    supabase
      .from("workshop_reviews")
      .select(
        "id, reviewer_name, punctuality, response_time, work_quality, kindness, trust, overall_rating, comment, created_at"
      )
      .eq("workshop_id", workshop.id)
      .eq("is_hidden", false)
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  const reviews = (reviewRows ?? []).map((r) => ({
    ...r,
    overall_rating: Number(r.overall_rating),
  }));

  let criteriaAverages: {
    punctuality: number;
    response_time: number;
    work_quality: number;
    kindness: number;
    trust: number;
  } | null = null;

  if (reviews.length > 0) {
    const count = reviews.length;
    const sum = reviews.reduce(
      (acc, r) => ({
        punctuality: acc.punctuality + r.punctuality,
        response_time: acc.response_time + r.response_time,
        work_quality: acc.work_quality + r.work_quality,
        kindness: acc.kindness + r.kindness,
        trust: acc.trust + r.trust,
      }),
      {
        punctuality: 0,
        response_time: 0,
        work_quality: 0,
        kindness: 0,
        trust: 0,
      }
    );

    criteriaAverages = {
      punctuality: Number((sum.punctuality / count).toFixed(1)),
      response_time: Number((sum.response_time / count).toFixed(1)),
      work_quality: Number((sum.work_quality / count).toFixed(1)),
      kindness: Number((sum.kindness / count).toFixed(1)),
      trust: Number((sum.trust / count).toFixed(1)),
    };
  }

  return NextResponse.json({
    workshop: {
      ...workshop,
      rating_avg: Number(workshop.rating_avg),
      opening_hours: normalizeOpeningHours(workshop.opening_hours),
    },
    services: serviceRows ?? [],
    reviews,
    criteriaAverages,
  });
}
