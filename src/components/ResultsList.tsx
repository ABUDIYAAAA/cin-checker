"use client";

import { Fragment, useMemo, useState } from "react";
import { BatchSummary, DecodedResult } from "@/lib/decoder";
import { resultsToCsv, resultsToTsv } from "@/lib/csv";

type FilterMode = "all" | "valid" | "invalid";

interface ResultsListProps {
  results: DecodedResult[];
  summary: BatchSummary;
  isStale?: boolean;
}

const PAGE_SIZE = 50;

function CinBreakdown({ row }: { row: DecodedResult }) {
  if (!row.valid || row.entity !== "Company" || row.normalized.length !== 21) {
    return null;
  }

  const segments = [
    { code: row.normalized[0], label: row.listing ?? "Listing" },
    {
      code: row.normalized.slice(1, 6),
      label: row.industryLabel ? `NIC · ${row.industryLabel}` : "NIC Code",
    },
    { code: row.normalized.slice(6, 8), label: row.stateName ?? "State" },
    { code: row.normalized.slice(8, 12), label: "Incorporated" },
    { code: row.normalized.slice(12, 15), label: row.companyType ?? "Type" },
    { code: row.normalized.slice(15, 21), label: "ROC Reg. No." },
  ];

  return (
    <div
      aria-label={`Segment breakdown for ${row.normalized}`}
      className="flex flex-wrap items-baseline gap-x-5 gap-y-2 py-2.5 text-xs"
    >
      {segments.map((seg, i) => (
        <div key={i} className="flex items-baseline gap-1.5">
          <span className="font-mono font-medium text-[#8B54A4]">
            {seg.code}
          </span>
          <span className="text-[#4B5563]">{seg.label}</span>
        </div>
      ))}
    </div>
  );
}

export function ResultsList({
  results,
  summary,
  isStale = false,
}: ResultsListProps) {
  const [filter, setFilter] = useState<FilterMode>("all");
  const [page, setPage] = useState(1);
  const [showAll, setShowAll] = useState(false);
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">(
    "idle"
  );
  const [expandedRowKey, setExpandedRowKey] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (filter === "valid") return results.filter((r) => r.valid);
    if (filter === "invalid") return results.filter((r) => !r.valid);
    return results;
  }, [results, filter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const visibleRows = useMemo(() => {
    if (showAll || filtered.length <= PAGE_SIZE) return filtered;
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage, showAll]);

  const handleFilterChange = (next: FilterMode) => {
    setFilter(next);
    setPage(1);
    setShowAll(false);
    setExpandedRowKey(null);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(resultsToTsv(filtered));
      setCopyStatus("copied");
      window.setTimeout(() => setCopyStatus("idle"), 1800);
    } catch {
      setCopyStatus("failed");
      window.setTimeout(() => setCopyStatus("idle"), 2500);
    }
  };

  const handleExportCsv = () => {
    const csv = resultsToCsv(filtered);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `cin-check-${filter}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section
      aria-label="Decoded results"
      className="mx-auto mt-10 w-full max-w-5xl"
    >
      {isStale && (
        <p className="mb-3 text-xs text-[#6B7280]">
          Input changed since last check — click the submit button to update
          results.
        </p>
      )}

      {/* Summary, filters, and export actions */}
      <div className="flex flex-col gap-3 border-b border-[#E5E7EB] pb-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2">
          <p
            aria-live="polite"
            className="text-sm text-[#4B5563] tabular-nums"
          >
            <span className="font-medium text-[#181C2E]">
              {summary.total.toLocaleString()}
            </span>{" "}
            checked &middot;{" "}
            <span className="font-medium text-[#181C2E]">
              {summary.valid.toLocaleString()}
            </span>{" "}
            valid &middot;{" "}
            <span
              className={
                summary.invalid > 0
                  ? "font-medium text-[#B91C1C]"
                  : "font-medium text-[#181C2E]"
              }
            >
              {summary.invalid.toLocaleString()}
            </span>{" "}
            invalid
            {summary.duplicates > 0 && (
              <span className="text-[#6B7280]">
                {" "}
                &middot; {summary.duplicates.toLocaleString()}{" "}
                {summary.duplicates === 1 ? "duplicate" : "duplicates"}
              </span>
            )}
          </p>

          <div
            role="tablist"
            aria-label="Filter results"
            className="flex items-center gap-4 text-sm"
          >
            {(
              [
                { id: "all", label: "All" },
                { id: "valid", label: "Valid" },
                { id: "invalid", label: "Invalid" },
              ] as const
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleFilterChange(tab.id)}
                  className={`cursor-pointer pb-1 transition-colors ${
                    active
                      ? "border-b-2 border-[#8B54A4] font-medium text-[#181C2E]"
                      : "text-[#6B7280] hover:text-[#181C2E]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-4 text-sm">
          <button
            type="button"
            onClick={handleCopy}
            disabled={filtered.length === 0}
            className={`cursor-pointer font-medium underline-offset-4 transition-colors hover:underline disabled:cursor-not-allowed disabled:opacity-40 ${
              copyStatus === "failed"
                ? "text-[#B91C1C]"
                : "text-[#4B5563] hover:text-[#8B54A4]"
            }`}
          >
            {copyStatus === "copied"
              ? "Copied"
              : copyStatus === "failed"
                ? "Copy failed"
                : "Copy"}
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="cursor-pointer font-medium text-[#8B54A4] underline-offset-4 transition-colors hover:text-[#74428C] hover:underline disabled:cursor-not-allowed disabled:opacity-40"
          >
            {filter === "all"
              ? "Export CSV"
              : `Export ${filtered.length.toLocaleString()} filtered CSV`}
          </button>
        </div>
      </div>

      <p className="mt-2.5 text-xs text-[#6B7280]">
        Structural &amp; format validation only — does not confirm live MCA
        registration or active company status.
      </p>

      {filtered.length === 0 ? (
        <p className="py-10 text-center text-sm text-[#6B7280]">
          No {filter === "all" ? "" : `${filter} `}entries to show.
        </p>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E7EB] text-xs font-medium tracking-wide text-[#6B7280] uppercase">
                  <th className="py-3 pr-4 font-medium">Identifier</th>
                  <th className="px-2.5 py-3 font-medium">Entity</th>
                  <th className="px-2.5 py-3 font-medium">Listing</th>
                  <th className="px-2.5 py-3 font-medium">State</th>
                  <th className="px-2.5 py-3 font-medium">Year</th>
                  <th className="px-2.5 py-3 font-medium">Type</th>
                  <th className="px-2.5 py-3 font-medium">Industry (NIC)</th>
                  <th className="py-3 pl-2.5 font-medium">Reg. No.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F4F6]">
                {visibleRows.map((row, idx) => {
                  const rowKey = `${row.lineNumber}-${row.normalized}-${idx}`;
                  const isCin = row.valid && row.entity === "Company";
                  const isExpanded = expandedRowKey === rowKey;

                  if (!row.valid) {
                    return (
                      <tr key={rowKey} className="bg-[#FEF2F2]/70">
                        <td className="py-3.5 pr-4 pl-2 align-top font-mono text-[13px] text-[#991B1B] whitespace-nowrap">
                          {row.normalized}
                          {row.isDuplicate && (
                            <span className="ml-2 font-sans text-xs text-[#B91C1C]">
                              duplicate
                            </span>
                          )}
                        </td>
                        <td
                          colSpan={7}
                          className="px-2.5 py-3.5 align-top text-sm text-[#B91C1C]"
                        >
                          {row.errors.length === 1 ? (
                            <>
                              <span className="font-medium">Invalid:</span>{" "}
                              {row.errors[0]}
                            </>
                          ) : (
                            <div className="space-y-1">
                              <p className="font-medium">
                                Invalid ({row.errors.length} issues):
                              </p>
                              <ul className="list-disc space-y-0.5 pl-4">
                                {row.errors.map((err, errIdx) => (
                                  <li key={errIdx}>{err}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  }

                  return (
                    <Fragment key={rowKey}>
                      <tr className="transition-colors hover:bg-[#FAFAFB]">
                        <td className="py-3.5 pr-4 align-top font-mono text-[13px] text-[#181C2E] whitespace-nowrap">
                          {isCin ? (
                            <button
                              type="button"
                              aria-expanded={isExpanded}
                              onClick={() =>
                                setExpandedRowKey(isExpanded ? null : rowKey)
                              }
                              title="Click to inspect 6 CIN segments"
                              className="cursor-pointer text-left underline-offset-4 hover:text-[#8B54A4] hover:underline"
                            >
                              {row.normalized}
                            </button>
                          ) : (
                            row.normalized
                          )}
                          {row.isDuplicate && (
                            <span className="ml-2 font-sans text-xs text-[#6B7280]">
                              duplicate
                            </span>
                          )}
                        </td>
                        <td className="px-2.5 py-3.5 align-top text-[#181C2E] whitespace-nowrap">
                          {row.entity}
                        </td>
                        <td className="px-2.5 py-3.5 align-top text-[#4B5563] whitespace-nowrap">
                          {row.listing === "Not applicable" ? (
                            <span className="text-[#6B7280]">
                              Not applicable
                            </span>
                          ) : (
                            row.listing
                          )}
                        </td>
                        <td className="px-2.5 py-3.5 align-top text-[#4B5563]">
                          {row.stateName ?? (
                            <span className="text-[#6B7280]">Not encoded</span>
                          )}
                        </td>
                        <td className="px-2.5 py-3.5 align-top tabular-nums text-[#4B5563] whitespace-nowrap">
                          {row.year ?? (
                            <span className="font-sans text-[#6B7280]">
                              Not encoded
                            </span>
                          )}
                        </td>
                        <td className="px-2.5 py-3.5 align-top text-[#181C2E]">
                          {row.companyType}
                        </td>
                        <td className="px-2.5 py-3.5 align-top text-[#4B5563]">
                          {row.industryCode ? (
                            <>
                              <span className="font-mono text-[13px] text-[#181C2E]">
                                {row.industryCode}
                              </span>
                              <span className="text-[#6B7280]">
                                {" "}
                                &middot;{" "}
                                {row.industryLabel ??
                                  "Description unavailable"}
                              </span>
                            </>
                          ) : (
                            <span className="text-[#6B7280]">
                              Not applicable
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 pl-2.5 align-top font-mono text-[13px] text-[#4B5563] whitespace-nowrap">
                          {row.registrationNumber ?? (
                            <span className="font-sans text-[#6B7280]">
                              Not encoded
                            </span>
                          )}
                        </td>
                      </tr>
                      {row.warnings.length > 0 && (
                        <tr className="bg-[#FFFBEB]/70">
                          <td
                            colSpan={8}
                            className="px-3 py-2 text-xs text-[#92400E]"
                          >
                            <span className="font-medium">Note:</span>{" "}
                            {row.warnings.join(" · ")}
                          </td>
                        </tr>
                      )}
                      {isExpanded && (
                        <tr className="bg-[#FAFAFB]">
                          <td colSpan={8} className="px-3 py-1">
                            <CinBreakdown row={row} />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile stacked list */}
          <div className="divide-y divide-[#E5E7EB] md:hidden">
            {visibleRows.map((row, idx) => {
              const rowKey = `${row.lineNumber}-${row.normalized}-${idx}`;
              const isCin = row.valid && row.entity === "Company";
              const isExpanded = expandedRowKey === rowKey;

              if (!row.valid) {
                return (
                  <div
                    key={rowKey}
                    className="-mx-4 bg-[#FEF2F2]/70 px-4 py-4"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="break-all font-mono text-sm font-medium text-[#991B1B]">
                        {row.normalized}
                      </p>
                      {row.isDuplicate && (
                        <span className="shrink-0 text-xs text-[#B91C1C]">
                          duplicate
                        </span>
                      )}
                    </div>
                    {row.errors.length === 1 ? (
                      <p className="mt-1.5 text-xs leading-relaxed text-[#B91C1C]">
                        <span className="font-medium">Invalid:</span>{" "}
                        {row.errors[0]}
                      </p>
                    ) : (
                      <div className="mt-1.5 space-y-1 text-xs leading-relaxed text-[#B91C1C]">
                        <p className="font-medium">
                          Invalid ({row.errors.length} issues):
                        </p>
                        <ul className="list-disc space-y-0.5 pl-4">
                          {row.errors.map((err, errIdx) => (
                            <li key={errIdx}>{err}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <div key={rowKey} className="py-4">
                  <div className="flex items-baseline justify-between gap-2">
                    {isCin ? (
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() =>
                          setExpandedRowKey(isExpanded ? null : rowKey)
                        }
                        className="cursor-pointer break-all text-left font-mono text-sm font-medium text-[#181C2E] underline-offset-4 hover:text-[#8B54A4] hover:underline"
                      >
                        {row.normalized}
                      </button>
                    ) : (
                      <p className="break-all font-mono text-sm font-medium text-[#181C2E]">
                        {row.normalized}
                      </p>
                    )}
                    {row.isDuplicate && (
                      <span className="shrink-0 text-xs text-[#6B7280]">
                        duplicate
                      </span>
                    )}
                  </div>

                  {isExpanded && (
                    <div className="mt-2 rounded-lg bg-[#FAFAFB] px-3">
                      <CinBreakdown row={row} />
                    </div>
                  )}

                  {row.warnings.length > 0 && (
                    <p className="mt-2 rounded bg-[#FFFBEB] px-2.5 py-1.5 text-xs leading-relaxed text-[#92400E]">
                      <span className="font-medium">Note:</span>{" "}
                      {row.warnings.join(" · ")}
                    </p>
                  )}

                  <dl className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                    <div>
                      <dt className="text-[#6B7280]">Entity</dt>
                      <dd className="mt-0.5 text-[#181C2E]">{row.entity}</dd>
                    </div>
                    <div>
                      <dt className="text-[#6B7280]">Listing</dt>
                      <dd className="mt-0.5 text-[#181C2E]">{row.listing}</dd>
                    </div>
                    <div>
                      <dt className="text-[#6B7280]">State</dt>
                      <dd className="mt-0.5 text-[#181C2E]">
                        {row.stateName ?? "Not encoded"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#6B7280]">Year</dt>
                      <dd className="mt-0.5 tabular-nums text-[#181C2E]">
                        {row.year ?? "Not encoded"}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-[#6B7280]">Type</dt>
                      <dd className="mt-0.5 text-[#181C2E]">
                        {row.companyType}
                      </dd>
                    </div>
                    {row.industryCode && (
                      <div className="col-span-2">
                        <dt className="text-[#6B7280]">Industry (NIC)</dt>
                        <dd className="mt-0.5 text-[#181C2E]">
                          <span className="font-mono">{row.industryCode}</span>
                          {row.industryLabel && (
                            <span className="text-[#4B5563]">
                              {" "}
                              &middot; {row.industryLabel}
                            </span>
                          )}
                        </dd>
                      </div>
                    )}
                    {row.registrationNumber && (
                      <div>
                        <dt className="text-[#6B7280]">Reg. No.</dt>
                        <dd className="mt-0.5 font-mono text-[#181C2E]">
                          {row.registrationNumber}
                        </dd>
                      </div>
                    )}
                  </dl>
                </div>
              );
            })}
          </div>

          {/* Pagination for long lists */}
          {filtered.length > PAGE_SIZE && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E7EB] pt-4 text-sm text-[#4B5563]">
              <p className="tabular-nums text-[#6B7280]">
                {showAll
                  ? `Showing all ${filtered.length.toLocaleString()} entries`
                  : `Showing ${((safePage - 1) * PAGE_SIZE + 1).toLocaleString()}–${Math.min(
                      safePage * PAGE_SIZE,
                      filtered.length
                    ).toLocaleString()} of ${filtered.length.toLocaleString()}`}
              </p>

              <div className="flex items-center gap-4">
                {!showAll && (
                  <>
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="cursor-pointer font-medium text-[#181C2E] transition-colors hover:text-[#8B54A4] disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      Previous
                    </button>
                    <span className="tabular-nums text-xs text-[#6B7280]">
                      Page {safePage} of {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() =>
                        setPage((p) => Math.min(totalPages, p + 1))
                      }
                      className="cursor-pointer font-medium text-[#181C2E] transition-colors hover:text-[#8B54A4] disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      Next
                    </button>
                  </>
                )}

                {filtered.length <= 1000 && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowAll((prev) => !prev);
                      setPage(1);
                    }}
                    className="cursor-pointer font-medium text-[#8B54A4] underline-offset-4 hover:text-[#74428C] hover:underline"
                  >
                    {showAll ? "Paginate" : "Show all"}
                  </button>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
