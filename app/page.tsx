"use client";

import { useCallback, useMemo, useRef, useState } from "react";

type Tone = "professional" | "friendly" | "direct";

const TONES: { value: Tone; label: string; hint: string }[] = [
  { value: "professional", label: "Professional", hint: "Polished & structured" },
  { value: "friendly", label: "Friendly", hint: "Warm & conversational" },
  { value: "direct", label: "Direct", hint: "Concise & no-fluff" },
];

const SAMPLE_JOB_POST = `Looking for an experienced developer to build a landing page for our SaaS product. Must be responsive, fast, and SEO-friendly. We use Next.js and Tailwind. Nice to have: experience with analytics and A/B testing. Timeline: 2 weeks.`;

export default function Home() {
  const [jobPost, setJobPost] = useState("");
  const [tone, setTone] = useState<Tone>("professional");
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState("");
  const [proposal, setProposal] = useState("");
  const [isDemo, setIsDemo] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const skillInputRef = useRef<HTMLInputElement>(null);

  const wordCount = useMemo(
    () => (proposal ? proposal.trim().split(/\s+/).length : 0),
    [proposal],
  );

  const addSkills = useCallback((raw: string) => {
    const parts = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!parts.length) return;
    setSkills((prev) => {
      const next = [...prev];
      for (const p of parts) {
        if (!next.some((s) => s.toLowerCase() === p.toLowerCase())) {
          next.push(p);
        }
      }
      return next.slice(0, 20);
    });
    setSkillInput("");
  }, []);

  const handleSkillKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addSkills(skillInput);
    } else if (e.key === "Backspace" && !skillInput && skills.length) {
      setSkills((prev) => prev.slice(0, -1));
    }
  };

  const removeSkill = (skill: string) => {
    setSkills((prev) => prev.filter((s) => s !== skill));
  };

  const generate = async () => {
    // Commit any un-entered skill text before submitting.
    const pending = skillInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const allSkills = [...skills];
    for (const p of pending) {
      if (!allSkills.some((s) => s.toLowerCase() === p.toLowerCase())) {
        allSkills.push(p);
      }
    }
    if (pending.length) addSkills(skillInput);

    setLoading(true);
    setError("");
    setCopied(false);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jobPost, tone, skills: allSkills }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? "Something went wrong. Please try again.");
      }
      setProposal(data.proposal);
      setIsDemo(Boolean(data.demo));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(proposal);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Could not copy to clipboard.");
    }
  };

  return (
    <div className="relative isolate flex-1">
      {/* Background accents */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] bg-gradient-to-b from-indigo-50 via-transparent to-transparent dark:from-indigo-950/40"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[-180px] -z-10 h-[360px] w-[640px] -translate-x-1/2 rounded-full bg-gradient-to-r from-indigo-300/30 via-sky-300/20 to-violet-300/30 blur-3xl dark:from-indigo-700/20 dark:via-sky-700/10 dark:to-violet-700/20"
      />

      <main className="mx-auto w-full max-w-6xl px-4 pb-20 pt-14 sm:px-6">
        {/* Header */}
        <header className="mx-auto mb-12 max-w-2xl text-center">
          <span className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
            <SparkleIcon className="h-3.5 w-3.5" />
            Powered by Claude
          </span>
          <h1 className="text-4xl font-bold tracking-tight text-zinc-900 sm:text-5xl dark:text-zinc-50">
            AI Proposal Writer
          </h1>
          <p className="mt-4 text-base leading-7 text-zinc-600 dark:text-zinc-400">
            Paste a freelance job post, pick your tone, add your key skills — and
            get a tailored proposal draft in seconds.
          </p>
        </header>

        <div className="grid gap-8 lg:grid-cols-2">
          {/* Input panel */}
          <section className="rounded-2xl border border-zinc-200 bg-white/80 p-6 shadow-sm backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/60">
            <div className="flex items-center justify-between">
              <label
                htmlFor="job-post"
                className="text-sm font-semibold text-zinc-900 dark:text-zinc-100"
              >
                Job post
              </label>
              <button
                type="button"
                onClick={() => setJobPost(SAMPLE_JOB_POST)}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
              >
                Try a sample
              </button>
            </div>
            <textarea
              id="job-post"
              value={jobPost}
              onChange={(e) => setJobPost(e.target.value)}
              rows={9}
              placeholder="Paste the freelance job post here…"
              className="mt-2 w-full resize-y rounded-xl border border-zinc-300 bg-white px-4 py-3 text-sm leading-6 text-zinc-900 placeholder-zinc-400 shadow-inner outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:placeholder-zinc-600"
            />

            {/* Tone selector */}
            <fieldset className="mt-5">
              <legend className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Tone
              </legend>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {TONES.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => setTone(t.value)}
                    aria-pressed={tone === t.value}
                    className={`rounded-xl border px-3 py-2.5 text-left transition ${
                      tone === t.value
                        ? "border-indigo-500 bg-indigo-50 ring-1 ring-indigo-500/40 dark:bg-indigo-950/50"
                        : "border-zinc-300 bg-white hover:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-950 dark:hover:border-zinc-600"
                    }`}
                  >
                    <span className="block text-sm font-medium text-zinc-900 dark:text-zinc-100">
                      {t.label}
                    </span>
                    <span className="mt-0.5 block text-[11px] leading-4 text-zinc-500 dark:text-zinc-400">
                      {t.hint}
                    </span>
                  </button>
                ))}
              </div>
            </fieldset>

            {/* Skills */}
            <div className="mt-5">
              <label
                htmlFor="skills"
                className="text-sm font-semibold text-zinc-900 dark:text-zinc-100"
              >
                Your key skills
              </label>
              <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                Comma-separated — press Enter or comma to add.
              </p>
              <div
                className="mt-2 flex min-h-[46px] cursor-text flex-wrap items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3 py-2 transition focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/30 dark:border-zinc-700 dark:bg-zinc-950"
                onClick={() => skillInputRef.current?.focus()}
              >
                {skills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1 rounded-full bg-indigo-100 py-1 pl-3 pr-1.5 text-xs font-medium text-indigo-800 dark:bg-indigo-900/60 dark:text-indigo-200"
                  >
                    {skill}
                    <button
                      type="button"
                      onClick={() => removeSkill(skill)}
                      aria-label={`Remove ${skill}`}
                      className="rounded-full p-0.5 hover:bg-indigo-200 dark:hover:bg-indigo-800"
                    >
                      <XIcon className="h-3 w-3" />
                    </button>
                  </span>
                ))}
                <input
                  ref={skillInputRef}
                  id="skills"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={handleSkillKeyDown}
                  onBlur={() => skillInput.trim() && addSkills(skillInput)}
                  placeholder={skills.length ? "" : "e.g. Next.js, SEO, Web Design"}
                  className="min-w-[140px] flex-1 bg-transparent py-1 text-sm text-zinc-900 placeholder-zinc-400 outline-none dark:text-zinc-100 dark:placeholder-zinc-600"
                />
              </div>
            </div>

            {/* Generate button */}
            <button
              type="button"
              onClick={generate}
              disabled={loading || !jobPost.trim()}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:from-indigo-500 hover:to-violet-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <SpinnerIcon className="h-4 w-4 animate-spin" />
                  Writing your proposal…
                </>
              ) : (
                <>
                  <SparkleIcon className="h-4 w-4" />
                  Generate Proposal
                </>
              )}
            </button>

            {error && (
              <p
                role="alert"
                className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300"
              >
                {error}
              </p>
            )}
          </section>

          {/* Output panel */}
          <section className="flex flex-col rounded-2xl border border-zinc-200 bg-white/80 p-6 shadow-sm backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/60">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Your proposal
                </h2>
                {proposal && (
                  <span className="text-xs text-zinc-400 dark:text-zinc-500">
                    {wordCount} words
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {isDemo && proposal && (
                  <span
                    title="Add ANTHROPIC_API_KEY to .env.local for live AI generation"
                    className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-700 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-400"
                  >
                    Demo mode — add ANTHROPIC_API_KEY for live AI
                  </span>
                )}
                {proposal && (
                  <button
                    type="button"
                    onClick={copyToClipboard}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-900"
                  >
                    {copied ? (
                      <>
                        <CheckIcon className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <CopyIcon className="h-3.5 w-3.5" />
                        Copy
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            <div className="mt-3 flex-1">
              {proposal ? (
                <div className="whitespace-pre-wrap rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-4 text-sm leading-7 text-zinc-800 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200">
                  {proposal}
                </div>
              ) : (
                <div className="flex h-full min-h-[280px] flex-col items-center justify-center rounded-xl border border-dashed border-zinc-300 text-center dark:border-zinc-700">
                  <DocumentIcon className="h-10 w-10 text-zinc-300 dark:text-zinc-700" />
                  <p className="mt-3 max-w-[240px] text-sm text-zinc-400 dark:text-zinc-500">
                    Your tailored proposal will appear here once generated.
                  </p>
                </div>
              )}
            </div>
          </section>
        </div>

        <footer className="mt-14 text-center text-xs text-zinc-400 dark:text-zinc-600">
          Built with Next.js, Tailwind CSS &amp; the Claude API by{" "}
          <span className="font-medium text-zinc-500 dark:text-zinc-500">
            Adil Makhdoom
          </span>
        </footer>
      </main>
    </div>
  );
}

/* --- Inline icons (no icon library dependency) --- */

function SparkleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M12 2l1.9 5.7a2 2 0 001.26 1.26L20.9 10.9a.6.6 0 010 1.14l-5.74 1.91a2 2 0 00-1.26 1.26L12 21l-1.9-5.79a2 2 0 00-1.26-1.26L3.1 12.04a.6.6 0 010-1.14l5.74-1.94A2 2 0 0010.1 7.7L12 2z" />
    </svg>
  );
}

function SpinnerIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <circle
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
        className="opacity-25"
      />
      <path
        d="M12 2a10 10 0 019.54 7"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        className="opacity-90"
      />
    </svg>
  );
}

function CopyIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className={className}
      aria-hidden
    >
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15V6a2 2 0 012-2h9" />
    </svg>
  );
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      className={className}
      aria-hidden
    >
      <path d="M4 12.5l5 5L20 6.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function DocumentIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      className={className}
      aria-hidden
    >
      <path d="M7 3h7l5 5v13a1 1 0 01-1 1H7a1 1 0 01-1-1V4a1 1 0 011-1z" />
      <path d="M14 3v5h5M9 13h6M9 17h4" strokeLinecap="round" />
    </svg>
  );
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className={className}
      aria-hidden
    >
      <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
    </svg>
  );
}
