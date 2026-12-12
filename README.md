# Family Dashboard

A single-page family dashboard that runs entirely in the browser. No backend, no accounts, no tracking. Open it, add your family, and everything is saved in `localStorage` on that device.

**Live:** https://janvanhal.github.io/family-dashboard-local/

## What is inside

| Section | What it does |
|---|---|
| Family members | Add, edit, remove people, each with a colour tag used across the calendar and budget. |
| Family calendar | One month view with colour-coded events, add/edit/delete, `.ics` import, and optional Google Calendar import. |
| Family business | Inbox / action list with open-done states, local notes, and optional unread Gmail import. |
| Local weather | Live current conditions and a 5-day forecast from Open-Meteo, with city search or browser geolocation. Defaults to Chiang Mai. |
| Family budget | Income and expenses, categories, totals, and a USD / EUR / THB switcher with a category breakdown. |
| Layout | Every section can be dragged by its handle, moved with the arrow buttons, or collapsed. Order and state are remembered. |
| Theme | Light and dark mode, remembered per browser. |

Data can be exported to JSON and imported again from the header. There is also a reset to the clean demo data.

## Privacy and security

This repository and the live page are **public**. The app intentionally ships only sample data: a made-up family, made-up events, messages, and amounts.

- Real edits live only in your browser's `localStorage`.
- OAuth access tokens are kept **in memory for the current tab** and never written to storage.
- A Google OAuth **Client ID** is a public identifier, not a secret. It may be pasted in the UI and stored locally. Never commit a **client secret**.
- Imported Gmail and Calendar data is stored locally only, like everything else.
- Clearing site data or using a different browser starts from the demo again. Export first if the data matters.

## Optional Google connection

Without configuration, the inbox uses local demo notes and the calendar uses local events plus `.ics` import.

To connect live Google data:

1. In Google Cloud Console, create an OAuth 2.0 Client ID of type **Web application**.
2. Add the page origin under **Authorized JavaScript origins**, for example `https://janvanhal.github.io` (and `http://localhost:8000` if testing locally).
3. Enable the **Google Calendar API** and **Gmail API** for the project.
4. Open the dashboard, choose **Connect Google**, paste the Client ID, and sign in.

The app requests read-only scopes:

- `https://www.googleapis.com/auth/calendar.readonly`
- `https://www.googleapis.com/auth/gmail.readonly`

Google Calendar import pulls the primary calendar from 30 days back to 120 days ahead. Gmail import pulls up to 8 unread messages. Nothing is sent, modified, or deleted in Google.

## Run locally

Any static file server works:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Deployment

The live site is served by GitHub Pages from the `main` branch root. Push to `main` and Pages rebuilds. `.nojekyll` keeps asset paths untouched.

## Notes

- Budget totals convert with fixed reference rates (1 USD ≈ 35 THB, 1 EUR ≈ 38 THB). Entries keep their original currency; change the rates in `app.js` if you want different ones.
- Weather needs a network connection and uses the free Open-Meteo APIs without a key.
- The calendar is a local month view, not a full CalDAV client. Google events are imported copies, not a live two-way sync.
