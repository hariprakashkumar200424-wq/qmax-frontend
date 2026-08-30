# Qmax Systems — Frontend

Plain HTML, CSS, and JavaScript — no build step, no framework, no install.
Talks to the backend over a REST API.

- `index.html` — page structure (login/signup screen + task console screen)
- `styles.css` — the visual design
- `app.js` — all the logic: auth forms, API calls, rendering the task list

## Run it

**The backend must already be running** at `http://localhost:8080` (see
`../backend/README.md`) — this frontend has nothing to show without it.

Then just open `index.html`:
- Double-click it in your file explorer, **or**
- Right-click → Open with → your browser

That's it. No `npm install`, no server needed for the frontend itself.

## How it talks to the backend

Every API call in `app.js` goes through one small `api()` helper that
prefixes requests with:

```js
const API_BASE = 'http://localhost:8080';
```

If you deploy the backend somewhere other than your own machine, change
that one line to point at the real backend URL (e.g.
`https://api.qmaxsystems.com`).

## Auth

On login/signup, the backend returns a JWT. This frontend stores it in
`localStorage` and sends it as `Authorization: Bearer <token>` on every
request to `/api/tasks/**`. Logging out just clears that stored token.

## Deploying

Since there's no build step, deploying the frontend is just hosting these
three static files anywhere: Netlify, Vercel, GitHub Pages, or even a
company intranet file server. Just make sure `API_BASE` in `app.js` points
at wherever the backend actually lives, and that the backend's CORS config
allows requests from your frontend's deployed URL.
