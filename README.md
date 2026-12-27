<p align="center">
  <img src="./public/favicon.svg" alt="Paste Image to Download" height="90" />
</p>

<h1 align="center">Paste Image to Download</h1>

<p align="center">
  A fast, privacy-first web app to paste, preview, rename, and convert clipboard images to PNG, JPG, or WebP — 100% locally in your browser.
</p>

<p align="center">
  Made by <a href="https://bilal-jee.vercel.app/">Bilal Naeem</a> &amp; <a href="https://github.com/AlejandroAkbal">Alejandro Akbal</a> ·
  <a href="https://github.com/bilal1211-sauce/paste-for-image-download">GitHub Repository</a>
</p>

---

## Features

- **Clipboard Paste & Click Capture** — Press `Ctrl + V` (or `Cmd + V`), click the paste zone, or drag & drop an image file.
- **Pre-Download Preview** — Inspect the captured image dimensions (`width × height`) and file size before saving.
- **Custom File Rename** — Edit the filename with automatic sanitization of invalid characters and `Enter` to download immediately.
- **Client-Side Format Conversion** — Export as **PNG**, **JPG** (with automatic white background for transparent images), or **WebP** using the HTML5 `<canvas>` API.
- **Bilingual Support** — Switch seamlessly between **English** and **Roman Urdu**.
- **Animated Dark / Light Theme** — Smooth circular origin-based theme transition.
- **100% Private** — Everything runs locally in your browser; nothing is ever uploaded.

## Usage

### Development

Install dependencies (recommended with `pnpm`):

```bash
pnpm install
pnpm dev
```

Or with npm:

```bash
npm run dev
```

Visit `http://localhost:3333`.

### Build

```bash
npm run build
```

### Test & Typecheck

```bash
npm run test:unit
npm run typecheck
```
