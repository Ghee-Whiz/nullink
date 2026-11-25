# Security Policy & Threat Model

## Technical Guarantees

- **Zero Network Exfiltration (`connect-src 'none'`):** Every HTML entry point (`index.html`, `leak-checker.html`) and browser extension manifest enforces `Content-Security-Policy: connect-src 'none'`. You can verify this in your browser's DevTools Network tab or by turning Wi-Fi off before opening a PDF.
- **Zero Browser Permissions:** Both the Chrome/Edge and Firefox Manifest V3 extensions declare `"permissions": []` and have no host permissions, content scripts, or access to any other browser tabs.
- **Destructive Pixel Redaction:** Redacted pages are rasterized onto high-DPI canvases with opaque boxes painted directly into the pixels before rebuilding a fresh PDF, eliminating underlying text layers.

## Limitations & User Responsibility

- Automated PII scanning (regex + Luhn) is a convenience aid and cannot catch every sensitive term, handwritten note, or OCR-embedded image. Always review pages visually before sharing sensitive legal, medical, or financial documents.
- The Leak Checker inspects selectable text layers, Info-dict metadata, XMP streams, AcroForm fields, and annotations. It does not run OCR on rasterized images.

## Reporting a Vulnerability

If you discover a PDF parsing quirk, redaction bypass, or CSP regression, please open a private security advisory on GitHub or email the maintainer with a minimal non-sensitive reproduction PDF.
