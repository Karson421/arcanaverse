# ArcanaVerse Showcase

ArcanaVerse is a tarot-themed web application built by a university team. It presents themed readings and card selections through a React interface and an ASP.NET Core API.

## Project source and attribution

- Source project: `UOA-CS732-S1-2025/group-project-42`, a private team repository.
- This is an independent showcase copy with a new Git history. The source repository is unchanged.
- This was a team project. This repository does not claim that Karson built the whole application alone.
- Draft contribution areas in the project notes include early card components, shared state for card selection, and gallery loading. Some of this work was later changed by teammates. Karson will confirm the final scope before this copy is made public.
- No teammate names or contact details are reproduced here.

## Technology

React, Vite, ASP.NET Core and an in-memory development database.

## Run locally

Install Node.js and the .NET 9 SDK, then open two terminals in this repository.

1. In `backend/Api/`, run `dotnet run`. The development launch profile uses `http://127.0.0.1:5001`, because macOS commonly reserves port 5000.
2. In `frontend/`, run `npm install` the first time, then `npm run dev`.
3. Open the **Local** address printed by Vite and visit `/home`. Vite normally uses port 5173 and selects another available port if it is occupied. The development server forwards API requests automatically.

For local development, sign in with `showcase@example.com` and `arcana-showcase-demo`. The account is a development-only demonstration, not a production credential. The development database is in memory and resets when the backend restarts. Firebase login and AI readings require their own external service configuration and are not included in the local demonstration.

## Configuration and scope

Local environment files, dependencies, generated output and build artifacts are excluded. The API also references third-party hosted tarot images, whose availability and reuse terms must be confirmed before public release. This repository has no open-source license.

## Firebase authentication setup

Email registration and Google sign-in need a Firebase project owned or authorized for this showcase. Enable Email/Password and Google in Firebase Authentication, add the local hostname to its authorized domains, and copy the web app settings into `frontend/.env.local` using `frontend/.env.example`. Restart Vite after editing. Configure the backend with `Firebase__CredentialsPath` pointing to a local Firebase Admin service-account JSON file. Keep that file outside the repository and never commit it. Restart the API after configuration. The Firebase project and Admin credentials must refer to the same project.

The showcase account is available only in development. The API uses an in-memory database in development, so application profile data resets on restart. Firebase user accounts are managed separately by Firebase.
