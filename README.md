# AI Proposal Writer

**Paste a freelance job post, pick a tone, add your skills — get a tailored, client-ready proposal draft in seconds.**

**🔗 Live demo: [ai-proposal-writer-three.vercel.app](https://ai-proposal-writer-three.vercel.app)**

Built as a portfolio project demonstrating clean Next.js App Router architecture, React UI patterns, and pragmatic AI integration with the Claude API.

![Screenshot](docs/screenshot.png)

## Features

- **One-page workflow** — job post textarea, tone selector, and a skills chip input, with the generated proposal side by side
- **Three tones** — Professional, Friendly, or Direct, each with its own prompt guidance
- **Skills chips** — comma-separated input that turns your key skills into removable chips and weaves them into the proposal
- **AI-powered generation** — a server-side API route calls the Anthropic Messages API (`claude-sonnet-5`) with a purpose-built system prompt
- **Demo mode** — works fully without an API key: the API route falls back to a deterministic, template-based proposal and the UI shows a "Demo mode" badge
- **Copy to clipboard** — one click to grab the finished proposal, with word count
- **Dark-mode aware** — the whole UI adapts to the system color scheme
- **Zero extra dependencies** — no SDKs, no icon libraries, no state managers; just Next.js, React, and Tailwind

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | [Next.js](https://nextjs.org/) (App Router) |
| UI | [React](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/) |
| Styling | [Tailwind CSS](https://tailwindcss.com/) v4 |
| AI | [Claude API](https://platform.claude.com/) (Anthropic Messages API, `claude-sonnet-5`) via plain `fetch` |

## Getting Started

```bash
# 1. Clone and install
git clone https://github.com/adilmakhdoom/ai-proposal-writer.git
cd ai-proposal-writer
npm install

# 2. (Optional) configure your API key for live AI generation
cp .env.example .env.local
# then edit .env.local and set ANTHROPIC_API_KEY

# 3. Run the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — that's it. No database, no auth.

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `ANTHROPIC_API_KEY` | No | Anthropic API key from [platform.claude.com](https://platform.claude.com/). When unset, the app runs in **demo mode** and returns a deterministic template-based proposal instead of calling the API. |

`.env*` files are gitignored — your key never leaves your machine.

## How It Works

1. The client (`app/page.tsx`) collects the job post, tone, and skills and `POST`s them to `/api/generate`.
2. The API route (`app/api/generate/route.ts`) validates the input, then:
   - **With an API key** — builds a tone- and skill-aware system prompt and calls the Anthropic Messages API directly with `fetch` (no SDK), handling API errors and safety refusals gracefully.
   - **Without an API key** — assembles a well-structured proposal from templates using the same inputs, and flags the response with `demo: true`.
3. The client renders the proposal, shows the demo badge when applicable, and offers one-click copy to clipboard.

Keeping the Anthropic call in a server-side route means the API key is never exposed to the browser, and the raw-`fetch` integration keeps the dependency footprint at zero.

## Author

**Adil Makhdoom** — Full stack web & app developer.

- GitHub: [@adilmakhdoom44](https://github.com/adilmakhdoom44)
- Upwork: [adilmakhdoom](https://www.upwork.com/freelancers/adilmakhdoom)

## License

[MIT](LICENSE) © 2026 Adil Makhdoom
