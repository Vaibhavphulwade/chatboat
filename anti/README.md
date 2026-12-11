# CampusMate — Smart Student Helpdesk Chatbot

A React + Vite front end for a student helpdesk. Students can register, sign in, chat with the assistant, check notices and timetables, and raise support tickets. Admins have a separate login and workspace for managing notices, timetables and tickets.

If the backend API is unreachable, the app falls back to local demo data so the UI still works.

## Tech stack

- React 19
- Vite 6
- lucide-react (icons)

## Getting started

```bash
npm install
cp .env.example .env
npm run dev
```

Then open the URL Vite prints (usually http://localhost:5173).

## Configuration

| Variable | Description | Default |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Base URL of the backend (FastAPI) API | `http://localhost:8000` |

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Create a production build in `dist/` |
| `npm run preview` | Preview the production build locally |

## Project structure

```
src/
  App.jsx
  main.jsx
  index.css
  components/   UI views (auth, admin, student workspace, navbar, hero)
  data/         Demo/fallback campus data
  services/     API client
```
