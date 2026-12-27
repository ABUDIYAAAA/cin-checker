"use client";

import { useState } from "react";
import { BatchSummary, decodeBatch, DecodedResult } from "@/lib/decoder";
import { SAMPLE_DATASET } from "@/lib/sampleData";
import { InputBox } from "@/components/InputBox";
import { ResultsList } from "@/components/ResultsList";
import { FaqSection } from "@/components/FaqSection";

export default function Home() {
  const [input, setInput] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [lastDecodedInput, setLastDecodedInput] = useState<string | null>(null);
  const [output, setOutput] = useState<{
    id: number;
    results: DecodedResult[];
    summary: BatchSummary;
  } | null>(null);

  const handleDecode = (overrideText?: string) => {
    const textToProcess = overrideText !== undefined ? overrideText : input;
    if (!textToProcess.trim()) {
      setNotice("Paste at least one CIN or LLPIN to decode.");
      setOutput(null);
      setLastDecodedInput(null);
      return;
    }

    const decoded = decodeBatch(textToProcess);
    if (decoded.results.length === 0) {
      setNotice("No CINs or LLPINs found in the input.");
      setOutput(null);
      setLastDecodedInput(null);
      return;
    }

    setNotice(null);
    setLastDecodedInput(textToProcess);
    setOutput((prev) => ({ id: (prev?.id ?? 0) + 1, ...decoded }));
  };

  const handleLoadSample = () => {
    setInput(SAMPLE_DATASET);
    setNotice(null);
    handleDecode(SAMPLE_DATASET);
  };

  const handleClear = () => {
    setInput("");
    setNotice(null);
    setOutput(null);
    setLastDecodedInput(null);
  };

  const isStale =
    output !== null &&
    lastDecodedInput !== null &&
    input !== lastDecodedInput;

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <nav
        aria-label="Site"
        className="border-b border-[#F3F4F6] px-4 py-3.5 sm:px-6"
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <span className="text-sm font-semibold tracking-tight text-[#181C2E]">
            File<span className="text-[#8B54A4]">Sure</span>
          </span>
          <span className="text-xs text-[#6B7280]">
            MCA Format Reference Tool
          </span>
        </div>
      </nav>

      <main className="flex-1 px-4 pt-12 sm:px-6 sm:pt-16">
        <header className="mx-auto max-w-3xl text-center">
          <h1 className="text-3xl font-bold tracking-tight text-[#181C2E] sm:text-4xl">
            CIN &amp; LLPIN{" "}
            <span className="text-[#8B54A4]">Checker</span>
          </h1>
          <p className="mt-3 text-sm text-[#4B5563] sm:text-base">
            Paste one or more Indian CINs or LLPINs, one per line, to validate
            and decode them.
          </p>
        </header>

        <div className="mt-8 sm:mt-10">
          <InputBox
            value={input}
            onChange={setInput}
            onSubmit={handleDecode}
            onLoadSample={handleLoadSample}
            onClear={handleClear}
            notice={notice}
            onNotice={setNotice}
          />
        </div>

        {output && (
          <ResultsList
            key={output.id}
            results={output.results}
            summary={output.summary}
            isStale={isStale}
          />
        )}

        <FaqSection />
      </main>

      <footer className="border-t border-[#F3F4F6] px-4 py-6 sm:px-6">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-2 text-xs text-[#6B7280] sm:flex-row">
          <p>Runs locally in your browser. No identifiers leave your device.</p>
          <p>Based on MCA CIN &amp; LLPIN format specifications.</p>
        </div>
      </footer>
    </div>
  );
}
