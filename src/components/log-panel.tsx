import { ScraperLog } from "@/types/scraper";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function LogPanel({ logs }: { logs: ScraperLog[] }) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Logs visuales</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="max-h-[420px] space-y-2 overflow-auto pr-1">
          {logs.length === 0 ? (
            <p className="text-sm text-muted-foreground">Los eventos aparecerán aquí en tiempo real.</p>
          ) : (
            logs.map((log) => (
              <div key={log.id} className="rounded-md border bg-background/50 p-2 text-xs">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className={cn("font-medium", colorFor(log.level))}>{log.level}</span>
                  <span className="text-muted-foreground">{log.timestamp}</span>
                </div>
                <p className="text-muted-foreground">{log.message}</p>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function colorFor(level: ScraperLog["level"]) {
  if (level === "success") return "text-primary";
  if (level === "warning") return "text-accent";
  if (level === "error") return "text-destructive";
  return "text-foreground";
}
