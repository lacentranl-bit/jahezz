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
- Do not write your own sign-in, session, token or cryptographic code. Use the framework, a maintained library or the identity provider. Recognise an account from an identity provider by issuer and subject together, never by e-mail address (SEC-23).
- A session gets a new identifier at sign-in and at a change of privilege, expires by idle and absolute timeout, and ends on the server at sign-out (SEC-19).
- Sign-in, reset and registration answer the same for a known and an unknown account. Count failed attempts per account. Ask for the current credentials before a change of password, e-mail or second factor (SEC-22).
- Privileged accounts need a second factor. With assurance high every user does, at the latest before an action on the design's list of sensitive actions (SEC-20).
- Tier M and L, or assurance high: an action on the design's second-approval list is refused when the approver is the person who made the change (SEC-24).
- Where tokens are used: fix the allowed algorithms in the verifier, check issuer, audience and expiry, and check the current permission for anything that may have been withdrawn (SEC-21).
- Before a value from a cache, an index or a prediction is shown as final or acted on, confirm it with the module that owns it (DAT-19).
- Ask the one entitlement function before serving a gated feature. Hiding it in the UI is not a check (SEC-14).
- Every public endpoint is rate limited, and sensitive or expensive ones more strictly (SEC-13).
- Validate every input against a schema where it enters (SEC-04).
- Use the shared error envelope (RFC 9457 problem details unless a decision record says otherwise) with a stable error code. No stack traces or personal data in responses (BND-04).
- No name, e-mail address, password or session identifier in a URL path or query string. Use an opaque identifier (DAT-08).
- Every list has a server-enforced maximum page size and a deterministic order. A client that needs everything gets an export job (BND-06).
- A write the client may retry accepts an idempotency key (BND-05).
- Tier M and L, or assurance high: change the contract file in the same change as the handler (BND-03).
- Keep slow and third-party work off the request path. Queue it (BND-08).
- A response that depends on who is asking forbids shared caching. A new endpoint is not cacheable until the design says so (SCL-12).
- Believe a header about the original caller only when the entry point set it (SEC-15).
- Hand out a stored file only after a permission check, or through a link that expires within minutes. Check an upload's size and real type on the server (SEC-18).

Details and checks: `node scripts/guardrails.mjs list --checks --area BND,SEC`
