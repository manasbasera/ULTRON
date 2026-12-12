# Ultron Online

This folder is a private, chat-only browser edition of Ultron. It runs on Vercel with a server-side Gemini API key; the browser never receives that key. The desktop-only tools, camera, microphone, and file access are intentionally unavailable online.

## Vercel setup

Set these **server-side environment variables** in the Vercel project before using the app:

- `GEMINI_API_KEY`: a fresh Gemini API key. Do not reuse a key that has been posted in chat or committed to Git.
- `ULTRON_WEB_PASSWORD`: a long, unique passphrase of at least 16 characters. Share it only with people who should use this instance.
- `GEMINI_MODEL` (optional): defaults to `gemini-3.8-flash`.

Import the GitHub repository in Vercel and set its **Root Directory** to `web`. Vercel detects the FastAPI app from `app.py`; static files are served from `public/`. Add the environment variables, then deploy. Do not add either secret to a file or commit.

Chat history remains in the current browser tab only and is not stored by the server. The shared password protects this single-user instance; it is not a multi-user account system.

