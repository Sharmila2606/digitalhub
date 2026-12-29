"use client";

import { useState } from "react";
import { Download, FileUp, Upload } from "lucide-react";
import { toast } from "sonner";
import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/primitives";
import {
  downloadSampleCsv,
  parseAndValidateCsv,
  type CsvResourceType,
  type CsvRowError,
  type CsvValidRow,
} from "@/lib/csv-utils";

export type CsvImportResult = {
  importedRows: number[];
  rowErrors: CsvRowError[];
};

export function CsvImportModal({
  resourceType,
  open,
  onOpenChange,
  onImport,
}: {
  resourceType: CsvResourceType;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImport: (rows: CsvValidRow[]) => Promise<CsvImportResult>;
}) {
  const [parsed, setParsed] = useState<ReturnType<typeof parseAndValidateCsv> | null>(null);
  const [fileName, setFileName] = useState("");
  const [reading, setReading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importErrors, setImportErrors] = useState<CsvRowError[]>([]);

  const loadFile = async (file?: File) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setParsed({
        validRows: [],
        rowErrors: [{ rowNumber: 1, errors: ["Choose a .csv file."], values: {} }],
      });
      return;
    }
    setReading(true);
    setFileName(file.name);
    setImportErrors([]);
    try {
      setParsed(parseAndValidateCsv(resourceType, await file.text()));
    } catch (error) {
      setParsed({
        validRows: [],
        rowErrors: [{
          rowNumber: 1,
          errors: [error instanceof Error ? error.message : "Unable to read CSV."],
          values: {},
        }],
      });
    } finally {
      setReading(false);
    }
  };

  const importRows = async () => {
    if (!parsed?.validRows.length) return;
    setImporting(true);
    try {
      const result = await onImport(parsed.validRows);
      const imported = new Set(result.importedRows);
      const remainingRows = parsed.validRows.filter((row) => !imported.has(row.rowNumber));
      const remainingErrors = [
        ...parsed.rowErrors,
        ...result.rowErrors,
      ].sort((a, b) => a.rowNumber - b.rowNumber);
      setParsed({ validRows: remainingRows, rowErrors: remainingErrors });
      setImportErrors(result.rowErrors);
      if (imported.size > 0) {
        toast.success(`Imported ${imported.size} ${resourceType} records`);
      }
      if (result.rowErrors.length > 0)
        toast.error(`${result.rowErrors.length} row(s) could not be imported`);
      if (remainingRows.length === 0 && remainingErrors.length === 0) {
        onOpenChange(false);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to import CSV.";
      setImportErrors([{ rowNumber: 1, errors: [message], values: {} }]);
    } finally {
      setImporting(false);
    }
  };

  const allRows = [
    ...(parsed?.validRows ?? []).map((row) => ({
      rowNumber: row.rowNumber,
      values: row.values,
      errors: [] as string[],
    })),
    ...(parsed?.rowErrors ?? []).map((row) => ({
      rowNumber: row.rowNumber,
      values: row.values,
      errors: row.errors,
    })),
  ].sort((a, b) => a.rowNumber - b.rowNumber);
  const previewKeys = [
    "name",
    "address",
    "provider",
    "registrar",
    "planName",
    "billingCycle",
    "cost",
    "currency",
    "renewalDate",
    "registeredOn",
  ].filter((key) => allRows.some((row) => row.values[key]));

  const close = (nextOpen: boolean) => {
    if (!nextOpen && !importing) {
      setParsed(null);
      setFileName("");
      setImportErrors([]);
    }
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>Import CSV</DialogTitle>
          <DialogDescription>
            Review row validation before importing valid {resourceType} records.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              className="text-xs font-medium text-blue-700 underline underline-offset-2"
              onClick={() => downloadSampleCsv(resourceType)}
            >
              <Download className="mr-1 inline size-3.5" />
              Download sample CSV template
            </button>
            <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-500">
              <Upload className="size-3.5" />
              {fileName || "Browse CSV"}
              <input
                type="file"
                accept=".csv,text/csv"
                className="sr-only"
                onChange={(event) => void loadFile(event.target.files?.[0])}
              />
            </label>
          </div>
          <label
            className="flex min-h-28 cursor-pointer flex-col items-center justify-center rounded-md border border-dashed border-slate-300 bg-slate-50/60 px-4 py-5 text-center dark:border-slate-700 dark:bg-slate-900/50"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              void loadFile(event.dataTransfer.files[0]);
            }}
          >
            <FileUp className="size-5 text-slate-500" />
            <span className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-200">
              {reading ? "Reading CSV..." : fileName || "Drop a .csv file here or click to browse"}
            </span>
            <span className="mt-1 text-xs text-slate-500">
              CSV contents are validated locally before import.
            </span>
            <input
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              onChange={(event) => void loadFile(event.target.files?.[0])}
            />
          </label>
          {parsed && (
            <>
              <div className="flex items-center gap-2 text-xs">
                <Badge tone="success">{parsed.validRows.length} valid</Badge>
                <Badge tone={parsed.rowErrors.length ? "warning" : "neutral"}>
                  {parsed.rowErrors.length} with errors
                </Badge>
              </div>
              <div className="max-h-72 overflow-auto rounded-md border border-slate-200 dark:border-slate-800">
                <table className="w-full min-w-[640px] text-left text-xs">
                  <thead className="sticky top-0 bg-slate-50 dark:bg-slate-900">
                    <tr>
                      <th className="px-3 py-2">Row</th>
                      {previewKeys.map((key) => (
                        <th key={key} className="px-3 py-2">{key}</th>
                      ))}
                      <th className="px-3 py-2">Validation</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allRows.slice(0, 100).map((row) => (
                      <tr key={row.rowNumber} className="border-t border-slate-100 dark:border-slate-800">
                        <td className="px-3 py-2">{row.rowNumber}</td>
                        {previewKeys.map((key) => (
                          <td key={key} className="max-w-40 truncate px-3 py-2">
                            {row.values[key] || "—"}
                          </td>
                        ))}
                        <td className="px-3 py-2">
                          {row.errors.length ? (
                            <div className="space-y-1">
                              <Badge tone="warning">Invalid</Badge>
                              <p className="max-w-64 whitespace-normal text-amber-800">
                                {row.errors.join(" ")}
                              </p>
                            </div>
                          ) : (
                            <Badge tone="success">Valid</Badge>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {allRows.length > 100 && (
                  <p className="border-t border-slate-100 p-2 text-center text-xs text-slate-500">
                    Showing first 100 rows of {allRows.length}.
                  </p>
                )}
              </div>
              {importErrors.length > 0 && (
                <div role="alert" className="rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  {importErrors.map((row) => (
                    <p key={`${row.rowNumber}-${row.errors.join(",")}`}>
                      Row {row.rowNumber}: {row.errors.join(" ")}
                    </p>
                  ))}
                </div>
              )}
              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <Button type="button" variant="outline" onClick={() => close(false)} disabled={importing}>
                  Cancel
                </Button>
                <Button type="button" onClick={() => void importRows()} disabled={!parsed.validRows.length || importing}>
                  {importing ? "Importing..." : `Import ${parsed.validRows.length} Records`}
                </Button>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
