"use client";

import { FormEvent, useState } from "react";
import { ScanSearch } from "lucide-react";
import { analyzeSocialProfiles } from "@/services/social-analyzer";
import { exportCsv, exportJson, exportXlsx } from "@/services/exporters";
import { SocialInput, SocialProfile } from "@/types/scraper";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

export function SocialModule() {
  const [input, setInput] = useState<SocialInput>({ instagram: "", facebook: "", tiktok: "", linkedin: "" });
  const [profiles, setProfiles] = useState<SocialProfile[]>([]);
  const [running, setRunning] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setProfiles([]);
    setRunning(true);
    await analyzeSocialProfiles(input, (profile) => setProfiles((current) => [...current, profile]));
    setRunning(false);
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[420px_1fr]">
      <Card>
        <CardHeader>
          <CardTitle>Análisis de redes públicas</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4" onSubmit={submit}>
            <SocialField label="Instagram" value={input.instagram} onChange={(value) => setInput({ ...input, instagram: value })} />
            <SocialField label="Facebook" value={input.facebook} onChange={(value) => setInput({ ...input, facebook: value })} />
            <SocialField label="TikTok" value={input.tiktok} onChange={(value) => setInput({ ...input, tiktok: value })} />
            <SocialField label="LinkedIn" value={input.linkedin} onChange={(value) => setInput({ ...input, linkedin: value })} />
            <Button disabled={running}>
              <ScanSearch className="h-4 w-4" />
              {running ? "Analizando..." : "Analizar perfiles"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="gap-3 md:flex-row md:items-center md:justify-between">
          <CardTitle>Perfiles analizados</CardTitle>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={!profiles.length} onClick={() => exportCsv("social-profiles.csv", profiles)}>CSV</Button>
            <Button variant="outline" size="sm" disabled={!profiles.length} onClick={() => exportXlsx("social-profiles.xlsx", profiles)}>XLSX</Button>
            <Button variant="outline" size="sm" disabled={!profiles.length} onClick={() => exportJson("social-profiles.json", profiles)}>JSON</Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3">
            {profiles.length === 0 ? (
              <div className="rounded-md border border-dashed p-8 text-center text-sm text-muted-foreground">
                Agrega URLs públicas para analizar nombre, bio, seguidores y señales visibles.
              </div>
            ) : profiles.map((profile) => (
              <div key={profile.id} className="rounded-md border p-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-medium">{profile.profileName || profile.url}</div>
                    <a className="text-xs text-primary hover:underline" href={profile.url} target="_blank" rel="noreferrer">{profile.url}</a>
                  </div>
                  <Badge>{profile.network} · {profile.status}</Badge>
                </div>
                <div className="grid gap-2 text-sm text-muted-foreground md:grid-cols-3">
                  <p>{profile.bio || "Bio no disponible para lectura directa."}</p>
                  <p>Seguidores: {profile.followers || "no visible"}</p>
                  <p>Engagement: {profile.visibleEngagement || "no visible"}</p>
                </div>
                {profile.notes && <p className="mt-3 text-xs text-muted-foreground">{profile.notes}</p>}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function SocialField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <div className="grid gap-2">
      <Label>{label}</Label>
      <Input value={value} onChange={(event) => onChange(event.target.value)} placeholder={`https://${label.toLowerCase()}.com/perfil`} />
    </div>
  );
}
