# ArcanaVerse

[Live demo](https://arcanaverse-20-89-97-249.sslip.io/) · [Case study](https://karson421.github.io/karson-portfolio/work/arcanaverse/) · [Portfolio](https://karson421.github.io/karson-portfolio/)

Ask a question, draw cards and watch a personalised reading stream in using your question, profile and selected cards.

**React · Vite · ASP.NET Core 10 · SQLite**

[![ArcanaVerse interface](https://karson421.github.io/karson-portfolio/assets/arcana.jpg)](https://arcanaverse-20-89-97-249.sslip.io/)

## Try it

Use the showcase login, choose a theme and draw cards. Try a fictional question such as “What should I focus on when learning a new skill?”

## Explore the code

- [Frontend — useFortuneStream.js](frontend/src/hooks/useFortuneStream.js)
- [Backend — FortunesController.cs](backend/Api/Controllers/V1/FortunesController.cs)

## Project source and attribution

- Source project: `UOA-CS732-S1-2025/group-project-42`, a private team repository.
- This is an independent showcase copy with a new Git history. The source repository is unchanged.
- This was a team project. This repository does not claim that Karson built the whole application alone.
- The project notes provisionally attribute the following work to Karson — early card components, shared state for card selection, and gallery loading. Some of this work was later changed by teammates.
- No teammate names or contact details are reproduced here.

## Technology

React, Vite, ASP.NET Core and an in-memory development database.

## Run locally

Install Node.js and the .NET 10 SDK, then open two terminals in this repository.

1. In `backend/Api/`, run `dotnet run`. The development launch profile uses `http://localhost:5001`, because macOS commonly reserves port 5000.
2. In `frontend/`, run `npm install` the first time, then `npm run dev`.
3. Open `http://localhost:5173/home`. Vite proxies `/api` to `http://localhost:5001`. Stop any older copy on those ports before starting the new one.

For local development, sign in with `showcase@example.com` and `arcana-showcase-demo`. This shared account is for demonstration only. The development database is in memory and resets when the backend restarts. Firebase login and AI readings require separate external service configuration.

## Configuration and scope

Local environment files, dependencies, generated output and build artifacts are excluded. The API also references third-party hosted tarot images, whose availability and reuse terms must be confirmed before public release. This repository has no open-source license.

## Firebase authentication setup

Email registration and Google sign-in need a Firebase project owned or authorized for this showcase. Enable Email/Password and Google in Firebase Authentication, add the local hostname to its authorized domains, and copy the web app settings into `frontend/.env.local` using `frontend/.env.example`. Restart Vite after editing. Configure the backend with `Firebase__CredentialsPath` pointing to a local Firebase Admin service-account JSON file. Keep that file outside the repository and never commit it. Restart the API after configuration. The Firebase project and Admin credentials must refer to the same project.

The showcase account is enabled in development. Production requires an explicit GuestLogin opt-in and the matching frontend guest flag. The API uses an in-memory database in development, so application profile data resets on restart. Firebase user accounts are managed separately by Firebase.

## OpenCode inference

Set the server environment variable `OPENCODE_API_KEY` and restart the API. In Development the backend also accepts a private, single-line file at `~/.config/portfolio/arcanaverse.key`. Never put this key in source control or a browser bundle. The server sends requests to `https://opencode.ai/inference/openai/v1/chat/completions` with `model=deepseek-v4.1-flash`. Override the model ID with `OPENCODE_MODEL`. A configured OpenCode key takes priority over existing provider settings. Requests are not retried on a different provider. Only submit content you are comfortable sending to the service.
