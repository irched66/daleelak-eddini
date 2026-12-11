# Security and administrator access

The current release is a static Progressive Web App. It does **not** yet provide a secure administrator account, server-side authorization, or protected content-management API.

Before enabling administration or accepting user-submitted content, deploy a trusted backend with:
- Authentication for named administrators (prefer MFA).
- Server-side role checks on every write endpoint; never rely on hidden buttons or client-side checks.
- Least-privilege roles and audit logs for administrative changes.
- Rate limiting, input validation, CSRF protection where applicable, and secure session handling.
- Private storage for backups and uploaded documents; no public document URLs.
- Secrets stored only in backend environment secrets, never in app.js or the public repository.

Visitors should remain read-only. Do not publish credentials, API keys, private audio, or personal data in this repository.
