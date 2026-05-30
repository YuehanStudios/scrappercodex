"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { runBusinessScrape } from "@/services/browser-scraper";
import { BusinessLead, ScraperLog, ScraperStatus, SearchQuery } from "@/types/scraper";
import { uid } from "@/lib/utils";

export function useLiveScraper() {
  const [status, setStatus] = useState<ScraperStatus>("idle");
  const [leads, setLeads] = useState<BusinessLead[]>([]);
  const [logs, setLogs] = useState<ScraperLog[]>([]);
  const [progress, setProgress] = useState(0);
  const [lastQuery, setLastQuery] = useState<SearchQuery | null>(null);
  const pausedRef = useRef(false);
  const stoppedRef = useRef(false);

  const addLog = useCallback((log: Omit<ScraperLog, "id" | "timestamp">) => {
    setLogs((current) => [
      {
        ...log,
        id: uid("log"),
        timestamp: new Date().toLocaleTimeString()
      },
      ...current
    ].slice(0, 80));
  }, []);

  const start = useCallback(async (query: SearchQuery, append = false) => {
    const nextQuery = { ...query, searchPage: append ? query.searchPage : 0 };
    if (!append) {
      setLeads([]);
      setLogs([]);
    }
    setProgress(0);
    setStatus("running");
    setLastQuery(nextQuery);
    pausedRef.current = false;
    stoppedRef.current = false;

    try {
      await runBusinessScrape(nextQuery, {
        onLead: (lead) => setLeads((current) => {
          const key = `${lead.website ?? ""}-${lead.name}`.toLowerCase();
          const exists = current.some((item) => `${item.website ?? ""}-${item.name}`.toLowerCase() === key);
          return exists ? current : [...current, lead];
        }),
        onLog: addLog,
        onProgress: setProgress,
        shouldPause: () => pausedRef.current,
        shouldStop: () => stoppedRef.current
      });
      setStatus(stoppedRef.current ? "stopped" : "completed");
    } catch (error) {
      addLog({ level: "error", message: error instanceof Error ? error.message : "Error desconocido" });
      setStatus("error");
    }
  }, [addLog]);

  const searchMore = useCallback(async () => {
    if (!lastQuery) return;
    await start({ ...lastQuery, searchPage: lastQuery.searchPage + 1 }, true);
  }, [lastQuery, start]);

  const pause = useCallback(() => {
    pausedRef.current = true;
    setStatus("paused");
    addLog({ level: "warning", message: "Scraping pausado." });
  }, [addLog]);

  const resume = useCallback(() => {
    pausedRef.current = false;
    setStatus("running");
    addLog({ level: "info", message: "Scraping reanudado." });
  }, [addLog]);

  const stop = useCallback(() => {
    stoppedRef.current = true;
    pausedRef.current = false;
    setStatus("stopped");
    addLog({ level: "warning", message: "Solicitud de detención enviada." });
  }, [addLog]);

  const stats = useMemo(() => ({
    total: leads.length,
    withEmail: leads.filter((lead) => lead.email).length,
    withPhone: leads.filter((lead) => lead.phone).length,
    withSocial: leads.filter((lead) => lead.instagram || lead.facebook || lead.linkedin).length
  }), [leads]);

  return { status, leads, logs, progress, stats, start, searchMore, canSearchMore: Boolean(lastQuery), pause, resume, stop };
}
