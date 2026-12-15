import QRCode from "qrcode";

export const PICKUP_QR_CID = "pickup-qr";

const QR_COLORS = {
  dark: "#023E8A",
  light: "#FFFFFF",
} as const;

function normalizeQrValue(pickupQrCode: string): string {
  const clean = pickupQrCode.trim();
  if (!clean) {
    throw new Error("El código QR de retiro no puede estar vacío.");
  }
  return clean;
}

/** Generates a crisp PNG data URL for displaying and downloading the pickup QR in the browser. */
export async function generatePickupQrDataUrl(
  pickupQrCode: string
): Promise<string> {
  const value = normalizeQrValue(pickupQrCode);
  return QRCode.toDataURL(value, {
    width: 280,
    margin: 2,
    errorCorrectionLevel: "M",
    color: QR_COLORS,
  });
}

/** Generates a PNG Buffer suitable for inline CID email attachments. */
export async function generatePickupQrPngBuffer(
  pickupQrCode: string
): Promise<Buffer> {
  const value = normalizeQrValue(pickupQrCode);
  return QRCode.toBuffer(value, {
    type: "png",
    width: 280,
    margin: 2,
    errorCorrectionLevel: "M",
    color: QR_COLORS,
  });
}
