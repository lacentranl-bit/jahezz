---
paths:
  - "**/api/**"
  - "**/routes/**"
  - "**/controllers/**"
  - "**/handlers/**"
  - "**/endpoints/**"
---

# API code

- A handler never talks to the database. It calls the application layer, which opens the transaction and checks permission (BND-13).
- Declare authentication and authorisation on every endpoint, and check it on the server for the object being accessed (SEC-02).
- Take the user and the tenant from the session. Never trust an owner or tenant identifier sent by the client (SEC-12).
- Ask the one entitlement function before serving a gated feature. Hiding it in the UI is not a check (SEC-14).
- Every public endpoint is rate limited, and sensitive or expensive ones more strictly (SEC-13).
- Validate every input against a schema where it enters (SEC-04).
- Use the shared error envelope (RFC 9457 problem details unless a decision record says otherwise) with a stable error code. No stack traces or personal data in responses (BND-04).
- Every list has a server-enforced maximum page size and a deterministic order. A client that needs everything gets an export job (BND-06).
- A write the client may retry accepts an idempotency key (BND-05).
- Tier M and L, or assurance high: change the contract file in the same change as the handler (BND-03).
- Keep slow and third-party work off the request path. Queue it (BND-08).
- A response that depends on who is asking forbids shared caching. A new endpoint is not cacheable until the design says so (SCL-12).
- Believe a header about the original caller only when the entry point set it (SEC-15).
- Hand out a stored file only after a permission check, or through a link that expires within minutes. Check an upload's size and real type on the server (SEC-18).

Details and checks: `node scripts/guardrails.mjs list --checks --area BND,SEC`
