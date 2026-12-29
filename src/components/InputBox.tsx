"use client";

import { useRef, useState } from "react";

interface InputBoxProps {
  value: string;
  onChange: (next: string) => void;
  onSubmit: (text?: string) => void;
  onLoadSample: () => void;
  onClear: () => void;
  notice: string | null;
  onNotice: (message: string | null) => void;
}

export function InputBox({
  value,
  onChange,
  onSubmit,
  onLoadSample,
  onClear,
  notice,
  onNotice,
}: InputBoxProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const nonEmptyLines = value
    ? value.split(/\r?\n/).filter((line) => line.trim().length > 0).length
    : 0;

  const handleFile = (file: File | undefined) => {
    if (!file) return;

    const lower = file.name.toLowerCase();
    if (!lower.endsWith(".txt") && !lower.endsWith(".csv")) {
      onNotice("Please upload a .txt or .csv file.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      onNotice("File is larger than 5 MB. Please split it into smaller batches.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === "string" ? reader.result : "";
      if (!content.trim()) {
        onNotice("The uploaded file is empty.");
        return;
      }
      if (content.includes("\u0000")) {
        onNotice("The uploaded file doesn't look like plain text or CSV.");
        return;
      }
      onNotice(null);
      onChange(content);
      onSubmit(content);
    };
    reader.onerror = () => {
      onNotice("Could not read the selected file. Please try again.");
    };
    reader.readAsText(file);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFile(e.target.files?.[0]);
    // Reset so selecting the same file again triggers onChange
    e.target.value = "";
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      onSubmit();
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    handleFile(e.dataTransfer.files?.[0]);
  };

  return (
    <div className="mx-auto w-full max-w-5xl">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`rounded-xl border bg-white transition-colors ${
          isDragging
            ? "border-[#8B54A4] ring-2 ring-[#8B54A4]/20"
            : "border-[#D1D5DB] focus-within:border-[#8B54A4] focus-within:ring-1 focus-within:ring-[#8B54A4]"
        }`}
      >
        <label htmlFor="cin-input" className="sr-only">
          Paste CINs or LLPINs, one per line
        </label>
        <textarea
          id="cin-input"
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            if (notice) onNotice(null);
          }}
          onKeyDown={handleKeyDown}
          rows={6}
          spellCheck={false}
          autoComplete="off"
          autoCorrect="off"
          placeholder={"L17110MH1973PLC019786\nAAA-1234"}
          className="block w-full resize-none rounded-t-xl bg-transparent px-4 pt-4 pb-3 font-mono text-sm leading-relaxed text-[#181C2E] placeholder:text-[#9CA3AF] focus:outline-none sm:px-5 sm:pt-5 sm:text-[15px]"
        />

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E7EB] px-4 py-3 sm:px-5">
          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.csv,text/plain,text/csv"
              onChange={handleFileInputChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="cursor-pointer rounded-lg border border-[#D1D5DB] bg-white px-3 py-1.5 text-xs font-medium text-[#374151] transition-colors hover:border-[#8B54A4] hover:text-[#8B54A4] sm:text-sm"
            >
              Upload .txt / .csv
            </button>
            <button
              type="button"
              onClick={onLoadSample}
              className="cursor-pointer rounded-lg border border-[#D1D5DB] bg-white px-3 py-1.5 text-xs font-medium text-[#374151] transition-colors hover:border-[#8B54A4] hover:text-[#8B54A4] sm:text-sm"
            >
              Load sample
            </button>
            {value.trim().length > 0 && (
              <button
                type="button"
                onClick={onClear}
                className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#6B7280] transition-colors hover:text-[#181C2E] sm:text-sm"
              >
                Clear
              </button>
            )}
            {nonEmptyLines > 0 && (
              <span className="pl-1 tabular-nums text-xs text-[#6B7280]">
                {nonEmptyLines.toLocaleString()}{" "}
                {nonEmptyLines === 1 ? "line" : "lines"}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => onSubmit()}
            title="Check CINs and LLPINs (Cmd/Ctrl + Enter)"
            className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#8B54A4] px-4 text-sm font-medium text-white transition-colors hover:bg-[#74428C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8B54A4] active:bg-[#633678]"
          >
            <span>Check</span>
            <svg
              width="14"
              height="14"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M6 3.5L10.5 8L6 12.5"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </div>

      {notice && (
        <p
          role="alert"
          className="mt-2.5 text-sm text-[#B91C1C]"
        >
          {notice}
        </p>
      )}
    </div>
  );
}
