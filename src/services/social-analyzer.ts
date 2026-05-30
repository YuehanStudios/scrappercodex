import { uid } from "@/lib/utils";
import { SocialInput, SocialProfile } from "@/types/scraper";
import { extractUrl, normalizeWhitespace } from "./extractors";
import { randomDelay, retry } from "./throttle";

export async function analyzeSocialProfiles(input: SocialInput, onProfile: (profile: SocialProfile) => void) {
  const items = [
    ["Instagram", input.instagram],
    ["Facebook", input.facebook],
    ["TikTok", input.tiktok],
    ["LinkedIn", input.linkedin]
  ] as const;

  for (const [network, url] of items) {
    if (!url.trim()) continue;
    await randomDelay(500, 1400);
    const base: SocialProfile = {
      id: uid("social"),
      network,
      url,
      status: "pending"
    };

    try {
      const profile = await retry(async () => inspectProfile(base), 1);
      onProfile(profile);
    } catch (error) {
      onProfile({
        ...base,
        status: "blocked",
        profileName: inferNameFromUrl(url),
        notes: "El navegador no pudo leer esta red por CORS, login wall o protección anti scraping."
      });
    }
  }
}

async function inspectProfile(profile: SocialProfile): Promise<SocialProfile> {
  const response = await fetch(profile.url, { mode: "cors", cache: "no-store" });
  const html = normalizeWhitespace(await response.text());
  const title = html.match(/<title>(.*?)<\/title>/i)?.[1];
  const description = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)/i)?.[1];
  const followers = html.match(/([\d.,]+\s?[kKmM]?)\s+(followers|seguidores)/i)?.[0];
  const commentUrl = extractUrl(html.match(/comments?[^<]{0,160}/i)?.[0] ?? "");

  return {
    ...profile,
    profileName: title ? cleanup(title) : inferNameFromUrl(profile.url),
    bio: description ? cleanup(description) : undefined,
    followers,
    visibleEngagement: html.match(/([\d.,]+\s?[kKmM]?)\s+(likes|me gusta|reactions|reacciones)/i)?.[0],
    publicComments: commentUrl ? [`Comentario público detectado cerca de ${commentUrl}`] : [],
    status: "analyzed",
    notes: "Datos visibles leídos directamente desde HTML público accesible para el navegador."
  };
}

function inferNameFromUrl(url: string) {
  try {
    return new URL(url).pathname.split("/").filter(Boolean)[0] ?? url;
  } catch {
    return url;
  }
}

function cleanup(value: string) {
  return value.replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
}
