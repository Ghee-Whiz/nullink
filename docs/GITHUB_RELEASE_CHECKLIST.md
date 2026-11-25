# Public GitHub & Cloudflare Pages Release Checklist

## 1. Push Clean Repo to GitHub

```bash
git init -b main
git add .
git commit -m "Initial public release: NullInk v0.1.0 + PDF Leak Checker + Firefox Add-on"
git remote add origin https://github.com/<your-username>/nullink.git
git push -u origin main
```

Optional: if you have the original unminified TypeScript/Vite `src/` directory for the main redactor locally, copy it into `src/` before pushing so developers and Firefox AMO reviewers can build both the main redactor and the Leak Checker from source.

## 2. Create GitHub Release `v0.1.0`

Attach:
- `dist/nullink-firefox-v0.1.0.zip` (Firefox Add-on)
- Zipped `extensions/chrome-edge/` (Chrome/Edge unpacked bundle)

## 3. Deploy Updated `web-app/` to Cloudflare Pages

Deploy the `web-app/` directory to your Cloudflare Pages project (`nullink-pdf.pages.dev`). This publishes:
- `https://nullink-pdf.pages.dev/` (Redactor with bottom-right link to the Leak Checker)
- `https://nullink-pdf.pages.dev/leak-checker.html` (Standalone "Test Any PDF for Hidden Text Leaks" checker)
- `https://nullink-pdf.pages.dev/privacy.html`
