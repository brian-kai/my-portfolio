# Kevin Huang · portfolio

The personal site of Kai-Chun (Kevin) Huang: Next.js 16 (App Router), React 19 and Tailwind CSS 4.
Every page is rendered per request, because `proxy.ts` gives each one a fresh CSP nonce.

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # unit and property tests
npm run build && npm run test:e2e   # HTTP, content and browser suites
npm run bench      # benchmarks of the critical paths (after a build)
```

- [docs/TESTING.md](docs/TESTING.md): the test suites and the historical bugs each one covers.
- [docs/INVARIANTS.md](docs/INVARIANTS.md): the rules the code relies on, with their proofs.
- [docs/PERFORMANCE.md](docs/PERFORMANCE.md): benchmarks, profile, and the limit the per-request
  nonce puts on page speed.
