# freefab

Adds every free Quixel Megascans listing on [Fab](https://www.fab.com) to your library.

## Usage

1. Sign in to fab.com and add one free item to your library by hand, so Fab asks you to accept its license agreement once.
2. Open the browser console on any fab.com page and paste the contents of `claim.js`.
3. Check progress with `window.__fab`.

The script pages through the Megascans catalogue, skips listings you already own, and adds the free ones at about 90 per minute. When Fab answers `429 Too Many Requests` it waits and retries; Fab's cooldowns last about 10 minutes. It saves its position in `localStorage`, so pasting it again after a reload resumes where it stopped.

Keep the tab open and the computer awake until `window.__fab.done` is `true`.

## Progress fields

| Field | Meaning |
|---|---|
| `added` | Listings added in this run |
| `owned` | Listings skipped because you already own them |
| `failed` | Add requests Fab rejected |
| `skippedPaid` | Listings without a free offer |
| `pages` | Search pages processed (24 listings each) |
| `last` | Last retry or failure reason |
| `error` | Why the run stopped, if it stopped early |
