# Security Policy — My Little World

**Live Website:** https://mylittleworld1.vercel.app/
**Owner:** Teja Priyan (https://github.com/TejaPriyan)

## Reporting a Security Vulnerability

If you discover a security issue, XSS vector, CSP bypass, or unauthorized mirror/clone of **My Little World**, please report it responsibly instead of opening a public issue:

- **GitHub Security Advisories:** https://github.com/TejaPriyan/my-little-world/security/advisories/new
- **Security Contact File:** https://mylittleworld1.vercel.app/.well-known/security.txt

Please include steps to reproduce and any relevant URLs or headers. We aim to review and respond promptly.

## Implemented Protections

- Strict HTTP security headers via `vercel.json`:
  - `Content-Security-Policy` (restricting script, style, font, media, and `frame-ancestors 'none'`)
  - `Strict-Transport-Security` (HSTS with preload)
  - `X-Frame-Options: DENY` (anti-clickjacking & anti-iframe cloning)
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy` disabling sensitive browser sensors/APIs
  - `Cross-Origin-Opener-Policy` and `Cross-Origin-Resource-Policy`
- Direct HTTP access to `/src/*` and `/build.py` redirected away on Vercel.
- Text & Data Mining (TDM) and AI scraping opt-out via `robots.txt`, `ai.txt`, `/.well-known/tdmrep.json`, `TDM-Reservation: 1`, and `X-Robots-Tag: noai, noimageai`.
- All Rights Reserved proprietary copyright ([LICENSE](LICENSE)).
