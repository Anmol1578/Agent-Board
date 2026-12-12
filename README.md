<div align="center">

<img src="public/icon.png" alt="Agent-Board Logo" width="84" height="84" style="border-radius: 18px;" />

# Agent-Board

**An AI-powered collaborative workspace where your canvas and engineering specs stay in sync.**

Prompt one agent to draw architecture diagrams and ERD schemas on an infinite **tldraw** canvas while drafting structured, real-time **BlockNote** documents side by side.

[![Live Demo](https://img.shields.io/badge/Live_Demo-agent--board--virid.vercel.app-111111?style=for-the-badge)](https://agent-board-virid.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js-16.5-111111?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-111111?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-111111?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-7-111111?style=for-the-badge&logo=prisma&logoColor=white)](https://www.prisma.io/)

</div>

---

## Features

- **Dual-Surface Studio (`Document` · `Both` · `Canvas`)** — Work on an infinite **tldraw** canvas and a rich-text **BlockNote** specification editor side by side with resizable panels and responsive mobile stacking.
- **Agent-Board AI Agent (Gemini)** — Streaming tool-calling agent powered by Vercel AI SDK + Google Gemini that draws diagrams, constructs ERD entity tables, writes structured specs, and reports progress through a staged build pipeline UI.
- **Custom ERD Entity-Table Shapes** — Interactive database table shapes with typed columns, `PK`/`FK` badges, inline editing, and row-snapping relationship arrows.
- **Collision-Free Canvas Guards** — Automatic free-slot occupancy checks, bidirectional arrow label merging, and curved skip-node routing to keep generated diagrams readable.
- **Real-Time Collaboration** — Live document sync via **Yjs + Supabase Realtime** and multiplayer canvas sync via **@tldraw/sync**.
- **Workspace Kanban Board** — Organize projects across `Planning`, `Active`, `Completed`, and `Archived` columns with drag-and-drop reordering (`@hello-pangea/dnd`).
- **Voice Dictation** — Built-in browser speech-to-text input for prompts inside the dashboard and agent panel.
- **Public Sharing & PDF Export** — Generate revocable read-only share links (`/shared/[token]`) and export documents or high-resolution canvas snapshots directly to PDF.
- **Clerk Auth, Organizations & Billing** — Personal and organization workspaces with plan-based entitlements (`Free`, `Pro Builder`, `Enterprise`) and monthly prompt usage tracking.

---

## Architecture Overview

```mermaid
flowchart LR
    U["User / Team"] --> N["Next.js 16 App Router"]
    N --> A["Clerk Auth & Billing"]
    N --> G["AI Agent Route (/api/agent)"]
    G --> M["Google Gemini"]
    N --> D["BlockNote + Yjs Doc"]
    N --> C["tldraw Infinite Canvas"]
    D <--> SR["Supabase Realtime"]
    C <--> TS["tldraw Sync"]
    N --> P["Prisma 7 ORM"]
    P --> DB[("PostgreSQL / Supabase")]
```

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | Next.js 16.5 (App Router, Turbopack, Cache Components), React 19, TypeScript |
| **Styling & UI** | Tailwind CSS 4, shadcn/ui, Radix UI, Lucide Icons, Sonner |
| **Canvas Engine** | tldraw v5, `@tldraw/sync`, custom `EntityTable` shapes |
| **Document Editor** | BlockNote, Yjs, `y-protocols`, Supabase Realtime |
| **AI Orchestration** | Vercel AI SDK (`ai`, `@ai-sdk/react`), `@ai-sdk/google` (Gemini), Zod |
| **Auth & Billing** | Clerk (`@clerk/nextjs` v7) with Organizations & Subscriptions |
| **Database** | PostgreSQL (Supabase), Prisma ORM 7 (`@prisma/adapter-pg`) |
| **Exports & DnD** | `@blocknote/xl-pdf-exporter`, `@react-pdf/renderer`, `jspdf`, `@hello-pangea/dnd` |

---

## Project Structure

```text
Agent-Board/
├── actions/                  # Server actions (workspace, doc, canvas, usage, check-user)
├── app/
│   ├── (auth)/               # Clerk sign-in and sign-up routes
│   ├── (main)/
│   │   ├── dashboard/        # Prompt composer & recent workspaces
│   │   ├── workspaces/       # 4-column drag-and-drop Kanban board
│   │   └── workspace/[id]/   # Dual-surface studio, canvas editor & agent panel
│   ├── api/agent/route.ts    # Streaming Gemini agent endpoint
│   └── shared/[token]/       # Read-only public share viewer
├── components/
│   ├── EntityTable/          # Custom tldraw ERD table shape & row-snapping arrows
│   ├── landing/              # Marketing landing page & architecture visualization
│   └── ui/                   # Reusable shadcn/ui primitives
├── hooks/                    # Collaborative doc, agent chat & mutation hooks
├── lib/                      # Prisma client, billing, Supabase, agent tools & stage helpers
└── prisma/                   # Database schema & migrations
```

---

## Getting Started

### 1. Clone & install dependencies

```bash
git clone https://github.com/Anmol1578/Agent-Board.git
cd Agent-Board
npm install
```

### 2. Configure environment variables

Create a `.env` file in the project root:

| Variable | Required | Description |
| :--- | :---: | :--- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Yes | Clerk publishable key |
| `CLERK_SECRET_KEY` | Yes | Clerk secret key |
| `DATABASE_URL` | Yes | PostgreSQL pooled connection string (port `6543`) |
| `DIRECT_URL` | Yes | PostgreSQL direct/session connection string (port `5432`) |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Yes | Google AI Studio API key for Gemini |
| `NEXT_PUBLIC_SUPABASE_URL` | Optional | Enables real-time BlockNote Yjs sync |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Optional | Supabase publishable/anon key for Realtime |
| `NEXT_PUBLIC_TLDRAW_LICENSE_KEY` | Prod | Required by tldraw on non-localhost production domains |
| `NEXT_PUBLIC_TLDRAW_SYNC_URL` | Optional | Custom `@tldraw/sync` WebSocket server URL |

### 3. Push the database schema & start developing

```bash
npx prisma db push
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create an optimized production build |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint across the codebase |

---

## Deployment (Vercel)

1. Push your repository to GitHub and import it in [Vercel](https://vercel.com).
2. Add all required environment variables in **Project Settings → Environment Variables**.
3. For production domains, generate a license key at [tldraw.dev](https://tldraw.dev) and set `NEXT_PUBLIC_TLDRAW_LICENSE_KEY`.
4. Deploy — `postinstall` automatically runs `prisma generate` during the build.

---

<div align="center">

Built by **[Anmol1578](https://github.com/Anmol1578)** · [Live App](https://agent-board-virid.vercel.app)

</div>
