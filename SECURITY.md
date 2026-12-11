# Security and administrator access

The production Pages project now runs same-origin Pages Functions backed by Cloudflare D1. Visitors are read-only; no public endpoint creates accounts or edits content.

## Implemented
- First administrator bootstrap is available only while the administrator table is empty and requires the server-side `BOOTSTRAP_SECRET`.
- Passwords are hashed with PBKDF2-HMAC-SHA-256 (310,000 iterations) and a unique random salt.
- Sessions use random tokens stored only as SHA-256 hashes in D1; the browser receives an HttpOnly, Secure, SameSite=Strict cookie.
- Login attempts are limited to eight failed attempts per IP hash in a rolling 15-minute window.
- Administrative writes require a valid session, validate the content slug and field lengths, and create audit-log entries.
- Public archive reads only published content; content is rendered as text rather than injected HTML.
- D1 is bound to the Pages production and preview environments.

## Remaining hardening
- MFA and administrator recovery flow are not implemented.
- Add an operational alerting/retention policy for login attempts and audit logs.
- Review the implementation and test it on real mobile browsers before treating the site as a high-assurance publishing system.
- After the first administrator is created, remove the `BOOTSTRAP_SECRET` environment variable from Cloudflare Pages settings. The setup endpoint also refuses further setup once any administrator exists.

Never place passwords, session tokens, or bootstrap secrets in the repository. Visitors must not be given administrator credentials.
