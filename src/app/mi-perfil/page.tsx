import { Suspense } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";

interface MiPerfilPageProps {
  searchParams: Promise<{
    tab?: string;
  }>;
}

async function MiPerfilRedirect({ searchParams }: MiPerfilPageProps) {
  await io();
  const params = await searchParams;
  if (
    params.tab === "reservas" ||
    params.tab === "bicicletas" ||
    params.tab === "historial"
  ) {
    redirect(`/mi-cuenta?tab=${params.tab}`);
  }
  redirect("/mi-cuenta");
  return null;
}

/** Backwards-compatible redirect: cyclist activity now lives directly in /mi-cuenta. */
export default function MiPerfilPage({ searchParams }: MiPerfilPageProps) {
  return (
    <Suspense fallback={null}>
      <MiPerfilRedirect searchParams={searchParams} />
    </Suspense>
  );
}
