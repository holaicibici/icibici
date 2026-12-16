export const WELCOME_COUPON_CODE = "BIENVENIDA10";
export const WELCOME_COUPON_PERCENT = 10;

export function buildWelcomeRegisterHref(
  workshopSlug: string,
  reserveParams: URLSearchParams
): string {
  const nextParams = new URLSearchParams(reserveParams.toString());
  nextParams.set("cupon", WELCOME_COUPON_CODE);
  const nextTarget = `/reservar/${workshopSlug}?${nextParams.toString()}`;
  return `/registro?next=${encodeURIComponent(nextTarget)}`;
}
