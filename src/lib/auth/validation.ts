const EMAIL_LOCAL_REGEX = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/;
const DOMAIN_LABEL_REGEX = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const DOMAIN_TLD_REGEX = /^[a-z]{2,}$/;

const EMAIL_DOMAIN_TYPOS: Record<string, string> = {
  "gmial.com": "gmail.com",
  "gmal.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gmali.com": "gmail.com",
  "gmaill.com": "gmail.com",
  "gnail.com": "gmail.com",
  "gmail.con": "gmail.com",
  "gmail.cm": "gmail.com",
  "gmail.co": "gmail.com",
  "gmail.cl": "gmail.com",
  "hotmial.com": "hotmail.com",
  "hotmal.com": "hotmail.com",
  "hotamil.com": "hotmail.com",
  "hotmail.con": "hotmail.com",
  "hotmail.cm": "hotmail.com",
  "htmail.com": "hotmail.com",
  "outlok.com": "outlook.com",
  "outllok.com": "outlook.com",
  "outloook.com": "outlook.com",
  "outlook.con": "outlook.com",
  "outlook.cm": "outlook.com",
  "yaho.com": "yahoo.com",
  "yahoo.con": "yahoo.com",
  "yhaoo.com": "yahoo.com",
  "icoud.com": "icloud.com",
  "iclod.com": "icloud.com",
  "icloud.co": "icloud.com",
  "icloud.con": "icloud.com",
  "live.con": "live.com",
};

/** Validates an email address format strictly beyond browser HTML5 checks. */
export function isValidEmail(raw: string): boolean {
  const email = raw.trim().toLowerCase();
  if (!email || email.length > 254 || /\s/.test(email)) {
    return false;
  }

  const parts = email.split("@");
  if (parts.length !== 2) {
    return false;
  }

  const [local, domain] = parts;
  if (!local || local.length > 64 || !EMAIL_LOCAL_REGEX.test(local)) {
    return false;
  }
  if (local.startsWith(".") || local.endsWith(".") || local.includes("..")) {
    return false;
  }

  if (!domain || !domain.includes(".") || domain.includes("..")) {
    return false;
  }

  const labels = domain.split(".");
  if (labels.some((label) => !DOMAIN_LABEL_REGEX.test(label))) {
    return false;
  }

  const tld = labels[labels.length - 1];
  return Boolean(tld && DOMAIN_TLD_REGEX.test(tld));
}

/** Suggests a corrected email address if the domain matches a common typo. */
export function suggestEmailCorrection(raw: string): string | null {
  const email = raw.trim().toLowerCase();
  const parts = email.split("@");
  if (parts.length !== 2) {
    return null;
  }

  const [local, domain] = parts;
  if (
    !local ||
    local.length > 64 ||
    !EMAIL_LOCAL_REGEX.test(local) ||
    local.startsWith(".") ||
    local.endsWith(".") ||
    local.includes("..")
  ) {
    return null;
  }

  const correctedDomain = EMAIL_DOMAIN_TYPOS[domain];
  if (!correctedDomain || correctedDomain === domain) {
    return null;
  }

  return `${local}@${correctedDomain}`;
}

/** Extracts up to 9 Chilean mobile digits, stripping any pasted +56 / 56 country prefix. */
export function sanitizeChileanMobileDigits(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("56") && digits.length > 9) {
    digits = digits.slice(2);
  }
  return digits.slice(0, 9);
}

/** Formats 0-9 Chilean mobile digits as "9 1234 5678". */
export function formatChileanMobileDisplay(digits: string): string {
  const clean = digits.replace(/\D/g, "").slice(0, 9);
  if (clean.length <= 1) return clean;
  if (clean.length <= 5) return `${clean.slice(0, 1)} ${clean.slice(1)}`;
  return `${clean.slice(0, 1)} ${clean.slice(1, 5)} ${clean.slice(5, 9)}`;
}

/** Checks that sanitized digits represent a 9-digit Chilean mobile starting with 9. */
export function isValidChileanMobileDigits(digits: string): boolean {
  return /^9\d{8}$/.test(digits);
}

/** Returns canonical "+56 9 XXXX XXXX" string for storage, or "" when empty. */
export function toStoredChileanPhone(raw: string): string {
  const digits = sanitizeChileanMobileDigits(raw);
  return digits ? `+56 ${formatChileanMobileDisplay(digits)}` : "";
}
