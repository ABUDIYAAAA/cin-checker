import { splitDelimitedLine } from "./csv";
import {
  COMPANY_TYPES,
  HEADER_TOKENS,
  NIC_DIVISIONS,
  STATE_CODES,
} from "./lookups";

export { resultsToCsv, resultsToTsv } from "./csv";

export type EntityKind = "Company" | "LLP";
export type ListingStatus = "Listed" | "Unlisted" | "Not applicable";

export interface DecodedResult {
  lineNumber: number;
  raw: string;
  normalized: string;
  /** True only when both formatValid and semanticValid pass. */
  valid: boolean;
  /** Character-level structural match (21-char CIN or AAA-1234 LLPIN). */
  formatValid: boolean;
  /** Known MCA code lookups and statutory domain rules (e.g., OPC >= 2014). */
  semanticValid: boolean;
  /** Always false in Phase 1 — no live MCA registry lookup is performed. */
  registryVerified: false;
  isDuplicate: boolean;
  entity: EntityKind | null;
  listing: ListingStatus | null;
  stateCode: string | null;
  stateName: string | null;
  stateIsHistorical: boolean;
  year: number | null;
  companyTypeCode: string | null;
  companyType: string | null;
  industryCode: string | null;
  industryLabel: string | null;
  registrationNumber: string | null;
  errors: string[];
  warnings: string[];
}

export interface BatchSummary {
  total: number;
  valid: number;
  invalid: number;
  companies: number;
  llps: number;
  duplicates: number;
}

const MIN_YEAR = 1850;
const LLPIN_STRICT_REGEX = /^[A-Z]{3}-\d{4}$/;
const LLPIN_NO_HYPHEN_REGEX = /^[A-Z]{3}\d{4}$/;
const FCRN_REGEX = /^F\d{5}$/;
const FLLPIN_REGEX = /^F\d{4}$/;

function getCurrentYear(): number {
  return new Date().getFullYear();
}

function normalizeToken(raw: string): string {
  return raw
    .replace(/[\uFEFF\u200B-\u200D]/g, "")
    .replace(/[\u2010-\u2015\u2212]/g, "-")
    .trim()
    .replace(/^[.,:;()[\]]+|[.,:;()[\]]+$/g, "")
    .replace(/\s+/g, "")
    .toUpperCase();
}

export function decodeIdentifier(
  rawToken: string,
  lineNumber = 1,
  isDuplicate = false,
  currentYear = getCurrentYear()
): DecodedResult {
  const normalized = normalizeToken(rawToken);

  const base: DecodedResult = {
    lineNumber,
    raw: rawToken.trim(),
    normalized,
    valid: false,
    formatValid: false,
    semanticValid: false,
    registryVerified: false,
    isDuplicate,
    entity: null,
    listing: null,
    stateCode: null,
    stateName: null,
    stateIsHistorical: false,
    year: null,
    companyTypeCode: null,
    companyType: null,
    industryCode: null,
    industryLabel: null,
    registrationNumber: null,
    errors: [],
    warnings: [],
  };

  if (!normalized) {
    return { ...base, errors: ["Empty entry"] };
  }

  // 1. Valid LLPIN: AAA-1234 (listing status is not encoded / not applicable to LLPs)
  if (LLPIN_STRICT_REGEX.test(normalized)) {
    const warnings = normalized.endsWith("-0000")
      ? ["Unusual all-zero LLPIN serial '0000' — verify against MCA registry"]
      : [];

    return {
      ...base,
      valid: true,
      formatValid: true,
      semanticValid: true,
      entity: "LLP",
      listing: "Not applicable",
      companyTypeCode: "LLP",
      companyType: "Limited Liability Partnership",
      warnings,
    };
  }

  // 2. LLPIN missing hyphen: AAA1234
  if (LLPIN_NO_HYPHEN_REGEX.test(normalized)) {
    return {
      ...base,
      formatValid: false,
      semanticValid: false,
      entity: "LLP",
      listing: "Not applicable",
      errors: [
        `Missing hyphen — LLPINs follow the format AAA-1234 (try ${normalized.slice(0, 3)}-${normalized.slice(3)})`,
      ],
    };
  }

  // 3. Recognize Foreign Company (FCRN) & Foreign LLP (FLLPIN) numbers with targeted hints
  if (FCRN_REGEX.test(normalized)) {
    return {
      ...base,
      formatValid: false,
      semanticValid: false,
      errors: [
        "Looks like a Foreign Company Registration Number (FCRN), not a 21-character CIN or LLPIN",
      ],
    };
  }

  if (FLLPIN_REGEX.test(normalized)) {
    return {
      ...base,
      formatValid: false,
      semanticValid: false,
      errors: [
        "Looks like a Foreign LLP Identification Number (FLLPIN), not a domestic CIN or LLPIN",
      ],
    };
  }

  // 4. Looks like a hyphenated LLPIN attempt (length <= 10 with hyphen)
  if (normalized.includes("-") && normalized.length <= 10) {
    const parts = normalized.split("-");
    const errors: string[] = [];

    if (parts.length !== 2) {
      errors.push("LLPIN must have a single hyphen in the format AAA-1234");
    } else {
      const [prefix, suffix] = parts;
      if (!/^[A-Z]{3}$/.test(prefix)) {
        errors.push(
          `Invalid LLPIN prefix '${prefix || ""}' — must be 3 letters (A–Z)`
        );
      }
      if (!/^\d{4}$/.test(suffix)) {
        errors.push(
          `Invalid LLPIN number '${suffix || ""}' — must be 4 digits (0–9)`
        );
      }
    }

    return {
      ...base,
      formatValid: false,
      semanticValid: false,
      entity: "LLP",
      listing: "Not applicable",
      errors:
        errors.length > 0
          ? errors
          : ["Invalid LLPIN format — expected AAA-1234"],
    };
  }

  // 5. CIN check (must be 21 characters)
  if (normalized.length !== 21) {
    if (normalized.length < 12) {
      return {
        ...base,
        errors: [
          `${normalized.length} characters — expected 21 for a CIN or 8 (AAA-1234) for an LLPIN`,
        ],
      };
    }

    return {
      ...base,
      errors: [
        `${normalized.length} characters — a valid CIN must be exactly 21 characters`,
      ],
    };
  }

  // Validate character-level format and semantic/domain rules separately
  const formatErrors: string[] = [];
  const semanticErrors: string[] = [];
  const warnings: string[] = [];

  const listingChar = normalized[0];
  const industryCode = normalized.slice(1, 6);
  const stateCode = normalized.slice(6, 8);
  const yearStr = normalized.slice(8, 12);
  const typeCode = normalized.slice(12, 15);
  const regNumber = normalized.slice(15, 21);

  // Segment 1: Listing status
  let listing: ListingStatus | null = null;
  if (listingChar === "L") {
    listing = "Listed";
  } else if (listingChar === "U") {
    listing = "Unlisted";
  } else {
    formatErrors.push(
      `Invalid listing code '${listingChar}' (pos 1) — must be L (Listed) or U (Unlisted)`
    );
  }

  // Segment 2: 5-digit NIC industry code
  let validIndustryCode: string | null = null;
  let industryLabel: string | null = null;
  if (/^\d{5}$/.test(industryCode)) {
    validIndustryCode = industryCode;
    const division = industryCode.slice(0, 2);
    industryLabel = NIC_DIVISIONS[division] ?? null;
    if (!industryLabel) {
      warnings.push(
        `NIC-2004 division '${division}' description unavailable in local table`
      );
    }
  } else {
    formatErrors.push(
      `Invalid industry code '${industryCode}' (pos 2–6) — must be 5 digits`
    );
  }

  // Segment 3: 2-letter State / UT ROC code
  let validStateCode: string | null = null;
  let stateName: string | null = null;
  let stateIsHistorical = false;
  if (!/^[A-Z]{2}$/.test(stateCode)) {
    formatErrors.push(
      `Invalid state code '${stateCode}' (pos 7–8) — must be 2 letters`
    );
  } else {
    const stateInfo = STATE_CODES[stateCode];
    if (stateInfo) {
      validStateCode = stateCode;
      stateIsHistorical = Boolean(stateInfo.historical);
      stateName = stateInfo.historical
        ? `${stateInfo.name} (legacy code, still valid)`
        : stateInfo.name;
    } else {
      semanticErrors.push(`Unknown state code '${stateCode}' (pos 7–8)`);
    }
  }

  // Segment 4: 4-digit Year of incorporation
  let year: number | null = null;
  if (!/^\d{4}$/.test(yearStr)) {
    formatErrors.push(
      `Invalid incorporation year '${yearStr}' (pos 9–12) — must be 4 digits`
    );
  } else {
    const parsedYear = Number.parseInt(yearStr, 10);
    if (parsedYear < MIN_YEAR || parsedYear > currentYear) {
      semanticErrors.push(
        `Invalid incorporation year '${yearStr}' (pos 9–12) — must be between ${MIN_YEAR} and ${currentYear}`
      );
    } else {
      year = parsedYear;
    }
  }

  // Segment 5: 3-letter Company ownership / type code
  let validTypeCode: string | null = null;
  let companyType: string | null = null;
  if (!/^[A-Z]{3}$/.test(typeCode)) {
    formatErrors.push(
      `Invalid company type '${typeCode}' (pos 13–15) — must be 3 letters`
    );
  } else if (COMPANY_TYPES[typeCode]) {
    validTypeCode = typeCode;
    companyType = COMPANY_TYPES[typeCode];
  } else {
    semanticErrors.push(`Unknown company type '${typeCode}' (pos 13–15)`);
  }

  // Segment 6: 6-digit ROC registration number
  let validRegNumber: string | null = null;
  if (!/^\d{6}$/.test(regNumber)) {
    formatErrors.push(
      `Invalid registration number '${regNumber}' (pos 16–21) — must be 6 digits`
    );
  } else {
    validRegNumber = regNumber;
    if (regNumber === "000000") {
      warnings.push(
        "Unusual all-zero registration number '000000' — verify against MCA registry"
      );
    }
  }

  // Statutory domain cross-checks: OPC & Private Limited listing rules
  if (validTypeCode === "OPC") {
    if (listing === "Listed") {
      semanticErrors.push(
        "One Person Companies (OPC) cannot be listed — listing code (pos 1) must be U"
      );
    }
    if (year !== null && year < 2014) {
      semanticErrors.push(
        `One Person Companies (OPC) were introduced in 2014 — incorporation year '${year}' is invalid for an OPC`
      );
    }
  }

  if (validTypeCode === "PTC" && listing === "Listed") {
    semanticErrors.push(
      "Listed Private Limited Company (L + PTC) — private companies cannot list equity shares; verify if pos 1 should be U (unless this is a rare debt-listed entity)"
    );
  }

  const formatValid = formatErrors.length === 0;
  const semanticValid = formatValid && semanticErrors.length === 0;
  const errors = [...formatErrors, ...semanticErrors];

  return {
    ...base,
    valid: formatValid && semanticValid,
    formatValid,
    semanticValid,
    entity: "Company",
    listing,
    stateCode: validStateCode,
    stateName,
    stateIsHistorical,
    year,
    companyTypeCode: validTypeCode,
    companyType,
    industryCode: validIndustryCode,
    industryLabel,
    registrationNumber: validRegNumber,
    errors,
    warnings,
  };
}

function looksLikeIdentifierToken(cell: string): boolean {
  const cleaned = normalizeToken(cell);
  return (
    (cleaned.length === 21 && /\d{4,}/.test(cleaned)) ||
    LLPIN_STRICT_REGEX.test(cleaned) ||
    LLPIN_NO_HYPHEN_REGEX.test(cleaned) ||
    FCRN_REGEX.test(cleaned) ||
    FLLPIN_REGEX.test(cleaned)
  );
}

/**
 * Splits pasted text or uploaded .txt/.csv content into individual identifiers,
 * supporting single-column lists, multi-ID lines, and multi-column CSV/Excel exports.
 */
export function decodeBatch(
  rawInput: string,
  currentYear = getCurrentYear()
): { results: DecodedResult[]; summary: BatchSummary } {
  const cleanedInput = rawInput.replace(/^\uFEFF/, "");
  const lines = cleanedInput.split(/\r?\n/);
  const seen = new Set<string>();
  const results: DecodedResult[] = [];
  let detectedIdColumn: number | null = null;
  let sawFirstNonEmptyLine = false;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i].trim();
    if (!rawLine) continue;

    const cells = splitDelimitedLine(rawLine);

    if (!sawFirstNonEmptyLine) {
      sawFirstNonEmptyLine = true;
      const headerIdx = cells.findIndex((c) =>
        HEADER_TOKENS.has(c.toUpperCase())
      );
      if (headerIdx !== -1) {
        if (cells.length > 1) {
          detectedIdColumn = headerIdx;
        }
        continue;
      }
    }

    let tokens: string[];
    if (detectedIdColumn !== null && cells.length > 1) {
      const cell = cells[detectedIdColumn] ?? "";
      if (!cell.trim()) {
        if (cells.some(Boolean)) {
          results.push({
            ...decodeIdentifier("", i + 1, false, currentYear),
            normalized: `(blank — line ${i + 1})`,
            errors: [`Blank CIN/LLPIN cell on line ${i + 1}`],
          });
        }
        continue;
      }
      tokens = [cell];
    } else if (cells.length > 1) {
      const nonEmpty = cells.filter(Boolean);
      const idMatches = nonEmpty.filter(looksLikeIdentifierToken);
      const hasProseCell = nonEmpty.some((c) => /\s/.test(c));
      tokens = idMatches.length > 0 && hasProseCell ? idMatches : nonEmpty;
    } else {
      tokens = cells.filter(Boolean);
    }

    for (const token of tokens) {
      const upper = normalizeToken(token);
      if (!upper) continue;

      const isDuplicate = seen.has(upper);
      seen.add(upper);

      results.push(decodeIdentifier(token, i + 1, isDuplicate, currentYear));
    }
  }

  let valid = 0;
  let invalid = 0;
  let companies = 0;
  let llps = 0;
  let duplicates = 0;

  for (const r of results) {
    if (r.valid) {
      valid++;
      if (r.entity === "Company") companies++;
      if (r.entity === "LLP") llps++;
    } else {
      invalid++;
    }
    if (r.isDuplicate) duplicates++;
  }

  return {
    results,
    summary: {
      total: results.length,
      valid,
      invalid,
      companies,
      llps,
      duplicates,
    },
  };
}
