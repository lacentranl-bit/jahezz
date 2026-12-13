---
paths:
  - "**/*.{test,spec}.*"
  - "**/tests/**"
  - "**/e2e/**"
---

# Test code

- Assert outcomes a user or caller can observe, not implementation details (DLV-03).
- A bug fix starts with a test that fails for the bug (DLV-03).
- A test that enforces a hard guardrail mentions the rule ID in its name or a comment, for example `BND-05 repeat with same key creates one record` (DLV-10).
- Never weaken, skip or delete a failing test to get a pass. Fix the code, or raise it with the person (DLV-01).
- No real personal data and no real secrets in fixtures (SEC-01, DAT-08).
- Keep end-to-end tests few: one per critical journey (DLV-08).

Details: `node scripts/guardrails.mjs list --checks --type hard`
