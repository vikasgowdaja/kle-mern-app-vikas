# Campus student directory

React frontend for the Student API. All student records come from MongoDB through
the backend; the frontend contains no sample student data.

## Run locally

1. Start the MongoDB-connected backend: run `npm run dev` in `server`.
2. In this folder, run `npm install` and `npm run dev`.
3. Open the local URL printed by Vite (normally `http://localhost:5173`).

Vite proxies `/api` requests to `http://localhost:8000`. If your backend uses a
different port, set `VITE_API_URL=http://localhost:YOUR_PORT/api/v1` in a local
`.env.local` file in this folder, then restart Vite. Never put database credentials
or a MongoDB URI in frontend environment variables.

For production, set `VITE_API_URL` to your public backend URL ending in `/api/v1`
before building, or configure your host to proxy `/api` to the backend.

## Features

- Add, edit, and delete students, with confirmation before deletion.
- Validate name, email, age (18+), and course before submission.
- Filter by exact course (case-insensitive), sort by name or age, and paginate.
- Show loading, empty, success, and error states, with retry for failed reads.
- Responsive layout, labeled inputs, keyboard navigation, and reduced-motion support.

Run `npm run lint` and `npm run build` to validate the frontend.
