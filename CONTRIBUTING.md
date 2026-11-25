# Contributing to NullInk

Contributions, PDF edge-case reports, and security audits are welcome.

## Development Workflow

```bash
npm install
npm run release:check
```

Before opening a pull request, please ensure:
1. `npm test` passes (all CSP, manifest, and PDF leak detection assertions pass).
2. `npm run lint:firefox` reports `0 errors`.
3. No external network requests, CDN scripts, analytics, or telemetry are introduced—`connect-src 'none'` must remain strictly enforced.
4. Any new PDF edge case includes a synthetic test PDF generated in code (never commit real personal documents).
