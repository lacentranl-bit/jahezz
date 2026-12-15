---
paths:
  - "**/Dockerfile*"
  - "**/docker-compose*.{yml,yaml}"
  - "**/*.tf"
  - ".github/workflows/**"
  - "**/infra/**"
  - "**/deploy/**"
---

# Infrastructure and pipeline code

- Stay under the tier's architecture ceiling. New infrastructure components need a decision record (SCL-03, CST-06).
- No secrets in files, private repositories included. Reference the secret store or environment (SEC-01).
- The agent's environment holds no production credentials (DLV-09).
- Personal data stays in the regions in the profile (DAT-10).
- TLS on every connection. Encrypt storage that holds personal data. Hash passwords with Argon2id at OWASP's minimum settings (SEC-09).
- The application is reached only through its entry point. Expose no application port to the internet (SEC-15).
- File storage is private: no public listing, no address that works without a check (SEC-18).
- A delivery network caches only the paths the design lists, never a response behind the login (SCL-12).
- Tier L, or assurance high: outbound traffic is denied by default and leaves through one exit with a destination list (SEC-17).
- Each environment has its cost ceiling and budget alerts (CST-01). Tier M and L: tag owner, environment and product (CST-03).
- Releases can be rolled back in one step (REL-06).
- Backups live in a separate account or location, cannot be deleted during their retention, and include stored files. The keys needed to read a restore are kept recoverable, apart from the backup (REL-12).
- The runtime, the framework, the database and the base image run versions that are still supported (SEC-05).
- Other environments run on made-up data, never on a copy of production (DAT-21).
- Tier M and L, or assurance high: no standing staff access to customers' data. Access is requested with a reason, ends by itself and is recorded (SEC-06).
- Tier M and L: automatic scaling has a minimum, a maximum inside the cost ceiling and the database's connection limit, and an alert at the maximum (SCL-17).
- Do not remove or weaken a pipeline check (DLV-01).

Details and checks: `node scripts/guardrails.mjs list --checks --stage release`
