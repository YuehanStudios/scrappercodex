"use client";

import { Moon, ShieldCheck, Sparkles, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { LogPanel } from "@/components/log-panel";
import { ResultsTable } from "@/components/results-table";
import { SearchPanel } from "@/components/search-panel";
import { SocialModule } from "@/components/social-module";
import { StatStrip } from "@/components/stat-strip";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLiveScraper } from "@/hooks/use-live-scraper";

export function Dashboard() {
  const scraper = useLiveScraper();
  const [dark, setDark] = useState(true);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  return (
    <main className="min-h-screen bg-background grid-bg">
      <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-5 px-4 py-5 md:px-6">
        <header className="flex flex-col gap-4 rounded-lg border bg-card/92 p-4 backdrop-blur md:flex-row md:items-center md:justify-between">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Badge className="border-primary/30 bg-primary/10 text-primary">
                <Sparkles className="mr-1 h-3 w-3" />
                Frontend only
              </Badge>
              <Badge>
                <ShieldCheck className="mr-1 h-3 w-3" />
                Memoria temporal
              </Badge>
            </div>
            <h1 className="text-2xl font-semibold tracking-normal md:text-3xl">Live Company Scraper</h1>
            <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
              Busca información pública empresarial, observa el progreso en vivo y exporta CSV, XLSX o JSON directamente desde el navegador.
            </p>
          </div>
          <Button variant="outline" size="icon" onClick={() => setDark((value) => !value)} title="Cambiar tema">
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
        </header>

        <Tabs defaultValue="scraper">
          <TabsList>
            <TabsTrigger value="scraper">Empresas</TabsTrigger>
            <TabsTrigger value="social">Redes</TabsTrigger>
            <TabsTrigger value="limits">Límites</TabsTrigger>
          </TabsList>

          <TabsContent value="scraper" className="space-y-4">
            <SearchPanel
              status={scraper.status}
              progress={scraper.progress}
              total={scraper.stats.total}
              onStart={scraper.start}
              onSearchMore={scraper.searchMore}
              canSearchMore={scraper.canSearchMore}
              onPause={scraper.pause}
              onResume={scraper.resume}
              onStop={scraper.stop}
            />
            <StatStrip stats={scraper.stats} />
            <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
              <ResultsTable leads={scraper.leads} />
              <LogPanel logs={scraper.logs} />
            </div>
          </TabsContent>

          <TabsContent value="social">
            <SocialModule />
          </TabsContent>

          <TabsContent value="limits">
            <div className="rounded-lg border bg-card p-5 text-sm leading-6 text-muted-foreground">
              <h2 className="mb-2 text-base font-semibold text-foreground">Funcionamiento sin backend</h2>
              <p>
                La app no guarda sesiones, leads ni resultados. Todo vive en estado React y los archivos se generan con Blob/XLSX en el cliente.
              </p>
              <p className="mt-3">
                Los navegadores bloquean muchas lecturas directas por CORS, login walls y políticas anti automatización. Por eso el scraper usa delays aleatorios, throttling, retries, rotación simulada de user agent y registra cada bloqueo visualmente sin persistir datos.
              </p>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </main>
  );
}
