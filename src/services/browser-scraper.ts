import { uid } from "@/lib/utils";
import { BusinessLead, ScraperOptions, SearchQuery, SearchSourceId } from "@/types/scraper";
import { extractEmail, extractPhone, extractSocial, normalizeWhitespace } from "./extractors";
import { pickUserAgent, randomDelay, retry, waitWhilePaused } from "./throttle";

type Candidate = {
  name: string;
  url: string;
  source: string;
  snippet?: string;
};

type SearchSource = {
  id: SearchSourceId;
  label: string;
  buildUrls: (term: string, page: number) => string[];
};

const SEARCH_SOURCES: SearchSource[] = [
  { id: "bing", label: "Bing", buildUrls: (term, page) => [`https://www.bing.com/search?q=${encodeURIComponent(term)}&first=${page * 10 + 1}`] },
  { id: "duckduckgo", label: "DuckDuckGo", buildUrls: (term, page) => [`https://duckduckgo.com/html/?q=${encodeURIComponent(term)}&s=${page * 30}`] },
  { id: "yahoo", label: "Yahoo", buildUrls: (term, page) => [`https://search.yahoo.com/search?p=${encodeURIComponent(term)}&b=${page * 10 + 1}`] },
  {
    id: "googleMaps",
    label: "Google Maps",
    buildUrls: (term, page) => [
      `https://www.google.com/search?tbm=lcl&q=${encodeURIComponent(term)}&start=${page * 10}`,
      `https://www.google.com/maps/search/${encodeURIComponent(term)}`
    ]
  },
  { id: "brave", label: "Brave", buildUrls: (term, page) => [`https://search.brave.com/search?q=${encodeURIComponent(term)}&offset=${page}`] },
  { id: "ecosia", label: "Ecosia", buildUrls: (term, page) => [`https://www.ecosia.org/search?q=${encodeURIComponent(term)}&p=${page + 1}`] },
  { id: "google", label: "Google", buildUrls: (term, page) => [`https://www.google.com/search?q=${encodeURIComponent(term)}&start=${page * 10}`] },
  { id: "linkedin", label: "LinkedIn", buildUrls: (term, page) => [`https://www.google.com/search?q=${encodeURIComponent(`${term} site:linkedin.com/company OR site:linkedin.com/in`)}&start=${page * 10}`] },
  { id: "facebook", label: "Facebook", buildUrls: (term, page) => [`https://www.google.com/search?q=${encodeURIComponent(`${term} site:facebook.com`)}&start=${page * 10}`] },
  { id: "instagram", label: "Instagram", buildUrls: (term, page) => [`https://www.google.com/search?q=${encodeURIComponent(`${term} site:instagram.com`)}&start=${page * 10}`] }
];

const SEARCH_HOSTS = [
  "google.com",
  "bing.com",
  "duckduckgo.com",
  "search.yahoo.com",
  "brave.com",
  "search.brave.com",
  "ecosia.org",
  "linkedin.com",
  "facebook.com",
  "instagram.com"
];

export async function runBusinessScrape(query: SearchQuery, options: ScraperOptions) {
  const term = buildSearchTerm(query);
  const selectedSources = SEARCH_SOURCES.filter((source) => query.sources.includes(source.id));
  const seenCandidates = new Set<string>();
  const seenLeads = new Set<string>();
  let emitted = 0;

  options.onLog({ level: "info", message: `Consulta preparada: ${term}` });
  options.onLog({ level: "info", message: `Lote de busqueda: pagina ${query.searchPage + 1}` });
  options.onLog({ level: "info", message: `Buscadores activos: ${selectedSources.map((source) => source.label).join(", ")}` });
  options.onLog({ level: "info", message: `Modo lectura: ${query.usePublicProxy ? "directo + proxy público" : "directo navegador"}` });
  options.onLog({ level: "info", message: `Rotación simulada UA: ${pickUserAgent()}` });

  for (let index = 0; index < selectedSources.length; index += 1) {
    if (options.shouldStop()) break;
    await waitWhilePaused(options.shouldPause, options.shouldStop);

    const source = selectedSources[index];
    const searchUrls = source.buildUrls(term, query.searchPage);
    options.onProgress(Math.round((index / Math.max(selectedSources.length + query.maxResults, 1)) * 100));
    options.onLog({ level: "info", message: `Buscando en ${source.label}: ${searchUrls.join(" | ")}` });

    try {
      const discoveredGroups = [];
      for (const searchUrl of searchUrls) {
        await randomDelay();
        discoveredGroups.push(await discoverCandidates(source, searchUrl, query.usePublicProxy));
      }
      const discovered = dedupeCandidates(discoveredGroups.flat());
      let accepted = 0;
      for (const candidate of discovered) {
        const key = candidate.url.toLowerCase();
        if (!seenCandidates.has(key) && isAllowedCandidateUrl(candidate.url, source.id)) {
          seenCandidates.add(key);
          accepted += 1;
          if (emitted < query.maxResults) {
            emitted += await visitCandidate(candidate, query, options, seenLeads);
          }
        }
      }
      options.onLog({
        level: accepted ? "success" : "warning",
        message: `${source.label} entregó ${accepted} páginas candidatas útiles.`
      });
    } catch (error) {
      options.onLog({
        level: "warning",
        message: `${source.label} no dejó leer resultados desde el navegador. ${error instanceof Error ? error.message : "Sin detalle"}`
      });
    }

    if (emitted >= query.maxResults) break;
  }

  if (!emitted) {
    options.onLog({
      level: "error",
      message: "No se agregó ningún lead. Activa el proxy público o prueba Bing/DuckDuckGo/Yahoo; Google Maps y LinkedIn suelen bloquear lectura frontend."
    });
  }

  options.onProgress(options.shouldStop() ? 0 : 100);
  options.onLog({
    level: options.shouldStop() ? "warning" : "success",
    message: options.shouldStop() ? "Búsqueda detenida por el usuario." : "Búsqueda finalizada en memoria local."
  });
}

async function visitCandidate(
  candidate: Candidate,
  query: SearchQuery,
  options: ScraperOptions,
  seenLeads: Set<string>
) {
  if (options.shouldStop()) return 0;
  await waitWhilePaused(options.shouldPause, options.shouldStop);
  if (options.shouldStop()) return 0;

  options.onLog({ level: "info", message: `Ingresando a página: ${candidate.url}` });
  await randomDelay();

  const lead = await hydrateCandidate(candidate, query).catch((error) => {
    options.onLog({
      level: "warning",
      message: `No se pudo enriquecer ${candidate.url}; se usa metadata del buscador. ${error instanceof Error ? error.message : ""}`
    });
    return candidateToLead(candidate, query, 56);
  });

  const key = `${lead.name}-${lead.website ?? ""}`.toLowerCase();
  if (seenLeads.has(key)) return 0;

  if (!lead.email && !lead.phone) {
    options.onLog({
      level: "warning",
      message: `Descartado sin correo ni teléfono: ${lead.name}`
    });
    return 0;
  }

  seenLeads.add(key);
  options.onLead(lead);
  options.onLog({
    level: "success",
    message: `Lead agregado: ${lead.name}${lead.contactName ? ` | Persona: ${lead.contactName}` : ""}`
  });
  return 1;
}

async function discoverCandidates(source: SearchSource, searchUrl: string, useProxy: boolean): Promise<Candidate[]> {
  const html = await fetchReadableText(searchUrl, useProxy);
  const document = new DOMParser().parseFromString(html, "text/html");
  const anchors = Array.from(document.querySelectorAll("a"));

  const fromAnchors = anchors
    .map((anchor) => {
      const rawHref = anchor.getAttribute("href") ?? "";
      const href = source.id === "googleMaps" && rawHref.startsWith("/maps")
        ? new URL(rawHref, "https://www.google.com").href
        : cleanResultUrl(rawHref);
      const name = normalizeWhitespace(anchor.textContent ?? "");
      const snippet = normalizeWhitespace(anchor.closest("li, article, div")?.textContent ?? "");
      if (!href || !name || isAssetUrl(href)) return undefined;
      return {
        name: name.slice(0, 140),
        url: href,
        source: source.label,
        snippet: snippet.slice(0, 1000)
      };
    })
    .filter(Boolean) as Candidate[];

  const fromText = extractUrlsFromText(html).map((url) => ({
    name: nameFromUrl(url),
    url,
    source: source.label,
    snippet: html.slice(0, 1000)
  }));

  return dedupeCandidates([...fromAnchors, ...fromText], source.id).slice(0, 35);
}

async function hydrateCandidate(candidate: Candidate, query: SearchQuery): Promise<BusinessLead> {
  return retry(async () => {
    const html = await fetchReadableText(candidate.url, query.usePublicProxy);
    const text = normalizeWhitespace(stripTags(html));
    const document = new DOMParser().parseFromString(html, "text/html");
    const title = normalizeWhitespace(document.querySelector("title")?.textContent ?? candidate.name);
    const description = document.querySelector("meta[name='description']")?.getAttribute("content") ?? "";
    const jsonLdText = Array.from(document.querySelectorAll("script[type='application/ld+json']"))
      .map((script) => script.textContent ?? "")
      .join(" ");

    return candidateToLead(
      {
        ...candidate,
        name: bestBusinessName(title, candidate.name),
        snippet: `${description} ${jsonLdText} ${text}`.slice(0, 5000)
      },
      query,
      84
    );
  }, 1);
}

async function fetchReadableText(url: string, useProxy: boolean) {
  const attempts = useProxy ? [url, ...proxyUrls(url)] : [url];
  let lastError = "";

  for (const attempt of attempts) {
    try {
      const response = await fetchWithTimeout(attempt, 7000, {
        cache: "no-store",
        credentials: "omit",
        mode: "cors",
        referrerPolicy: "no-referrer"
      });

      if (!response.ok) {
        lastError = `HTTP ${response.status}`;
        continue;
      }

      return await response.text();
    } catch (error) {
      lastError = error instanceof Error ? error.message : "fetch failed";
    }
  }

  throw new Error(lastError || "No readable response");
}

async function fetchWithTimeout(url: string, timeoutMs: number, init: RequestInit) {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timeout);
  }
}

function proxyUrls(url: string) {
  return [
    `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
    `https://corsproxy.io/?${encodeURIComponent(url)}`,
    `https://api.codetabs.com/v1/proxy/?quest=${encodeURIComponent(url)}`
  ];
}

function candidateToLead(candidate: Candidate, query: SearchQuery, confidence: number): BusinessLead {
  const text = `${candidate.name} ${candidate.snippet ?? ""}`;
  const mapsQuery = encodeURIComponent([candidate.name, query.city, query.country].filter(Boolean).join(" "));

  return {
    id: uid("lead"),
    name: candidate.name,
    contactName: extractPersonName(text),
    website: candidate.url,
    phone: extractPhone(text),
    email: extractEmail(text),
    address: findAddress(text, query),
    instagram: extractSocial(text, "instagram"),
    facebook: extractSocial(text, "facebook"),
    linkedin: extractSocial(text, "linkedin"),
    googleMaps: `https://www.google.com/maps/search/${mapsQuery}`,
    source: candidate.source,
    confidence,
    discoveredAt: new Date().toISOString()
  };
}

function buildSearchTerm(query: SearchQuery) {
  return [
    query.keyword,
    query.niche,
    query.city,
    query.country,
    "empresa contacto teléfono correo director gerente propietario CEO founder linkedin instagram facebook"
  ].filter(Boolean).join(" ");
}

function cleanResultUrl(rawHref: string) {
  if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("javascript:") || rawHref.startsWith("mailto:")) return "";

  try {
    if (rawHref.startsWith("/url?") || rawHref.startsWith("https://www.google.com/url?")) {
      const url = new URL(rawHref, "https://www.google.com");
      return url.searchParams.get("q") ?? url.searchParams.get("url") ?? "";
    }

    if (rawHref.startsWith("/")) return "";

    if (rawHref.includes("bing.com/ck/a")) {
      const url = new URL(rawHref);
      const encoded = url.searchParams.get("u");
      if (encoded) return decodeBingUrl(encoded);
    }

    if (rawHref.includes("yahoo.com") && rawHref.includes("/RU=")) {
      const match = rawHref.match(/\/RU=([^/]+)/);
      if (match?.[1]) return decodeURIComponent(match[1]);
    }

    return new URL(rawHref, window.location.href).href;
  } catch {
    return "";
  }
}

function decodeBingUrl(value: string) {
  try {
    const normalized = value.startsWith("a1") ? value.slice(2) : value;
    return atob(normalized.replace(/-/g, "+").replace(/_/g, "/"));
  } catch {
    return value;
  }
}

function extractUrlsFromText(text: string) {
  return Array.from(text.matchAll(/https?:\/\/[^\s"'<>\\)]+/gi))
    .map((match) => cleanResultUrl(match[0]))
    .filter(Boolean)
    .filter((url) => !isAssetUrl(url));
}

function isSearchEngineUrl(url: string) {
  try {
    const hostname = new URL(url).hostname.replace(/^www\./, "");
    return hostname === "localhost" || hostname === "127.0.0.1" || SEARCH_HOSTS.some((host) => hostname === host || hostname.endsWith(`.${host}`));
  } catch {
    return true;
  }
}

function isAllowedCandidateUrl(url: string, sourceId: SearchSourceId) {
  if (sourceId === "googleMaps") {
    try {
      const parsed = new URL(url);
      return parsed.hostname.includes("google.") && parsed.pathname.startsWith("/maps")
        ? true
        : !isSearchEngineUrl(url);
    } catch {
      return false;
    }
  }

  return !isSearchEngineUrl(url);
}

function isAssetUrl(url: string) {
  return /\.(png|jpe?g|gif|webp|svg|pdf|zip|mp4|mp3|css|js|ico)(\?|$)/i.test(url);
}

function findAddress(text: string, query: SearchQuery) {
  const addressLike = text.match(/(?:calle|cra|carrera|avenida|av\.|street|st\.|road|rd\.|address|dirección)[^.|\n]{8,110}/i)?.[0];
  return normalizeWhitespace(addressLike ?? [query.city, query.country].filter(Boolean).join(", "));
}

function extractPersonName(text: string) {
  const patterns = [
    /(?:CEO|Founder|Co-Founder|Owner|Propietario|Fundador|Gerente|Director(?:a)?|Contacto|Representante)\s*:?\s+([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(?:\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+){1,3})/i,
    /"name"\s*:\s*"([A-ZÁÉÍÓÚÑ][^"]{4,70})"/,
    /(?:by|por)\s+([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(?:\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+){1,3})/i
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern)?.[1];
    if (match && !looksLikeBusiness(match)) return normalizeWhitespace(match).slice(0, 80);
  }

  return undefined;
}

function looksLikeBusiness(value: string) {
  return /(restaurant|restaurante|agency|agencia|company|empresa|sas|s\.a\.|ltda|inc|llc|studio|group|grupo)/i.test(value);
}

function stripTags(html: string) {
  return html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ");
}

function bestBusinessName(title: string, fallback: string) {
  if (isBlockedTitle(title)) return fallback;
  const cleanTitle = title.split("|")[0].split("-")[0].trim();
  return cleanTitle.length >= 3 ? cleanTitle.slice(0, 140) : fallback;
}

function isBlockedTitle(title: string) {
  return /just a moment|access denied|attention required|verify you are human|403 forbidden|captcha/i.test(title);
}

function nameFromUrl(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function dedupeCandidates(candidates: Candidate[], sourceId: SearchSourceId = "bing") {
  const seen = new Set<string>();
  return candidates.filter((candidate) => {
    if (!isAllowedCandidateUrl(candidate.url, sourceId)) return false;
    const key = candidate.url.toLowerCase().replace(/\/$/, "");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
