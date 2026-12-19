/**
 * Substitutes {token} placeholders in a dictionary string.
 *
 * Deliberately dumb: no formatting, no pluralisation, no locale-aware number
 * shaping. Every token this site uses is a short fixed value (a version, a
 * licence name, an error code) that reads the same in both languages, and a
 * formatter here would be a second place for a claim to drift.
 */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}
