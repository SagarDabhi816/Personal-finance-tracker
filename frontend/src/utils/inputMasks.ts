/**
 * Character-class input masks — reject invalid keystrokes so Yup format
 * errors are less likely while typing.
 *
 * Presets match Indian wholesale onboarding formats used in admin.
 */

export type InputMaskPreset = "mobile" | "pan" | "gst" | "roleCode";

type CharRule = (ch: string) => boolean;

/** Build value by accepting only chars that match the next expected class. */
export function applyCharRules(raw: string, rules: CharRule[]): string {
  let out = "";
  for (const ch of raw) {
    if (out.length >= rules.length) break;
    if (rules[out.length](ch)) out += ch;
  }
  return out;
}

const isDigit = (ch: string) => /[0-9]/.test(ch);
const isLetter = (ch: string) => /[A-Za-z]/.test(ch);
const isAlnum = (ch: string) => /[A-Za-z0-9]/.test(ch);
const isRoleCodeChar = (ch: string) => /[A-Za-z0-9_]/.test(ch);

/** 10-digit Indian mobile (digits only) */
export const MOBILE_RULES: CharRule[] = Array.from(
  { length: 10 },
  () => isDigit,
);

/**
 * PAN: AAAAA9999A
 */
export const PAN_RULES: CharRule[] = [
  isLetter,
  isLetter,
  isLetter,
  isLetter,
  isLetter,
  isDigit,
  isDigit,
  isDigit,
  isDigit,
  isLetter,
];

/**
 * GSTIN mask for typing convenience.
 *
 * Do not hard-code the 14th character as Z here, otherwise the field blocks
 * any input beyond 13 characters while the user is still typing. We still
 * validate the full GSTIN format in the Yup schema at the end.
 */
export const GST_RULES: CharRule[] = [
  isDigit,
  isDigit,
  isLetter,
  isLetter,
  isLetter,
  isLetter,
  isLetter,
  isDigit,
  isDigit,
  isDigit,
  isDigit,
  isLetter,
  isAlnum,
  isAlnum,
  isAlnum,
];

/** Role code: uppercase A-Z, 0-9, underscore */
export const ROLE_CODE_RULES: CharRule[] = Array.from(
  { length: 64 },
  () => isRoleCodeChar,
);

export function maskMobile(raw: string): string {
  return applyCharRules(raw.replace(/\D/g, ""), MOBILE_RULES);
}

export function maskPan(raw: string): string {
  return applyCharRules(raw.toUpperCase(), PAN_RULES);
}

export function maskGst(raw: string): string {
  return applyCharRules(raw.toUpperCase(), GST_RULES);
}

export function maskRoleCode(raw: string): string {
  return applyCharRules(raw.toUpperCase(), ROLE_CODE_RULES);
}

export function applyInputMask(
  raw: string,
  preset: InputMaskPreset | undefined,
): string {
  if (!preset) return raw;
  switch (preset) {
    case "mobile":
      return maskMobile(raw);
    case "pan":
      return maskPan(raw);
    case "gst":
      return maskGst(raw);
    case "roleCode":
      return maskRoleCode(raw);
    default:
      return raw;
  }
}

export const INPUT_MASK_MAX_LENGTH: Record<InputMaskPreset, number> = {
  mobile: 10,
  pan: 10,
  gst: 15,
  roleCode: 64,
};
