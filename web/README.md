# Lodha Inspiro Web 2.2.6

A browser-based student workspace ported from the Lodha Inspiro Flutter source.

## Run
Serve this folder over HTTP (for example, `python -m http.server 5173`) and open `http://localhost:5173`.

## Included
- Student overview, Inspiro AI, notebooks, classwork, file manager, messages, announcements and profile settings.
- Supabase email authentication and cloud operations using the existing project publishable key.
- Local demo mode, browser-saved profile photo, dark/light appearance and liquid cursor glow.
- Groq assistant configuration. Replace the sample placeholder with your own key; never publish a private API key in a static website.
- Combined database setup SQL in `database/lodha-inspiro-setup-bundle.sql`.

This web build is labelled 2.2.6. The Flutter repository's main branch currently declares 1.0.0+1 and has no 2.2.6 tag/release; this site is committed separately under `web/` without changing the native app's version.

## GitHub sync

The web app is committed in the [web/2.2.6-student-ui branch](https://github.com/DeveloperArijitSharma/Lodha-Inspiro-Source-Code/tree/web/2.2.6-student-ui) under the `web/` directory. The native Flutter `main` branch and its `pubspec.yaml` version were left unchanged.
