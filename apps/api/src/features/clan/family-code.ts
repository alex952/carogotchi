/**
 * Reads a code the way a person writes it: any case, spaces and hyphens, and the letters that
 * Crockford's Base32 leaves out because they look like a digit. `null` when it cannot be a code.
 */
export function normaliseFamilyCode(text: string): string | null {
  const code = text.replace(/[\s-]/g, '').toUpperCase().replaceAll('O', '0').replace(/[IL]/g, '1');
  return /^[0-9A-HJKMNP-TV-Z]{10}$/.test(code) ? code : null;
}

/** The form in which a person sees it. */
export const formatFamilyCode = (code: string): string => `${code.slice(0, 5)}-${code.slice(5)}`;
