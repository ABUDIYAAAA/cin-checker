import { splitDelimitedLine } from "./csv";
import {
  COMPANY_TYPES,
  HEADER_TOKENS,
  NIC_DIVISIONS,
  STATE_CODES,
} from "./lookups";

export { resultsToCsv, resultsToTsv } from "./csv";

export type EntityKind = "Company" | "LLP";
export type ListingStatus = "Listed" | "Unlisted";

export interface DecodedResult {
  lineNumber: number;
  raw: string;
  normalized: string;
  valid: boolean;
  isDuplicate: boolean;
  entity: EntityKind | null;
  listing: ListingStatus | null;
  stateCode: string | null;
  stateName: string | null;
  year: number | null;
  companyTypeCode: string | null;
  companyType: string | null;
  industryCode: string | null;
  industryLabel: string | null;
  registrationNumber: string | null;
  errors: string[];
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
    isDuplicate,
    entity: null,
    listing: null,
    stateCode: null,
    stateName: null,
    year: null,
    companyTypeCode: null,
    companyType: null,
    industryCode: null,
    industryLabel: null,
    registrationNumber: null,
    errors: [],
  };

  if (!normalized) {
    return { ...base, errors: ["Empty entry"] };
  }

  // 1. Valid LLPIN: AAA-1234 (serial cannot be 0000)
  if (LLPIN_STRICT_REGEX.test(normalized)) {
    if (normalized.endsWith("-0000")) {
      return {
        ...base,
        entity: "LLP",
        errors: ["Invalid LLPIN number '0000' — serial number cannot be 0000"],
      };
    }

    return {
      ...base,
      valid: true,
      entity: "LLP",
      listing: "Unlisted",
      companyTypeCode: "LLP",
      companyType: "Limited Liability Partnership",
    };
  }

  // 2. LLPIN missing hyphen: AAA1234
  if (LLPIN_NO_HYPHEN_REGEX.test(normalized)) {
    return {
      ...base,
      entity: "LLP",
      errors: [
        `Missing hyphen — LLPINs follow the format AAA-1234 (try ${normalized.slice(0, 3)}-${normalized.slice(3)})`,
      ],
    };
  }

  // 3. Recognize Foreign Company (FCRN) & Foreign LLP (FLLPIN) numbers with targeted hints
  if (FCRN_REGEX.test(normalized)) {
    return {
      ...base,
      errors: [
        "Looks like a Foreign Company Registration Number (FCRN), not a 21-character CIN or LLPIN",
      ],
    };
  }

  if (FLLPIN_REGEX.test(normalized)) {
    return {
      ...base,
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
      entity: "LLP",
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

  // Validate all 6 CIN segments independently so every issue is reported
  const errors: string[] = [];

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
    errors.push(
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
  } else {
    errors.push(
      `Invalid industry code '${industryCode}' (pos 2–6) — must be 5 digits`
    );
  }

  // Segment 3: 2-letter State / UT ROC code
  let validStateCode: string | null = null;
  let stateName: string | null = null;
  const stateInfo = STATE_CODES[stateCode];
  if (stateInfo) {
    validStateCode = stateCode;
    stateName = stateInfo.legacy ? `${stateInfo.name} (legacy)` : stateInfo.name;
  } else {
    errors.push(`Unknown state code '${stateCode}' (pos 7–8)`);
  }

  // Segment 4: 4-digit Year of incorporation
  let year: number | null = null;
  if (!/^\d{4}$/.test(yearStr)) {
    errors.push(
      `Invalid incorporation year '${yearStr}' (pos 9–12) — must be 4 digits`
    );
  } else {
    const parsedYear = Number.parseInt(yearStr, 10);
    if (parsedYear < MIN_YEAR || parsedYear > currentYear) {
      errors.push(
        `Invalid incorporation year '${yearStr}' (pos 9–12) — must be between ${MIN_YEAR} and ${currentYear}`
      );
    } else {
      year = parsedYear;
    }
  }

  // Segment 5: 3-letter Company ownership / type code
  let validTypeCode: string | null = null;
  let companyType: string | null = null;
  if (COMPANY_TYPES[typeCode]) {
    validTypeCode = typeCode;
    companyType = COMPANY_TYPES[typeCode];
  } else {
    errors.push(`Unknown company type '${typeCode}' (pos 13–15)`);
  }

  // Segment 6: 6-digit ROC registration number
  let validRegNumber: string | null = null;
  if (!/^\d{6}$/.test(regNumber)) {
    errors.push(
      `Invalid registration number '${regNumber}' (pos 16–21) — must be 6 digits`
    );
  } else if (regNumber === "000000") {
    errors.push(
      "Invalid registration number '000000' (pos 16–21) — cannot be all zeros"
    );
  } else {
    validRegNumber = regNumber;
  }

  // Domain cross-checks: OPC rules under the Companies Act, 2013 (effective 2014)
  if (validTypeCode === "OPC") {
    if (listing === "Listed") {
      errors.push(
        "One Person Companies (OPC) cannot be listed — listing code (pos 1) must be U"
      );
    }
    if (year !== null && year < 2014) {
      errors.push(
        `One Person Companies (OPC) were introduced in 2014 — incorporation year '${year}' is invalid for an OPC`
      );
    }
  }

  return {
    ...base,
    valid: errors.length === 0,
    entity: "Company",
    listing,
    stateCode: validStateCode,
    stateName,
    year,
    companyTypeCode: validTypeCode,
    companyType,
    industryCode: validIndustryCode,
    industryLabel,
    registrationNumber: validRegNumber,
    errors,
  };
}

function looksLikeIdentifierToken(cell: string): boolean {
  const cleaned = normalizeToken(cell);
  return (
    cleaned.length === 21 ||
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
      tokens = cell ? [cell] : [];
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
