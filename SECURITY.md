# TECH 07 — administrator security review

Review date: 2026-12-07. Scope: Next.js App Router, MongoDB, ImageKit, administrative UI, server actions and private route handlers. This is a source-code/dependency review with targeted tests, not an independent penetration test, ASVS verification or an OWASP certification.

References: [OWASP Top 10:2025](https://top10.owasp.org/2025/), [Authentication](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html), [Password Storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html), [Session Management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html).

| Category | Implemented controls | Remaining verification / work |
|---|---|---|
| A01 Broken Access Control | Role and session checked server-side on every protected page, mutation, CSV export and private photo endpoint; same-origin allowlist; private records have no public read route; signed repair photos expire after two minutes. | Authenticated IDOR, tampered server actions; verify direct unsigned ImageKit URL denial and disabled-admin behavior in staging. |
| A02 Security Misconfiguration | Admin nonce CSP, frame denial, no-store, no-referrer, no public indexing, HSTS on Vercel, secure production cookies, no local image optimizer IPs or remote redirects. | Configure exact HTTPS SITE_URL, Vercel system variables, least privilege MongoDB account; browser-test CSP hydration and all workflows. |
| A03 Software Supply Chain Failures | Patched sharp from 0.34.5 to 0.35.6; lockfile + npm ci; npm security audit. | Enable Dependabot/CI scans; review package provenance and new advisories continuously. |
| A04 Cryptographic Failures | Versioned salted scrypt N=32768, r=8, p=3; constant-time verification; legacy migration on successful login; 256-bit random tokens stored as SHA-256 digests. | Atlas TLS/encryption at rest and backups are deployment controls. No verification of production configuration. |
| A05 Injection | Zod typed allowlists; fixed Mongo query operators; escaped search regex; React escaping; CSV formula protection; image signatures, bounded decode, re-encode and URL validation; strict admin script CSP. | Test authenticated stored XSS and malicious requests against staging; test spreadsheet clients. |
| A06 Insecure Design | Private-by-default admin; no public registration; bounded imports, uploads and exports; throttling; validation; revision checks for products and repairs. | Threat model, MFA, retention policy, abuse protection and disaster recovery exercises. |
| A07 Authentication Failures | Login throttle by trusted Vercel IP and account, generic failures, 15-character minimum new passwords, secure cookie with host prefix in HTTPS production, 30-minute idle and 8-hour absolute expiry, password change invalidates all sessions. | Add MFA/passkeys, breached-password screening and secure recovery procedure; validate logout/expiry/session rotation using staging. |
| A08 Software or Data Integrity Failures | Server-side validation, database unique indexes, atomic revision guards, authenticated edits, credential-bound sessions, package lockfile. | Test partial failures and concurrency, restrict deployment access, enforce branch protection, sign/review releases, backup and restore verification. |
| A09 Security Logging and Alerting Failures | Admin Activity log includes success/failure sign-ins, password changes, sign-out, catalogue export and private photo access; server logs denied access, rejected origin, throttling and errors without tokens/passwords. | Configure alert destinations, incident playbook and protected retention; database audit writes are best effort, not tamper-evident. |
| A10 Mishandling of Exceptional Conditions | Fail-closed auth and origin checks, generic admin error boundary, controlled private route errors, request/time/size limits, bounded export and safe input error handling. | Fault injection for database and ImageKit outage, load tests, reliable cleanup and operational monitoring. |

## Production launch gates

- Configure only server-side MongoDB and ImageKit credentials in Vercel; rotate any exposed secrets. Set SITE_URL to the exact HTTPS origin. Use distinct preview/staging and production databases.
- Run npm ci, npm run migrate, npm run seed and npm run admin:create against the intended database. Remove onboarding credentials after creating the administrator. Require unique passwords (15 characters or more); existing accounts may retain their old password until changed. Existing sessions are deliberately invalidated by the hardening deployment.
- Run npm run lint, npm run typecheck, npm test, npm run security:audit, npm run build and npm run test:security-http. The HTTP test uses an isolated unconfigured database state and verifies access denial, security headers and nonce placement; it does not prove authenticated operations.
- Run tests/storefront.mjs with the disposable seeded database, matching SITE_URL, QA_ADMIN_EMAIL and QA_ADMIN_PASSWORD, and a functional Playwright Chromium runtime. The test changes/restores the disposable account password; never run it against production.
- Verify private ImageKit files cannot be accessed unsigned, TLS, least privilege database role, backup/restore, Vercel rate limiting/WAF and alerting. Outside Vercel, untrusted forwarded IP headers are ignored and IP-scoped rate limits use a shared fallback bucket; deploy behind trusted perimeter rate limiting.
- Confirm privacy policy, customer-record retention/deletion process and incident contact with the shop owner. Enforce MFA on GitHub, Vercel, MongoDB and ImageKit accounts. App-level MFA and breached-password screening remain open.
- Treat OWASP as an ongoing risk management baseline, not a pass/fail certification. Complete authenticated staging testing and independent review before handling real customer data.

## Report vulnerabilities

Do not post customer information, secrets, passwords, or exploit details in public issues. Use the repository owner's private contact or GitHub private vulnerability reporting if enabled.
