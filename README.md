# ArcanaVerse

**Please [click here to try ArcanaVerse online](https://arcanaverse-20-89-97-249.sslip.io/).**

To see what I built, [read the ArcanaVerse case study](https://karson421.github.io/portfolio/work/arcanaverse/). You can also [visit my portfolio website](https://karson421.github.io/portfolio/) or [view my CV online](https://karson421.github.io/portfolio/profile.html).

Ask a question, draw cards and watch a personalised reading stream in using your question, profile and selected cards.

**React · Vite · ASP.NET Core 10 · SQLite**

| Ask a question | Read the result |
| --- | --- |
| ![Ask a question](docs/question.webp) | ![Read the result](docs/reading.webp) |

## My contribution

My original team work included early card components, selection state and gallery loading. In this showcase I fixed a failure that could leave a reader with half an answer.

A network chunk can end halfway through a character or an event. The [React stream handler](frontend/src/hooks/useFortuneStream.js) keeps incomplete data until the next chunk. The [regression tests](frontend/src/__tests__/fortuneStream.test.jsx) deliver one byte at a time and check both the visible reading and the saved text. To review the other end of the stream, start with the [API controller](backend/Api/Controllers/V1/FortunesController.cs).

## Try it

Use the showcase login, choose a theme and draw cards. Try a fictional question such as “What should I focus on when learning a new skill?”

## From a question to a reading

The public demo creates a separate guest on each demo sign-in. The session lasts one hour. The sample daily advice appears without calling a model. For a live reading, try “How can I feel more at home in a new city?” and reveal three cards.

1. [ReadingScope](backend/Api/Services/ReadingScope.cs) handles recognised spam, unsafe requests and clearly unrelated technical tasks locally. It answers with a specific, varied invitation that names example topics and capabilities. Personal, playful and lighthearted questions are left for the model. The production [quota check](backend/Api/Services/ReadingQuota.cs) applies to both `ask` and `stream`. Defaults are 10 model requests per IP and 200 site-wide per UTC day. A local reply uses neither allowance.
2. [FortuneService](backend/Api/Services/Implementations/FortuneService.cs) looks up the drawn cards in order. The model receives the reading instructions separately from the question or theme. English is the default for ambiguous prompts. Chinese questions request a Chinese summary and interpretation. The instructions welcome playful or cheeky questions and ask the model to decline only truly unrelated tasks, naming what it can help with instead of repeating a stock refusal.
3. The .NET API streams text to React. The client buffers partial events, preserves split characters and prevents a second tap from starting a duplicate request. Network failures after quota reservation can still count.
4. Card backs load from the bundled `frontend/public/defaultBackCard.png` (the same artwork as the earlier S3 image), preloaded from `index.html`. The reveal screen stays on the loading animation until the back image is loaded and decoded, and the three drawn fronts are prefetched in the background, so cards no longer pop in one by one on a cold cache.

Run `dotnet test backend/backend.sln` from the repository root. [ReadingScopeTests](backend/Api.Tests/Services/ReadingScopeTests.cs) checks quota behaviour and language instructions without calling a live provider.

## Run locally

Verified from a fresh clone on macOS arm64 with Node.js 26.13.1 and npm 11.20.0, plus .NET SDK 10.0.101.

Use Git, Node.js with npm and a POSIX shell (macOS, Linux or WSL). Run these commands in a new directory. Keep existing private environment files when updating an older checkout.

```sh
git clone https://github.com/Karson421/arcanaverse.git
cd arcanaverse
```

Install the .NET 10 SDK. No Firebase project, AI credentials or external database are required for guest sign-in, sample advice or the tests.

**Terminal 1 · API** — from the repository root

```sh
dotnet test backend/backend.sln
cd backend/Api
dotnet run
```

**Terminal 2 · web app** — from the same repository root

```sh
cd frontend
npm ci
npm run vitest -- run
npm run build
npm run dev
```

Open [localhost:5173/home](http://localhost:5173/home). Vite proxies `/api` to `http://localhost:5001`. If login fails, check the API terminal and [Vite proxy](frontend/vite.config.js) first. Use Ctrl+C in both terminals to stop.

To verify the frontend proxy, run this in another terminal with both services running. Expect HTTP 200 and an Alex Demo user.

```sh
curl -fsS http://localhost:5173/api/v1/showcase/login \
  -H "Content-Type: application/json" \
  -d '{"email":"showcase@example.com","password":"arcana-showcase-demo"}'
```

For local development, sign in with `showcase@example.com` and `arcana-showcase-demo`. This shared account is for demonstration only. The development database is in memory and resets when the backend restarts. Firebase login and AI readings require separate external service configuration.

## Configuration and scope

Local environment files, dependencies, generated output and build artifacts are excluded. The API also references third-party hosted tarot images, whose availability and reuse terms must be confirmed before public release. This repository has no open-source license.

## Firebase authentication setup

Email registration and Google sign-in need a Firebase project owned or authorized for this showcase. Enable Email/Password and Google in Firebase Authentication, add the local hostname to its authorized domains, and copy the web app settings into `frontend/.env.local` using `frontend/.env.example`. Restart Vite after editing. Configure the backend with `Firebase__CredentialsPath` pointing to a local Firebase Admin service-account JSON file. Keep that file outside the repository and never commit it. Restart the API after configuration. The Firebase project and Admin credentials must refer to the same project.

The showcase account is enabled in development. Production requires an explicit GuestLogin opt-in and the matching frontend guest flag. The API uses an in-memory database in development, so application profile data resets on restart. Firebase user accounts are managed separately by Firebase.

## OpenCode inference

Set the server environment variable `OPENCODE_API_KEY` and restart the API. In Development the backend also accepts a private, single-line file at `~/.config/portfolio/arcanaverse.key`. Never put this key in source control or a browser bundle. The server sends requests to `https://opencode.ai/inference/openai/v1/chat/completions` with `model=deepseek-v4.1-flash`. Override the model ID with `OPENCODE_MODEL`. When Gemini is enabled and eligible, the server can try two Gemini models before falling back to OpenCode. OpenCode takes precedence over OpenAI for that fallback. Once text has been streamed to the client, the server does not switch providers mid-answer. Only submit content you are comfortable sending to the service.

## Deployment note

The locked dependency tree produced npm audit warnings during clean installation. Review the findings in each npm directory before deployment. The steps above are for local evaluation.

## Project history

This showcase grew out of `UOA-CS732-S1-2025/group-project-42`, a private university team project. The public copy has separate Git history. The contribution summary reflects project notes and some original components were later revised by teammates.
