import { describe, expect, it } from "vitest";
import {
  decodeBatch,
  decodeIdentifier,
  resultsToCsv,
  resultsToTsv,
} from "../decoder";
import { SAMPLE_DATASET } from "../sampleData";

describe("decodeIdentifier — valid CINs", () => {
  it("decodes a listed public limited company (Reliance)", () => {
    const res = decodeIdentifier("L17110MH1973PLC019786", 1, false, 2026);
    expect(res.valid).toBe(true);
    expect(res.entity).toBe("Company");
    expect(res.listing).toBe("Listed");
    expect(res.industryCode).toBe("17110");
    expect(res.industryLabel).toBe("Textiles");
    expect(res.stateCode).toBe("MH");
    expect(res.stateName).toBe("Maharashtra");
    expect(res.year).toBe(1973);
    expect(res.companyTypeCode).toBe("PLC");
    expect(res.companyType).toBe("Public Limited Company");
    expect(res.registrationNumber).toBe("019786");
    expect(res.errors).toEqual([]);
  });

  it("normalizes lowercase, internal PDF spaces, and trailing punctuation", () => {
    const res = decodeIdentifier("  u72900dl2015ptc282123  ", 1, false, 2026);
    expect(res.valid).toBe(true);
    expect(res.normalized).toBe("U72900DL2015PTC282123");
    expect(res.listing).toBe("Unlisted");
    expect(res.stateName).toBe("Delhi");
    expect(res.companyType).toBe("Private Limited Company");

    const pdfSpaced = decodeIdentifier(
      "U 17110 MH 1973 PTC 019786",
      1,
      false,
      2026
    );
    expect(pdfSpaced.valid).toBe(true);
    expect(pdfSpaced.normalized).toBe("U17110MH1973PTC019786");

    const trailingDot = decodeIdentifier(
      "L17110MH1973PLC019786.",
      1,
      false,
      2026
    );
    expect(trailingDot.valid).toBe(true);
    expect(trailingDot.normalized).toBe("L17110MH1973PLC019786");
  });

  it("supports all 12 official MCA company ownership codes", () => {
    const codes = [
      "PLC",
      "PTC",
      "OPC",
      "GOI",
      "SGC",
      "NPL",
      "FTC",
      "FLC",
      "ULL",
      "ULT",
      "GAP",
      "GAT",
    ];
    for (const code of codes) {
      const res = decodeIdentifier(`U74999KA2020${code}123456`, 1, false, 2026);
      expect(res.valid, `Expected ${code} to be valid`).toBe(true);
      expect(res.companyTypeCode).toBe(code);
      expect(res.companyType).toBeTruthy();
    }
  });

  it("supports historical state codes neutrally without triggering warnings", () => {
    const orRes = decodeIdentifier("U17110OR2005PTC001234", 1, false, 2026);
    expect(orRes.valid).toBe(true);
    expect(orRes.stateIsHistorical).toBe(true);
    expect(orRes.stateName).toBe("Odisha (legacy code, still valid)");
    expect(orRes.warnings).toEqual([]);

    const tgRes = decodeIdentifier("U72200TG2016PTC109876", 1, false, 2026);
    expect(tgRes.valid).toBe(true);
    expect(tgRes.stateIsHistorical).toBe(true);
    expect(tgRes.stateName).toBe("Telangana (legacy code, still valid)");
    expect(tgRes.warnings).toEqual([]);

    const poRes = decodeIdentifier("U17110PO2005PTC001234", 1, false, 2026);
    expect(poRes.valid).toBe(true);
    expect(poRes.stateIsHistorical).toBe(true);
    expect(poRes.stateName).toBe("Puducherry (legacy code, still valid)");

    const ucRes = decodeIdentifier("U45201UC2008PLC004321", 1, false, 2026);
    expect(ucRes.valid).toBe(true);
    expect(ucRes.stateIsHistorical).toBe(true);
    expect(ucRes.stateName).toBe("Uttarakhand (legacy code, still valid)");

    const utRes = decodeIdentifier("U45201UT2019PLC004321", 1, false, 2026);
    expect(utRes.valid).toBe(true);
    expect(utRes.stateIsHistorical).toBe(false);
    expect(utRes.stateName).toBe("Uttarakhand");
  });
});

describe("decodeIdentifier — valid & invalid LLPINs", () => {
  it("decodes a valid LLPIN with listing as Not applicable", () => {
    const res = decodeIdentifier("aaa-1234", 1, false, 2026);
    expect(res.valid).toBe(true);
    expect(res.formatValid).toBe(true);
    expect(res.semanticValid).toBe(true);
    expect(res.registryVerified).toBe(false);
    expect(res.normalized).toBe("AAA-1234");
    expect(res.entity).toBe("LLP");
    expect(res.listing).toBe("Not applicable");
    expect(res.stateName).toBeNull();
    expect(res.year).toBeNull();
    expect(res.companyType).toBe("Limited Liability Partnership");
  });

  it("normalizes Word/PDF en-dash and em-dash in LLPINs", () => {
    const enDash = decodeIdentifier("AAA\u20131234", 1, false, 2026);
    expect(enDash.valid).toBe(true);
    expect(enDash.normalized).toBe("AAA-1234");

    const emDash = decodeIdentifier("AAB\u20145678", 1, false, 2026);
    expect(emDash.valid).toBe(true);
    expect(emDash.normalized).toBe("AAB-5678");
  });

  it("strips UTF-8 BOM and zero-width characters from Excel/Tally exports", () => {
    const { results, summary } = decodeBatch(
      "\uFEFFL17110MH1973PLC019786\n\u200BAAA-1234",
      2026
    );
    expect(summary.total).toBe(2);
    expect(summary.valid).toBe(2);
    expect(results[0].normalized).toBe("L17110MH1973PLC019786");
    expect(results[1].normalized).toBe("AAA-1234");
  });

  it("flags an LLPIN missing its hyphen with consistent validation fields", () => {
    const res = decodeIdentifier("AAB5678", 1, false, 2026);
    expect(res.valid).toBe(false);
    expect(res.formatValid).toBe(false);
    expect(res.semanticValid).toBe(false);
    expect(res.entity).toBe("LLP");
    expect(res.listing).toBe("Not applicable");
    expect(res.errors[0]).toContain("Missing hyphen");
    expect(res.errors[0]).toContain("AAB-5678");
  });

  it("pinpoints bad prefix or suffix in a hyphenated LLPIN with consistent fields", () => {
    const badPrefix = decodeIdentifier("A1B-1234", 1, false, 2026);
    expect(badPrefix.valid).toBe(false);
    expect(badPrefix.formatValid).toBe(false);
    expect(badPrefix.semanticValid).toBe(false);
    expect(badPrefix.entity).toBe("LLP");
    expect(badPrefix.listing).toBe("Not applicable");
    expect(badPrefix.errors[0]).toContain("prefix");

    const badSuffix = decodeIdentifier("AAA-12AB", 1, false, 2026);
    expect(badSuffix.valid).toBe(false);
    expect(badSuffix.formatValid).toBe(false);
    expect(badSuffix.semanticValid).toBe(false);
    expect(badSuffix.entity).toBe("LLP");
    expect(badSuffix.listing).toBe("Not applicable");
    expect(badSuffix.errors[0]).toContain("number");
  });
});

describe("decodeIdentifier — invalid CINs", () => {
  it("reports exact length mismatch", () => {
    const short = decodeIdentifier("L17110MH1973PLC01978", 1, false, 2026);
    expect(short.valid).toBe(false);
    expect(short.errors[0]).toContain("20 characters");

    const tiny = decodeIdentifier("ABC12", 1, false, 2026);
    expect(tiny.valid).toBe(false);
    expect(tiny.errors[0]).toContain("5 characters");
  });

  it("reports all broken segments in a 21-character CIN at once", () => {
    const res = decodeIdentifier("X17A10ZZ2099XYZ01978A", 1, false, 2026);
    expect(res.valid).toBe(false);
    expect(res.formatValid).toBe(false);
    expect(res.semanticValid).toBe(false);
    expect(res.errors).toHaveLength(6);
    const joined = res.errors.join("\n");
    expect(joined).toContain("Invalid listing code 'X'");
    expect(joined).toContain("Invalid industry code '17A10'");
    expect(joined).toContain("Unknown state code 'ZZ'");
    expect(joined).toContain("Invalid incorporation year '2099'");
    expect(joined).toContain("Unknown company type 'XYZ'");
    expect(joined).toContain("Invalid registration number '01978A'");
  });

  it("rejects years prior to 1850", () => {
    const res = decodeIdentifier("U17110MH1799PTC019786", 1, false, 2026);
    expect(res.valid).toBe(false);
    expect(res.errors[0]).toContain("1850");
  });

  it("enforces statutory OPC rules and warns on unusual all-zero serials without rejecting them", () => {
    const listedOpc = decodeIdentifier("L74999KA2021OPC145678", 1, false, 2026);
    expect(listedOpc.valid).toBe(false);
    expect(listedOpc.formatValid).toBe(true);
    expect(listedOpc.semanticValid).toBe(false);
    expect(listedOpc.errors[0]).toContain("cannot be listed");

    const pre2014Opc = decodeIdentifier("U74999KA2010OPC145678", 1, false, 2026);
    expect(pre2014Opc.valid).toBe(false);
    expect(pre2014Opc.formatValid).toBe(true);
    expect(pre2014Opc.semanticValid).toBe(false);
    expect(pre2014Opc.errors[0]).toContain("2014");

    const listedPtc = decodeIdentifier("L72900MH2020PTC123456", 1, false, 2026);
    expect(listedPtc.valid).toBe(false);
    expect(listedPtc.formatValid).toBe(true);
    expect(listedPtc.semanticValid).toBe(false);
    expect(listedPtc.errors[0]).toContain("Listed Private Limited");

    const zeroCin = decodeIdentifier("U72900MH2020PTC000000", 1, false, 2026);
    expect(zeroCin.valid).toBe(true);
    expect(zeroCin.formatValid).toBe(true);
    expect(zeroCin.semanticValid).toBe(true);
    expect(zeroCin.warnings[0]).toContain("000000");

    const zeroLlpin = decodeIdentifier("AAA-0000", 1, false, 2026);
    expect(zeroLlpin.valid).toBe(true);
    expect(zeroLlpin.formatValid).toBe(true);
    expect(zeroLlpin.semanticValid).toBe(true);
    expect(zeroLlpin.listing).toBe("Not applicable");
    expect(zeroLlpin.warnings[0]).toContain("0000");
  });

  it("recognizes FCRN and FLLPIN with targeted hints and consistent fields", () => {
    const fcrn = decodeIdentifier("F01234", 1, false, 2026);
    expect(fcrn.valid).toBe(false);
    expect(fcrn.formatValid).toBe(false);
    expect(fcrn.semanticValid).toBe(false);
    expect(fcrn.entity).toBeNull();
    expect(fcrn.errors[0]).toContain("FCRN");

    const fllpin = decodeIdentifier("F0123", 1, false, 2026);
    expect(fllpin.valid).toBe(false);
    expect(fllpin.formatValid).toBe(false);
    expect(fllpin.semanticValid).toBe(false);
    expect(fllpin.entity).toBeNull();
    expect(fllpin.errors[0]).toContain("FLLPIN");
  });
});

describe("decodeBatch — bulk parsing, duplicates, headers, performance", () => {
  it("decodes the sample dataset with expected counts", () => {
    const { results, summary } = decodeBatch(SAMPLE_DATASET, 2026);
    expect(summary.total).toBe(10);
    expect(summary.valid).toBe(7);
    expect(summary.invalid).toBe(3);
    expect(summary.companies).toBe(6);
    expect(summary.llps).toBe(1);
    expect(results).toHaveLength(10);
  });

  it("handles blank lines, CSV headers, Excel tabs/commas, and duplicates", () => {
    const raw = [
      "CIN",
      "",
      "L17110MH1973PLC019786, AAA-1234",
      "  l17110mh1973plc019786\tU72900DL2015PTC282123 ",
    ].join("\n");

    const { results, summary } = decodeBatch(raw, 2026);
    expect(summary.total).toBe(4);
    expect(summary.valid).toBe(4);
    expect(summary.duplicates).toBe(1);
    expect(results[0].isDuplicate).toBe(false);
    expect(results[2].isDuplicate).toBe(true);
  });

  it("extracts the CIN/LLPIN column cleanly from multi-column CSV exports and flags blank cells", () => {
    const multiColCsv = [
      "Company Name,CIN,Status",
      '"Reliance Industries, Ltd.",L17110MH1973PLC019786,Active',
      '"Missing CIN Pvt Ltd",,Active',
      '"Sample Advisory LLP",AAA-1234,Active',
    ].join("\n");

    const { results, summary } = decodeBatch(multiColCsv, 2026);
    expect(summary.total).toBe(3);
    expect(summary.valid).toBe(2);
    expect(summary.invalid).toBe(1);
    expect(results[0].normalized).toBe("L17110MH1973PLC019786");
    expect(results[1].valid).toBe(false);
    expect(results[1].errors[0]).toContain("Blank CIN/LLPIN cell on line 3");
    expect(results[2].normalized).toBe("AAA-1234");
  });

  it("extracts identifiers from headerless multi-column rows containing company names", () => {
    const raw = [
      "Reliance Industries Ltd, L17110MH1973PLC019786",
      "HDFC Bank Ltd\tL65920MH1994PLC080618",
    ].join("\n");

    const { summary } = decodeBatch(raw, 2026);
    expect(summary.total).toBe(2);
    expect(summary.valid).toBe(2);
  });

  it("processes 5,000 lines quickly", () => {
    const bigInput = Array.from({ length: 5000 }, (_, idx) => {
      const n = idx + 1;
      return idx % 5 === 0
        ? `AAA-${String(n).padStart(4, "0").slice(-4)}`
        : `U72900MH2020PTC${String(n).padStart(6, "0")}`;
    }).join("\n");

    const start = performance.now();
    const { summary } = decodeBatch(bigInput, 2026);
    const elapsedMs = performance.now() - start;

    expect(summary.total).toBe(5000);
    expect(summary.valid).toBe(5000);
    expect(elapsedMs).toBeLessThan(250);
  });
});

describe("resultsToCsv & resultsToTsv", () => {
  it("exports valid and invalid rows cleanly with CSV escaping", () => {
    const { results } = decodeBatch(
      "L17110MH1973PLC019786\nU17110ZZ2099PTC019786",
      2026
    );
    const csv = resultsToCsv(results);
    const lines = csv.split("\r\n");
    expect(lines).toHaveLength(3);
    expect(lines[0]).toContain("Identifier,Status,Entity");
    expect(lines[1]).toContain("L17110MH1973PLC019786,Valid,Company,Listed,Maharashtra,1973");
    expect(lines[2]).toContain("U17110ZZ2099PTC019786,Invalid");
    expect(lines[2]).toContain("Unknown state code 'ZZ'");

    const tsv = resultsToTsv(results);
    expect(tsv.split("\n")).toHaveLength(3);
  });

  it("neutralizes spreadsheet formula injection in CSV export", () => {
    const { results } = decodeBatch("=CMD|' /C calc'!A0\n+1+1", 2026);
    const csv = resultsToCsv(results);
    const lines = csv.split("\r\n");
    expect(lines[1].startsWith("'=CMD")).toBe(true);
    expect(lines[2].startsWith("'+1+1")).toBe(true);
  });
});
