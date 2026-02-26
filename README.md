# BoardSolve — Camera Question Answering App

Point your device camera at any board-style question and get an instant, explained answer powered by Claude AI.

## Features

- Live camera preview with framing guides
- Front/rear camera toggle
- Supports multiple choice, open-ended, math, and science questions
- Step-by-step explanations with confidence indicator
- Works on desktop (webcam) and mobile (back camera)

## Getting Started

### 1. Clone & install

```bash
git clone <repo-url>
cd board-question-solver
npm install
```

### 2. Set up your API key

```bash
cp .env.local.example .env.local
```

Edit `.env.local` and add your Anthropic API key:

```
ANTHROPIC_API_KEY=sk-ant-...
```

Get a key at [console.anthropic.com](https://console.anthropic.com).

### 3. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. Allow camera permissions when prompted.

## How It Works

1. **Capture** — The app opens your camera. Frame the question and press the shutter button.
2. **Analyze** — The captured JPEG is sent to the `/api/analyze` Next.js route, which calls Claude's vision API (`claude-opus-4-6`).
3. **Answer** — Claude extracts the question text, identifies the correct answer, and returns a structured explanation.

## Tech Stack

- **Next.js 15** (App Router, TypeScript)
- **Claude claude-opus-4-6** via `@anthropic-ai/sdk`
- **MediaDevices API** for camera access
- Pure CSS modules — no UI library dependency

## Deployment

Deploy to Vercel with one click:

1. Push to GitHub
2. Import in [vercel.com](https://vercel.com)
3. Add `ANTHROPIC_API_KEY` in Project Settings → Environment Variables
