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

Install Node.js and the .NET SDK required by the project.

1. From `backend/Api/`, run `ASPNETCORE_ENVIRONMENT=Development ASPNETCORE_URLS=http://127.0.0.1:5000 dotnet run`.
2. In `frontend/`, run `npm install` and `npm run dev -- --host 127.0.0.1 --port 5174`.
3. Open `http://127.0.0.1:5174/home`.

The local development API seeds eight themes in memory. The frontend authentication module is a disabled local showcase stub. Actions that need authentication or an external AI service are not represented as working. The frontend build, theme view and local themes endpoint were verified.

## Configuration and scope

Local environment files, dependencies, generated output and build artifacts are excluded. The API also references third-party hosted tarot images, whose availability and reuse terms must be confirmed before public release. This repository has no open-source license.
