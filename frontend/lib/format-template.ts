/** Replaces {key} placeholders without interpreting special $ replacement tokens. */
export function formatTemplate(
  template: string,
  values: Record<string, string | number>,
): string {
  let result = template;
  for (const [key, value] of Object.entries(values)) {
    const replacement = String(value);
    result = result.replace(`{${key}}`, () => replacement);
  }
  return result;
}
