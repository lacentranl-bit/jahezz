---
paths:
  - "**/*.{ts,tsx,js,jsx,mjs,py,cs,java,kt,go,rb,php}"
---

# Any source code

- Stay within the size limits in the project profile: function length, complexity, nesting, parameters, file length (COD-01).
- An exception is a disable comment on one line, member or file that names only the size rules, with a reason starting `framework shape:` or `long by nature:` (COD-02). Any other way to switch a rule off counts as a disable comment. A value inside a band the profile sets needs none (COD-01).
- Meet a limit by a better design, not a new shape: no function that only forwards, no object bundling unrelated parameters, no file cut in the middle of one job (COD-07).
- Never drop a caught error. Show it to the person who acted, or log it; returning a default or nothing drops it (COD-03).
- Validate required configuration at startup, and configuration or data that another system generates before use; keep the last good version when it fails (REL-09).
- Search for an existing piece before writing a new one, and reuse it (COD-09).
- Write a business rule once and import it (COD-06). Add nothing before it is needed (COD-08).
- Do not weaken a limit, a lint rule or its configuration to make a change pass (GOV-05).

Details and checks: `node scripts/guardrails.mjs list --checks --area COD`
