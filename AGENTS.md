<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Agent pointers for Family Hub

1. Start with **[`CLAUDE.md`](./CLAUDE.md)** — project rules, stack, RLS
   patterns, and workflow.
2. Architecture / data model detail: **[`docs/architecture.md`](./docs/architecture.md)**
3. Feature brainstorming template: **[`docs/feature-brief.md`](./docs/feature-brief.md)**
4. Kickoff prompt for a new Claude Code session:
   **[`docs/claude-code-kickoff.md`](./docs/claude-code-kickoff.md)**
5. Human setup / deploy: **[`README.md`](./README.md)**

## Quick facts

- Auth guard: `proxy.ts` (not `middleware.ts`)
- Local URL: `http://localhost:1313`
- Work on `develop`; production is `main` → Vercel
- Schema changes = new file in `supabase/migrations/` + run in Supabase SQL Editor
