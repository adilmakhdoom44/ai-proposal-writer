import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages";
const MODEL = "claude-sonnet-5";

type Tone = "professional" | "friendly" | "direct";

interface GenerateRequest {
  jobPost: string;
  tone: Tone;
  skills: string[];
}

const TONE_GUIDANCE: Record<Tone, string> = {
  professional:
    "Write in a polished, professional tone. Confident and courteous, with clear structure.",
  friendly:
    "Write in a warm, friendly, conversational tone. Approachable and human, but still competent.",
  direct:
    "Write in a direct, concise, no-fluff tone. Short sentences. Get straight to the value.",
};

function buildSystemPrompt(tone: Tone, skills: string[]): string {
  return [
    "You are an expert freelance proposal writer. You write winning proposals for freelance job posts (Upwork, Fiverr, direct clients).",
    "",
    "Rules:",
    "- Open with a hook that references a specific detail from the job post, never a generic greeting.",
    "- Show understanding of the client's problem before pitching yourself.",
    `- Naturally weave in the freelancer's key skills where relevant: ${skills.join(", ") || "(none provided)"}.`,
    "- Keep it between 150 and 250 words. Clients skim.",
    "- End with a low-friction call to action (a quick question or an offer to chat).",
    "- Do not use placeholder brackets like [Your Name]. Write as the freelancer in first person.",
    "- Output only the proposal text itself, no preamble or explanation.",
    "",
    TONE_GUIDANCE[tone],
  ].join("\n");
}

/**
 * Deterministic fallback used when ANTHROPIC_API_KEY is not configured.
 * Produces a sensible, template-based proposal from the user's inputs so the
 * app is fully functional in demo mode.
 */
function buildDemoProposal(jobPost: string, tone: Tone, skills: string[]): string {
  const firstLine =
    jobPost
      .split("\n")
      .map((l) => l.trim())
      .find((l) => l.length > 0) ?? "your project";
  const topic =
    firstLine.length > 90 ? `${firstLine.slice(0, 90).trimEnd()}…` : firstLine;

  const skillList = skills.length
    ? skills.slice(0, 4).join(", ")
    : "the exact skills this project calls for";

  const openers: Record<Tone, string> = {
    professional: `I read your post — "${topic}" — and it aligns closely with the work I deliver every week.`,
    friendly: `Hi there! Your post about "${topic}" caught my eye — this is exactly the kind of project I love working on.`,
    direct: `Re: "${topic}" — I can do this, and I can start now.`,
  };

  const middles: Record<Tone, string> = {
    professional: `With hands-on experience in ${skillList}, I focus on shipping clean, reliable work and communicating clearly at every step. Rather than a generic pitch, here is how I would approach your project: first, a short discovery pass to confirm scope and edge cases; then an initial milestone you can review early, so we course-correct before anything is set in stone; finally, delivery with documentation so your team can maintain it without me.`,
    friendly: `I work with ${skillList} day in and day out, and I like to keep things simple for clients: quick discovery chat, an early first milestone you can react to, and regular updates so you're never wondering where things stand. You'll always know what's done, what's next, and why.`,
    direct: `My toolkit: ${skillList}. My process: confirm scope, ship an early milestone for your review, iterate, deliver with docs. No surprises, no scope drift, no radio silence.`,
  };

  const closers: Record<Tone, string> = {
    professional: `If it would be helpful, I'm happy to share relevant samples or jump on a brief call to discuss specifics. What does your ideal timeline look like?`,
    friendly: `Would love to hear a bit more about your goals for this — is there a deadline you're working toward? Happy to share examples of similar work too!`,
    direct: `Two questions before we start: what's your deadline, and who signs off on the final result? Send those over and I'll reply with a concrete plan.`,
  };

  return `${openers[tone]}\n\n${middles[tone]}\n\n${closers[tone]}`;
}

export async function POST(req: NextRequest) {
  let body: GenerateRequest;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const jobPost = typeof body.jobPost === "string" ? body.jobPost.trim() : "";
  const tone: Tone = (["professional", "friendly", "direct"] as const).includes(
    body.tone,
  )
    ? body.tone
    : "professional";
  const skills = Array.isArray(body.skills)
    ? body.skills
        .filter((s): s is string => typeof s === "string")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 20)
    : [];

  if (!jobPost) {
    return NextResponse.json(
      { error: "Please paste a job post first." },
      { status: 400 },
    );
  }
  if (jobPost.length > 20_000) {
    return NextResponse.json(
      { error: "Job post is too long (20,000 character limit)." },
      { status: 400 },
    );
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;

  // Demo mode: no API key configured — return a deterministic, template-based
  // proposal so the app works end-to-end without credentials.
  if (!apiKey) {
    return NextResponse.json({
      proposal: buildDemoProposal(jobPost, tone, skills),
      demo: true,
    });
  }

  try {
    const response = await fetch(ANTHROPIC_API_URL, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 2048,
        system: buildSystemPrompt(tone, skills),
        messages: [
          {
            role: "user",
            content: `Write a proposal for this freelance job post:\n\n${jobPost}`,
          },
        ],
      }),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      console.error(`Anthropic API error ${response.status}: ${detail}`);
      return NextResponse.json(
        { error: "The AI service returned an error. Please try again." },
        { status: 502 },
      );
    }

    const data = await response.json();

    // A safety refusal returns HTTP 200 with stop_reason "refusal" — check it
    // before reading content.
    if (data.stop_reason === "refusal") {
      return NextResponse.json(
        { error: "The request was declined by the AI service. Try rewording the job post." },
        { status: 422 },
      );
    }

    const proposal = (data.content ?? [])
      .filter((block: { type: string }) => block.type === "text")
      .map((block: { text: string }) => block.text)
      .join("")
      .trim();

    if (!proposal) {
      return NextResponse.json(
        { error: "The AI returned an empty response. Please try again." },
        { status: 502 },
      );
    }

    return NextResponse.json({ proposal, demo: false });
  } catch (err) {
    console.error("Failed to reach Anthropic API:", err);
    return NextResponse.json(
      { error: "Could not reach the AI service. Check your connection and try again." },
      { status: 502 },
    );
  }
}
