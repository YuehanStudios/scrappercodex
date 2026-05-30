"use client";

import { useMemo, useState } from "react";
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  useReactTable
} from "@tanstack/react-table";
import { Download, ExternalLink, FileJson, FileSpreadsheet, Search } from "lucide-react";
import { BusinessLead } from "@/types/scraper";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { exportCsv, exportJson, exportXlsx } from "@/services/exporters";
import { safeHostname } from "@/lib/utils";

export function ResultsTable({ leads }: { leads: BusinessLead[] }) {
  const [globalFilter, setGlobalFilter] = useState("");
  const [requiredFields, setRequiredFields] = useState({
    email: false,
    website: false,
    phone: false
  });

  const filteredLeads = useMemo(() => {
    return leads.filter((lead) => {
      if (requiredFields.email && !lead.email) return false;
      if (requiredFields.website && !lead.website) return false;
      if (requiredFields.phone && !lead.phone) return false;
      return true;
    });
  }, [leads, requiredFields]);

  const columns = useMemo<ColumnDef<BusinessLead>[]>(() => [
    {
      accessorKey: "name",
      header: "Negocio",
      cell: ({ row }) => (
        <div className="min-w-[180px]">
          <div className="font-medium">{row.original.name}</div>
          <div className="text-xs text-muted-foreground">{row.original.address || "Sin dirección"}</div>
        </div>
      )
    },
    {
      accessorKey: "website",
      header: "Web",
      cell: ({ row }) => row.original.website ? <LinkCell href={row.original.website} label={safeHostname(row.original.website)} /> : "—"
    },
    { accessorKey: "contactName", header: "Persona", cell: ({ getValue }) => getValue<string>() || "—" },
    { accessorKey: "phone", header: "Teléfono", cell: ({ getValue }) => getValue<string>() || "—" },
    { accessorKey: "email", header: "Correo", cell: ({ getValue }) => getValue<string>() || "—" },
    {
      accessorKey: "instagram",
      header: "Social",
      cell: ({ row }) => (
        <div className="flex flex-wrap gap-1">
          {row.original.instagram && <SocialLink href={row.original.instagram} label="IG" />}
          {row.original.facebook && <SocialLink href={row.original.facebook} label="FB" />}
          {row.original.linkedin && <SocialLink href={row.original.linkedin} label="IN" />}
          {!row.original.instagram && !row.original.facebook && !row.original.linkedin && <span>—</span>}
        </div>
      )
    },
    {
      accessorKey: "source",
      header: "Fuente",
      cell: ({ row }) => <Badge>{row.original.source}</Badge>
    },
    {
      accessorKey: "confidence",
      header: "Conf.",
      cell: ({ getValue }) => `${getValue<number>()}%`
    },
    {
      accessorKey: "googleMaps",
      header: "Maps",
      cell: ({ row }) => row.original.googleMaps ? <LinkCell href={row.original.googleMaps} label="Abrir" /> : "—"
    }
  ], []);

  const table = useReactTable({
    data: filteredLeads,
    columns,
    state: { globalFilter },
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel()
  });

  const exportRows = table.getFilteredRowModel().rows.map((row) => row.original);

  return (
    <Card>
      <CardHeader className="gap-3 md:flex-row md:items-center md:justify-between">
        <CardTitle>Resultados en vivo</CardTitle>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input className="pl-9 sm:w-64" value={globalFilter} onChange={(event) => setGlobalFilter(event.target.value)} placeholder="Filtrar tabla" />
          </div>
          <Button variant="outline" size="sm" disabled={!exportRows.length} onClick={() => exportCsv("leads.csv", exportRows)}>
            <Download className="h-4 w-4" /> CSV
          </Button>
          <Button variant="outline" size="sm" disabled={!exportRows.length} onClick={() => exportXlsx("leads.xlsx", exportRows)}>
            <FileSpreadsheet className="h-4 w-4" /> XLSX
          </Button>
          <Button variant="outline" size="sm" disabled={!exportRows.length} onClick={() => exportJson("leads.json", exportRows)}>
            <FileJson className="h-4 w-4" /> JSON
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-xs font-medium text-muted-foreground">Mostrar solo leads con</span>
          <RequiredFilter label="Con correo" checked={requiredFields.email} onCheckedChange={(checked) => setRequiredFields((value) => ({ ...value, email: checked }))} />
          <RequiredFilter label="Con pagina" checked={requiredFields.website} onCheckedChange={(checked) => setRequiredFields((value) => ({ ...value, website: checked }))} />
          <RequiredFilter label="Con telefono" checked={requiredFields.phone} onCheckedChange={(checked) => setRequiredFields((value) => ({ ...value, phone: checked }))} />
          <Badge>{filteredLeads.length} visibles</Badge>
        </div>
        <div className="overflow-hidden rounded-md border">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-secondary/70 text-xs text-muted-foreground">
                {table.getHeaderGroups().map((headerGroup) => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <th key={header.id} className="whitespace-nowrap px-3 py-3 text-left font-medium">
                        {flexRender(header.column.columnDef.header, header.getContext())}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody>
                {table.getRowModel().rows.length ? table.getRowModel().rows.map((row) => (
                  <tr key={row.id} className="border-t hover:bg-secondary/40">
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-3 py-3 align-top">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={columns.length} className="h-32 text-center text-muted-foreground">
                      Inicia una búsqueda para poblar la tabla.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 text-sm">
          <span className="text-muted-foreground">
            Página {table.getState().pagination.pageIndex + 1} de {Math.max(table.getPageCount(), 1)}
          </span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>
              Anterior
            </Button>
            <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>
              Siguiente
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function RequiredFilter({ label, checked, onCheckedChange }: { label: string; checked: boolean; onCheckedChange: (checked: boolean) => void }) {
  return (
    <label className="inline-flex items-center gap-2 rounded-md border bg-background px-2.5 py-1.5">
      <Checkbox checked={checked} onCheckedChange={(value) => onCheckedChange(Boolean(value))} />
      {label}
    </label>
  );
}

function LinkCell({ href, label }: { href: string; label: string }) {
  return (
    <a className="inline-flex max-w-[180px] items-center gap-1 truncate text-primary hover:underline" href={href} target="_blank" rel="noreferrer">
      <span className="truncate">{label}</span>
      <ExternalLink className="h-3 w-3 shrink-0" />
    </a>
  );
}

function SocialLink({ href, label }: { href: string; label: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" title={`Abrir ${label}`}>
      <Badge className="transition-colors hover:border-primary hover:text-primary">{label}</Badge>
    </a>
  );
}
