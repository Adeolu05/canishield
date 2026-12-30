/**
 * The service a link asks a form to preselect: by id or by slug, or nothing.
 * An unknown value has to become undefined. A select given a value it doesn't
 * list falls back to its first real option, so a mistyped link would quietly
 * start a test for the wrong service.
 */
export const pickService = (services: { id: string; slug: string }[], asked: unknown): string | undefined =>
  typeof asked === "string" ? services.find((s) => s.id === asked || s.slug === asked)?.id : undefined;
