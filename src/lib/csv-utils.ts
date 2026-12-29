import type { Entity, EntityKind } from "@/types";
import { normalizeBillingCycle } from "@/lib/billing";

export type CsvResourceType = Extract<
  EntityKind,
  "domain" | "hosting" | "email" | "subscription"
>;
export type CsvRecord = Record<string, string>;
export type CsvValidRow = { rowNumber: number; values: CsvRecord };
export type CsvRowError = {
  rowNumber: number;
  errors: string[];
  values: CsvRecord;
};

const configs: Record<
  CsvResourceType,
  { fileSlug: string; headers: string[]; sampleRows: string[][] }
> = {
  domain: {
    fileSlug: "domains",
    headers: [
      "name",
      "registrar",
      "planName",
      "billingCycle",
      "cost",
      "currency",
      "registeredOn",
      "expiryDate",
      "accountId",
      "status",
    ],
    sampleRows: [
      ["example.com", "GoDaddy", "Basic", "Yearly", "20", "USD", "2025-01-01", "2027-01-01", "", "Active"],
      ["example.org", "Cloudflare", "Pro", "Yearly", "12", "USD", "2025-03-15", "2027-03-15", "", "Active"],
    ],
  },
  hosting: {
    fileSlug: "hosting",
    headers: [
      "name",
      "provider",
      "type",
      "planName",
      "billingCycle",
      "cost",
      "currency",
      "renewalDate",
      "status",
      "accountId",
      "domainId",
    ],
    sampleRows: [
      ["Business hosting", "Hostinger", "Shared Hosting", "Business", "Monthly", "15", "USD", "2027-01-15", "Active", "", ""],
      ["Production VPS", "AWS", "VPS", "Pro", "Yearly", "240", "USD", "2027-06-01", "Active", "", ""],
    ],
  },
  email: {
    fileSlug: "email-accounts",
    headers: [
      "address",
      "provider",
      "assignedUser",
      "planName",
      "billingCycle",
      "cost",
      "currency",
      "renewalDate",
      "status",
      "accountId",
      "domainId",
    ],
    sampleRows: [
      ["hello@example.com", "Zoho Mail", "Operations", "Mail Lite", "Monthly", "4", "USD", "2027-01-10", "Active", "", ""],
      ["team@example.org", "Google Workspace", "Team", "Business Starter", "Monthly", "7", "USD", "2027-02-01", "Active", "", ""],
    ],
  },
  subscription: {
    fileSlug: "subscriptions",
    headers: [
      "name",
      "provider",
      "planName",
      "billingCycle",
      "cost",
      "currency",
      "renewalDate",
      "status",
      "accountId",
      "billingEmail",
    ],
    sampleRows: [
      ["ChatGPT", "OpenAI", "Plus", "Monthly", "20", "USD", "2027-01-20", "Active", "", "billing@example.com"],
      ["Design tool", "Figma", "Professional", "Yearly", "144", "USD", "2027-04-05", "Active", "", "billing@example.com"],
    ],
  },
};

function encodeField(value: unknown) {
  const text = value == null ? "" : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function downloadCsv(filename: string, rows: string[][]) {
  const csv = `\uFEFF${rows.map((row) => row.map(encodeField).join(",")).join("\r\n")}`;
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function valueForExport(
  resourceType: CsvResourceType,
  record: Entity,
  header: string,
) {
  if (header === "name" && resourceType === "email") return record.address;
  if (header === "registrar" && resourceType === "domain") return record.registrar;
  if (header === "provider" && resourceType !== "domain") return record.provider;
  if (header === "planName") return record.planName ?? record.plan;
  if (header === "cost" && resourceType === "subscription") return record.amount;
  if (header === "expiryDate" && resourceType === "domain") return record.renewalDate;
  if (header === "status" && resourceType === "domain") {
    const date = String(record.renewalDate ?? "");
    if (!date) return "Unknown";
    const days = Math.ceil(
      (Date.parse(`${date}T00:00:00Z`) - Date.now()) / 86_400_000,
    );
    return days < 0 ? "Expired" : days <= 30 ? "Upcoming" : "Active";
  }
  return record[header];
}

export function exportRecordsToCsv(
  resourceType: CsvResourceType,
  records: Entity[],
) {
  const config = configs[resourceType];
  const rows = [
    config.headers,
    ...records.map((record) =>
      config.headers.map((header) => {
        const value = valueForExport(resourceType, record, header);
        return value == null ? "" : String(value);
      }),
    ),
  ];
  const date = new Date().toISOString().slice(0, 10);
  downloadCsv(`digitalhub-${config.fileSlug}-${date}.csv`, rows);
}

export function downloadSampleCsv(resourceType: CsvResourceType) {
  const config = configs[resourceType];
  downloadCsv(`digitalhub-${config.fileSlug}-sample.csv`, [
    config.headers,
    ...config.sampleRows,
  ]);
}

function parseCsv(text: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (quoted) {
      if (character === '"' && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
      } else {
        field += character;
      }
    } else if (character === '"' && field.length === 0) {
      quoted = true;
    } else if (character === ",") {
      row.push(field);
      field = "";
    } else if (character === "\n" || character === "\r") {
      if (character === "\r" && text[index + 1] === "\n") index += 1;
      row.push(field);
      if (row.some((value) => value.trim())) rows.push(row);
      row = [];
      field = "";
    } else {
      field += character;
    }
  }
  if (quoted) throw new Error("CSV contains an unclosed quoted field.");
  row.push(field);
  if (row.some((value) => value.trim())) rows.push(row);
  return rows;
}

function canonicalHeader(header: string, resourceType: CsvResourceType) {
  const key = header.replace(/^\uFEFF/, "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");
  const common: Record<string, string> = {
    plan: "planName",
    planname: "planName",
    billingcycle: "billingCycle",
    renewaldate: "renewalDate",
    expirydate: "renewalDate",
    expirationdate: "renewalDate",
    registeredon: "registeredOn",
    accountid: "accountId",
    domainid: "domainId",
    assigneduser: "assignedUser",
    billingemail: "billingEmail",
  };
  if (key in common) return common[key];
  if (key === "provider" && resourceType === "domain") return "registrar";
  if (["expirydate", "expirationdate"].includes(key) && resourceType !== "domain") return "renewalDate";
  if (["registrar", "provider", "currency", "status", "name", "type", "cost", "amount", "address"].includes(key)) {
    if (key === "address" || (key === "name" && resourceType === "email")) return "address";
    if (key === "amount" && resourceType === "subscription") return "cost";
    return key;
  }
  return key;
}

function validIsoDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function mapToResourceValues(
  resourceType: CsvResourceType,
  values: CsvRecord,
): CsvRecord {
  const mapped = { ...values };
  if (resourceType === "domain") {
    if (mapped.renewalDate !== undefined) mapped.renewalDate = String(mapped.renewalDate);
  }
  if (resourceType === "subscription") {
    mapped.amount = mapped.cost ?? "";
    delete mapped.cost;
  }
  if (resourceType === "domain") delete mapped.status;
  delete mapped.expiryDate;
  return mapped;
}

export function parseAndValidateCsv(
  resourceType: CsvResourceType,
  csvText: string,
): { validRows: CsvValidRow[]; rowErrors: CsvRowError[] } {
  let rows: string[][];
  try {
    rows = parseCsv(csvText.replace(/^\uFEFF/, ""));
  } catch (error) {
    return {
      validRows: [],
      rowErrors: [{
        rowNumber: 1,
        errors: [error instanceof Error ? error.message : "Unable to parse CSV."],
        values: {},
      }],
    };
  }
  if (rows.length < 2) {
    return {
      validRows: [],
      rowErrors: [{ rowNumber: 1, errors: ["CSV must include a header and at least one data row."], values: {} }],
    };
  }

  const headers = rows[0].map((header) => canonicalHeader(header, resourceType));
  const requiredByType: Record<CsvResourceType, string[]> = {
    domain: ["name", "registrar", "registeredOn", "cost"],
    hosting: ["name", "provider", "type", "cost"],
    email: ["address", "provider", "assignedUser"],
    subscription: ["name", "provider", "planName", "cost", "renewalDate"],
  };
  const validRows: CsvValidRow[] = [];
  const rowErrors: CsvRowError[] = [];

  rows.slice(1).forEach((cells, index) => {
    const rowNumber = index + 2;
    const values: CsvRecord = {};
    const errors: string[] = [];
    if (cells.length !== headers.length) {
      errors.push(`Expected ${headers.length} columns, found ${cells.length}.`);
    }
    headers.forEach((header, cellIndex) => {
      values[header] = (cells[cellIndex] ?? "").trim();
    });

    for (const required of requiredByType[resourceType]) {
      if (!values[required]?.trim()) errors.push(`${required} is required.`);
    }
    if (values.billingCycle) {
      const cycle = values.billingCycle.trim().toLowerCase();
      if (!["weekly", "monthly", "yearly", "annual"].includes(cycle)) {
        errors.push("billingCycle must be Weekly, Monthly, or Yearly.");
      } else {
        values.billingCycle = normalizeBillingCycle(cycle);
      }
    } else {
      values.billingCycle = "Monthly";
    }
    if (values.currency) {
      values.currency = values.currency.toUpperCase();
      if (!["USD", "INR"].includes(values.currency)) {
        errors.push("currency must be USD or INR.");
      }
    } else {
      values.currency = "USD";
    }
    if (values.cost && (!Number.isFinite(Number(values.cost)) || Number(values.cost) < 0)) {
      errors.push("cost must be a non-negative number.");
    }
    if (values.planName && /^\d+$/.test(values.planName)) {
      errors.push("Plan name should be a plan label like Plus or Pro, not a number.");
    }
    for (const field of ["registeredOn", "renewalDate"]) {
      if (values[field] && !validIsoDate(values[field])) {
        errors.push(`${field} must use YYYY-MM-DD format.`);
      }
    }
    if (resourceType !== "domain" && !values.status) values.status = "Active";

    if (errors.length) {
      rowErrors.push({ rowNumber, errors, values });
    } else {
      validRows.push({ rowNumber, values: mapToResourceValues(resourceType, values) });
    }
  });

  return { validRows, rowErrors };
}
