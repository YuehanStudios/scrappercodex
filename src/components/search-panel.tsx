"use client";

import { FormEvent, useState } from "react";
import { Pause, Play, Search, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { SearchQuery, ScraperStatus, SearchSourceId } from "@/types/scraper";

type Props = {
  status: ScraperStatus;
  progress: number;
  total: number;
  onStart: (query: SearchQuery) => void;
  onSearchMore: () => void;
  canSearchMore: boolean;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
};

export function SearchPanel({ status, progress, total, onStart, onSearchMore, canSearchMore, onPause, onResume, onStop }: Props) {
  const [query, setQuery] = useState<SearchQuery>({
    keyword: "restaurantes",
    city: "Bogotá",
    country: "Colombia",
    niche: "comida italiana",
    maxResults: 25,
    sources: ["google", "googleMaps", "bing", "duckduckgo", "yahoo", "linkedin", "facebook", "instagram"],
    usePublicProxy: true,
    searchPage: 0
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    startSearch();
  }

  function startSearch() {
    if (running || paused || query.sources.length === 0) return;
    onStart(query);
  }

  const running = status === "running";
  const paused = status === "paused";

  return (
    <Card className="shadow-glow">
      <CardHeader className="pb-4">
        <CardTitle>Live scraper empresarial</CardTitle>
      </CardHeader>
      <CardContent>
        <form className="grid gap-4 lg:grid-cols-4" onSubmit={submit}>
          <Field label="Palabra clave">
            <Input value={query.keyword} onChange={(event) => setQuery({ ...query, keyword: event.target.value })} placeholder="restaurantes" />
          </Field>
          <Field label="Ciudad">
            <Input value={query.city} onChange={(event) => setQuery({ ...query, city: event.target.value })} placeholder="Bogotá" />
          </Field>
          <Field label="País">
            <Input value={query.country} onChange={(event) => setQuery({ ...query, country: event.target.value })} placeholder="Colombia" />
          </Field>
          <Field label="Nicho">
            <Input value={query.niche} onChange={(event) => setQuery({ ...query, niche: event.target.value })} placeholder="agencias marketing" />
          </Field>

          <div className="lg:col-span-3">
            <div className="mb-2 flex items-center justify-between">
              <Label>Límite máximo de resultados</Label>
              <span className="text-sm font-medium">{query.maxResults}</span>
            </div>
            <Slider value={[query.maxResults]} min={5} max={100} step={5} onValueChange={([value]) => setQuery({ ...query, maxResults: value })} />
          </div>

          <div className="lg:col-span-4">
            <Label>Buscadores fuente</Label>
            <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
              {SOURCE_OPTIONS.map((source) => (
                <label key={source.id} className="flex items-center gap-2 rounded-md border bg-background/70 px-3 py-2 text-sm">
                  <Checkbox
                    checked={query.sources.includes(source.id)}
                    onCheckedChange={(checked) => {
                      const sources = checked
                        ? [...query.sources, source.id]
                        : query.sources.filter((item) => item !== source.id);
                      setQuery({ ...query, sources });
                    }}
                  />
                  {source.label}
                </label>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 flex flex-col gap-2 rounded-md border bg-background/70 p-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <Label>Usar proxy público de lectura</Label>
              <p className="mt-1 text-xs text-muted-foreground">
                Intenta leer buscadores y páginas que bloquean CORS sin crear backend propio.
              </p>
            </div>
            <Switch checked={query.usePublicProxy} onCheckedChange={(checked) => setQuery({ ...query, usePublicProxy: checked })} />
          </div>

          <div className="flex items-end gap-2">
            <Button type="button" disabled={running || paused || query.sources.length === 0} className="flex-1" onClick={startSearch}>
              <Search className="h-4 w-4" />
              Buscar
            </Button>
            <Button type="button" variant="outline" disabled={running || paused || !canSearchMore} onClick={onSearchMore}>
              Buscar mas
            </Button>
            {running ? (
              <Button type="button" variant="secondary" size="icon" onClick={onPause} title="Pausar">
                <Pause className="h-4 w-4" />
              </Button>
            ) : (
              <Button type="button" variant="secondary" size="icon" disabled={!paused} onClick={onResume} title="Reanudar">
                <Play className="h-4 w-4" />
              </Button>
            )}
            <Button type="button" variant="destructive" size="icon" disabled={!running && !paused} onClick={onStop} title="Detener">
              <Square className="h-4 w-4" />
            </Button>
          </div>
        </form>

        <div className="mt-5 grid gap-3 md:grid-cols-[1fr_160px]">
          <Progress value={progress} />
          <div className="text-sm text-muted-foreground">
            {progress}% completado · {total} encontrados
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

const SOURCE_OPTIONS: Array<{ id: SearchSourceId; label: string }> = [
  { id: "google", label: "Google" },
  { id: "googleMaps", label: "Google Maps" },
  { id: "bing", label: "Bing" },
  { id: "duckduckgo", label: "DuckDuckGo" },
  { id: "yahoo", label: "Yahoo" },
  { id: "brave", label: "Brave" },
  { id: "ecosia", label: "Ecosia" },
  { id: "linkedin", label: "LinkedIn" },
  { id: "facebook", label: "Facebook" },
  { id: "instagram", label: "Instagram" }
];

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-2">
      <Label>{label}</Label>
      {children}
    </div>
  );
}
