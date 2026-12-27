const FAQS = [
  {
    question: "How is a 21-character Indian CIN structured?",
    answer:
      "A Corporate Identity Number (CIN) issued by the Ministry of Corporate Affairs (MCA) has six fixed segments. For example, in L17110MH1973PLC019786: L is the listing status (L for Listed, U for Unlisted), 17110 is the 5-digit NIC industry code, MH is the 2-letter state ROC code, 1973 is the year of incorporation, PLC is the 3-letter company ownership type, and 019786 is the 6-digit registration number.",
  },
  {
    question: "Why doesn't an LLPIN show the state or year of incorporation?",
    answer:
      "An LLPIN (Limited Liability Partnership Identification Number) follows the 7-character alphanumeric format AAA-1234 (three uppercase letters, a hyphen, and four digits). Unlike a CIN, the MCA assigns LLPINs sequentially without encoding the state, industry, or incorporation year inside the identifier itself.",
  },
  {
    question: "What do the 3-letter company type codes mean?",
    answer:
      "The most common codes are PTC (Private Limited Company), PLC (Public Limited Company), OPC (One Person Company), NPL (Section 8 / Not-for-Profit Company), GOI (Government of India Company), SGC (State Government Company), and FTC (Subsidiary of a Foreign Company). Less common codes such as FLC, ULL, ULT, GAP, and GAT are also decoded.",
  },
  {
    question: "What is the 5-digit industry (NIC) code?",
    answer:
      "Characters 2 to 6 of a CIN represent the company's primary economic activity under India's National Industrial Classification (NIC). This checker displays the full 5-digit code alongside the broad 2-digit NIC division.",
  },
  {
    question: "Does this check live company status with the MCA?",
    answer:
      "No. Everything runs locally in your browser using the official MCA CIN and LLPIN format rules—nothing you paste or upload is sent to a server. It confirms structural validity and decodes what each segment means, but does not verify whether a company is currently active or struck off.",
  },
];

export function FaqSection() {
  return (
    <section
      aria-labelledby="faq-heading"
      className="mx-auto mt-20 w-full max-w-5xl border-t border-[#E5E7EB] pt-12 pb-20"
    >
      <h2
        id="faq-heading"
        className="text-lg font-semibold tracking-tight text-[#181C2E]"
      >
        Frequently asked questions
      </h2>

      <div className="mt-6 divide-y divide-[#E5E7EB]">
        {FAQS.map((item) => (
          <details key={item.question} className="group py-4">
            <summary className="flex cursor-pointer items-center justify-between gap-4 text-left text-[15px] font-medium text-[#181C2E] transition-colors hover:text-[#8B54A4]">
              <span>{item.question}</span>
              <span
                aria-hidden="true"
                className="shrink-0 font-mono text-base text-[#6B7280] group-open:hidden"
              >
                +
              </span>
              <span
                aria-hidden="true"
                className="hidden shrink-0 font-mono text-base text-[#8B54A4] group-open:inline"
              >
                &minus;
              </span>
            </summary>
            <p className="mt-2.5 max-w-3xl pr-6 text-sm leading-relaxed text-[#4B5563]">
              {item.answer}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}
