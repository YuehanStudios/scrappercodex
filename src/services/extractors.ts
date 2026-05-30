export function extractEmail(text: string) {
  return text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-z]{2,}/i)?.[0];
}

export function extractPhone(text: string) {
  return text.match(/(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?)?\d{3,4}[\s.-]?\d{4}/)?.[0];
}

export function extractUrl(text: string) {
  return text.match(/https?:\/\/[^\s"'<>]+/i)?.[0];
}

export function extractSocial(text: string, network: "instagram" | "facebook" | "linkedin") {
  const match = text.match(new RegExp(`https?:\\/\\/(?:www\\.)?${network}\\.com\\/[^\\s"'<>]+`, "i"));
  return match?.[0];
}

export function normalizeWhitespace(value: string) {
  return value.replace(/\s+/g, " ").trim();
}
