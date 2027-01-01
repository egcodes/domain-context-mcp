export const SUPPORTED_EXTENSIONS = Object.freeze([".md", ".markdown", ".txt"]);

export function isSupportedDocument(name) {
  const lower = name.toLowerCase();
  return SUPPORTED_EXTENSIONS.some((extension) => lower.endsWith(extension));
}
