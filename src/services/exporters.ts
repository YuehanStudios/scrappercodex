import * as XLSX from "xlsx";
import { BusinessLead, SocialProfile } from "@/types/scraper";

type ExportRow = BusinessLead | SocialProfile;

export function exportJson(filename: string, rows: ExportRow[]) {
  download(filename, "application/json", JSON.stringify(rows, null, 2));
}

export function exportCsv(filename: string, rows: ExportRow[]) {
  if (!rows.length) return;
  const headers = Object.keys(flatten(rows[0]));
  const csv = [
    headers.join(","),
    ...rows.map((row) => headers.map((header) => csvEscape(String(flatten(row)[header] ?? ""))).join(","))
  ].join("\n");
  download(filename, "text/csv;charset=utf-8", csv);
}

export function exportXlsx(filename: string, rows: ExportRow[]) {
  const worksheet = XLSX.utils.json_to_sheet(rows.map(flatten));
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "results");
  XLSX.writeFile(workbook, filename);
}

function flatten(row: ExportRow): Record<string, string | number | undefined> {
  return Object.fromEntries(
    Object.entries(row).map(([key, value]) => [key, Array.isArray(value) ? value.join(" | ") : value as string | number | undefined])
  );
}

function csvEscape(value: string) {
  return `"${value.replace(/"/g, '""')}"`;
}

function download(filename: string, mime: string, content: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
