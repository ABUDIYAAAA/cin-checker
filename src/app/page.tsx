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
      return;
    }

    const decoded = decodeBatch(textToProcess);
    if (decoded.results.length === 0) {
      setNotice("No CINs or LLPINs found in the input.");
      setOutput(null);
      return;
    }

    setNotice(null);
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
  };

  return (
    <main className="min-h-screen bg-white px-4 pt-14 sm:px-6 sm:pt-20">
      <header className="mx-auto max-w-3xl text-center">
        <h1 className="text-3xl font-bold tracking-tight text-[#181C2E] sm:text-4xl">
          CIN &amp; LLPIN{" "}
          <span className="text-[#8B54A4]">Checker</span>
        </h1>
        <p className="mt-3 text-sm text-[#4B5563] sm:text-base">
          Paste one or more Indian CINs or LLPINs, one per line, to validate and
          decode them.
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
        />
      )}

      <FaqSection />
    </main>
  );
}
