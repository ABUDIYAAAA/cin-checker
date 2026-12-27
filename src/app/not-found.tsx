import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-white px-4 text-center">
      <p className="font-mono text-sm text-[#8B54A4]">404</p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#181C2E]">
        Page not found
      </h1>
      <p className="mt-2 max-w-sm text-sm text-[#4B5563]">
        The page you requested does not exist.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex items-center rounded-lg bg-[#8B54A4] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#74428C]"
      >
        Back to CIN &amp; LLPIN Checker
      </Link>
    </main>
  );
}
