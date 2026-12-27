import type { DecodedResult } from "./decoder";

/**
 * Splits a single CSV/TSV/semicolon line while respecting double-quoted fields.
 */
export function splitDelimitedLine(line: string): string[] {
  const delimiter = line.includes("\t")
    ? "\t"
    : line.includes(";") && !line.includes(",")
      ? ";"
      : ",";

  if (!line.includes(delimiter)) {
    return [line.replace(/^["']|["']$/g, "").trim()].filter(Boolean);
  }

  const cells: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      cells.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());

  return cells.map((c) => c.replace(/^["']|["']$/g, "").trim());
}

function escapeCsvCell(value: string): string {
  // Neutralize spreadsheet formula injection (=, +, -, @, tab, CR)
  const safeValue = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  if (/[",\r\n]/.test(safeValue)) {
    return `"${safeValue.replace(/"/g, '""')}"`;
  }
  return safeValue;
}

export function resultsToCsv(results: DecodedResult[]): string {
  const header = [
    "Identifier",
    "Status",
    "Entity",
    "Listing",
    "State",
    "Year",
    "Company Type",
    "NIC Code",
    "Industry",
    "Registration No.",
    "Error",
  ];

  const rows = results.map((r) => [
    r.normalized,
    r.valid ? "Valid" : "Invalid",
    r.valid ? (r.entity ?? "") : "",
    r.valid ? (r.listing ?? "") : "",
    r.valid ? (r.stateName ?? "Not encoded") : "",
    r.valid ? (r.year ? String(r.year) : "Not encoded") : "",
    r.valid ? (r.companyType ?? "") : "",
    r.valid ? (r.industryCode ?? "") : "",
    r.valid ? (r.industryLabel ?? "") : "",
    r.valid ? (r.registrationNumber ?? "") : "",
    r.valid ? "" : r.errors.join("; "),
  ]);

  return [header, ...rows]
    .map((row) => row.map(escapeCsvCell).join(","))
    .join("\r\n");
}

export function resultsToTsv(results: DecodedResult[]): string {
  const header = [
    "Identifier",
    "Status",
    "Entity",
    "Listing",
    "State",
    "Year",
    "Company Type",
    "Industry",
    "Registration No.",
    "Error",
  ];

  const rows = results.map((r) => [
    r.normalized,
    r.valid ? "Valid" : "Invalid",
    r.valid ? (r.entity ?? "") : "",
    r.valid ? (r.listing ?? "") : "",
    r.valid ? (r.stateName ?? "Not encoded") : "",
    r.valid ? (r.year ? String(r.year) : "Not encoded") : "",
    r.valid ? (r.companyType ?? "") : "",
    r.valid
      ? r.industryCode
        ? r.industryLabel
          ? `${r.industryCode} — ${r.industryLabel}`
          : r.industryCode
        : "Not encoded"
      : "",
    r.valid ? (r.registrationNumber ?? "Not encoded") : "",
    r.valid ? "" : r.errors.join("; "),
  ]);

  return [header, ...rows].map((row) => row.join("\t")).join("\n");
}
