# 05 Security (SEC)

Read when: the change touches authentication, authorisation, input handling, secrets, tenants, uploads and stored files, the entry point, outbound calls or dependencies.
Further reading: https://www.systemdesigner.net/fundamentals/advanced-web-security · https://www.systemdesigner.net/fundamentals/zero-trust-mesh-architecture · https://www.systemdesigner.net/fundamentals/red-teaming-fundamentals

### SEC-01 No secrets in the repository or in logs
- Tiers: S M L
- Stage: code
- Type: hard (hook)
- Rule: Secrets live in the environment or a secret store. They are never written to source files, test fixtures, logs or chat, and a private repository counts as no exception. The agent does not read or write `.env` files, key files or the `secrets` folder.
- Check: Permission rules and the pre-tool hook block access to secret paths. A secret scan in the pipeline is the backstop.
- Why: A leaked credential is the cheapest attack there is, and git history keeps it forever. One breach began with a key in a private repository reached through reused passwords, and internal repositories are about six times more likely than public ones to hold a secret (guide: secrets).

### SEC-02 Deny by default
- Tiers: S M L
- Stage: design, code
- Type: hard (test)
- Rule: Every endpoint declares its authentication and authorisation requirement explicitly, in the API contract where there is one. An endpoint with no declaration is rejected. One check reads that declaration, on the server, for every request and for the object being accessed. Roles and permissions come from one matrix that the API and the user interface both read.
- Check: Two tests. One enumerates all routes and fails on any without a valid access declaration. The other calls every protected route as the least-privileged role, with otherwise valid input so that validation cannot hide a missing check, and expects a refusal.
- Why: Forgotten checks on one endpoint are the most common serious web vulnerability.

### SEC-03 Tenants are isolated in the data layer
- Tiers: S M L
- Applies-if: multi-tenant
- Stage: design, code
- Type: hard (test)
- Rule: Tenant scoping is applied in one place in the data layer, so a handler cannot forget it. Prefer a mechanism that cannot be faked: a tenant-scoped handle (a transaction or repository) that only one module can create, with a lint rule against forging it. Use two barriers: database row-level security, and the tenant column named in every statement, because migrations, seeds and owner-role jobs bypass row-level security. Background jobs, exports, caches and search indexes carry the tenant as well.
- Check: Test creates two tenants and proves that no read, write, search or export for one returns data of the other. A scan or lint rule fails on a data function that reaches a tenant-owned table without the scoped handle or without the tenant column.
- Why: A cross-tenant leak ends customer trust and is a reportable data breach.

### SEC-04 Validate at the boundary, parameterise every query
- Tiers: S M L
- Stage: code
- Type: hard (pipeline)
- Rule: All external input is validated against a schema where it enters the system. Database queries are parameterised. Output is encoded for its context. No dynamic code execution on input.
- Check: Static analysis in the pipeline with injection rules enabled and no suppressed findings.
- Why: Injection is old, well understood and still common.

### SEC-05 Dependencies are scanned
- Tiers: S M L
- Stage: release
- Type: hard (pipeline)
- Rule: A dependency scan runs on every change. A known critical or high vulnerability with an available fix blocks the merge. Dependencies are pinned through a lock file.
- Check: Dependency scan stage in the pipeline.
- Why: Most of a product's code is other people's code.

### SEC-06 Least privilege
- Tiers: M L
- Assurance: high
- Stage: design
- Type: soft (review)
- Rule: Each service account, database user and API token has only the permissions its job needs. The application does not connect to the database as owner or admin. Tokens are scoped and expire.
- Check: Reviewer checks the permissions requested in the design and in infrastructure code.
- Why: Privilege limits how far a single mistake or breach can reach.

### SEC-07 Threat model for sensitive features
- Tiers: M L
- Assurance: high
- Stage: design
- Type: soft (review)
- Rule: A feature that touches login, money, personal data, file upload or an admin function includes a short threat model in its design: what an attacker wants, how they would try, and what stops them.
- Check: Reviewer finds the threat model section in the design doc.
- Why: Ten minutes of thinking like an attacker at design time is cheaper than any later fix.

### SEC-08 No implicit trust between services
- Tiers: L
- Stage: design
- Type: soft (review)
- Rule: Internal calls are authenticated and authorised like external ones. Network position grants nothing.
- Check: Reviewer checks that each internal call carries an identity and is checked.
- Why: Once one component is compromised, implicit trust hands over the rest.

### SEC-09 Encrypted in transit, and at rest for sensitive data
- Tiers: S M L
- Stage: design, release
- Type: hard (pipeline)
- Rule: TLS on every connection, including internal ones and the database. Personal and sensitive data is encrypted at rest. Passwords are hashed, never encrypted or stored plain: Argon2id first (at least 19 MiB memory, 2 iterations, parallelism 1), scrypt where Argon2id is not available, bcrypt only in legacy systems (work factor at least 10), PBKDF2 with HMAC-SHA-256 and at least 600,000 iterations where FIPS-140 is required. Each password has its own salt.
- Check: Infrastructure configuration check in the pipeline rejects plain-text listeners and unencrypted storage. A test reads a stored password record and checks the algorithm and its parameters.
- Why: Baseline expectation of every customer and regulator. The minimum settings are OWASP's and change over time (guide: encryption-and-passwords).

### SEC-10 Browser protections are on
- Tiers: S M L
- Applies-if: ui
- Stage: code
- Type: hard (test)
- Rule: Session cookies are HttpOnly, Secure and SameSite. A Content Security Policy is set. State-changing requests are protected against cross-site request forgery.
- Check: Test inspects response headers and cookie attributes on a representative page.
- Why: These headers remove whole classes of attack for a few lines of configuration.

### SEC-11 Independent security test before going public
- Tiers: M L
- Assurance: high
- Stage: release
- Type: soft (review)
- Rule: A penetration test by someone who did not build the system happens before the first public release and after major changes to authentication or tenancy. Findings are tracked to closure.
- Check: Release checklist links the test report and the status of findings.
- Why: Builders test what they thought of. An outsider tests what they did not.

### SEC-12 Identity comes from the session, never from the request
- Tiers: S M L
- Stage: design, code
- Type: hard (test)
- Rule: The acting user, and the tenant where there is one, are taken on the server from the authenticated session. An owner, user or tenant identifier sent in a body, path, query or header is never trusted to decide whose data is read or written.
- Check: Test sends requests carrying another owner's identifier and expects them to be refused or to act only on the caller's own data.
- Why: Trusting an identifier the client sends is the usual way data leaks from one customer to another.

### SEC-13 Public endpoints are rate limited
- Tiers: S M L
- Stage: design, code
- Type: hard (test)
- Rule: Every endpoint reachable from outside has a rate limit per caller. Login, password reset, sign-up and anything expensive (search, export, a model call) have stricter ones. The limit is enforced at one entry point in front of the application.
- Check: Test exceeds the limit on a normal and on a sensitive endpoint and expects a "too many requests" response.
- Why: Without limits, one script can guess passwords, run up a bill or slow the product for everyone.

### SEC-14 Entitlements are checked on the server, in one place
- Tiers: S M L
- Applies-if: entitlements
- Stage: design, code
- Type: hard (test)
- Rule: What a customer may use (a feature, a module, a plan limit) is decided by one server-side function that every endpoint and job asks, reading one list that the user interface reads too. Hiding a button is not a check. New entitlements are off by default, and every change to one is written to the audit trail.
- Check: Test calls each gated endpoint with the entitlement off and expects a refusal, then with it on and expects success.
- Why: A hidden feature behind an open endpoint is a feature given away, and scattered checks are the ones that get forgotten.

### SEC-15 One way in, and only it is believed about the caller
- Tiers: S M L
- Stage: design, code
- Type: hard (test)
- Rule: The application is reachable from outside only through its entry point (a load balancer, a reverse proxy or the platform's router), never on its own port. Encryption, request size limits and timeouts are set there. Headers that describe the original caller (its address, protocol or host) are accepted only from that entry point and ignored from anyone else, so that rate limits (SEC-13) and the audit trail (OBS-07) see the real caller.
- Check: Test sends a request with a forged caller-address header and asserts that the rate limit and the log use the real address. The deployment definition exposes no application port to the internet.
- Why: An application that believes any forwarded header lets a caller pick a new address for every request, which defeats rate limiting and falsifies the audit trail.

### SEC-16 The server fetches only from destinations it can vouch for
- Tiers: S M L
- Stage: design, code
- Type: hard (test)
- Rule: When the server calls an address that a user or another system supplied (a webhook, an import from a link, a preview, a callback), it resolves the address first and refuses private, loopback, link-local and cloud-metadata addresses. It follows a redirect only through the same check, and limits the size and the time of the response. Addresses the product itself needs are a fixed list in configuration.
- Check: Test submits an internal address, and a public address that redirects to an internal one, and expects both to be refused.
- Why: A server that fetches any address on request is a way into the internal network and to the cloud account's credentials.

### SEC-17 Outbound traffic leaves through one controlled exit
- Tiers: L
- Component: outbound-gateway
- Assurance: high
- Stage: design, release
- Type: soft (review)
- Rule: A component cannot open a connection to an arbitrary destination. Outbound traffic is denied by default and leaves through one exit (a forward proxy, an egress gateway or network rules) that allows a list of named destinations and logs what passes. A new destination is a reviewed change to that list.
- Check: Reviewer finds the default-deny outbound rule and the destination list in the infrastructure definition.
- Why: When a component is compromised, an open road out is how the data leaves and how the attacker's tools come in.

### SEC-18 Stored files are private, and uploads are checked on the server
- Tiers: S M L
- Stage: design, code
- Type: hard (test)
- Rule: Files that users upload or the product generates are kept in private storage: no public listing, and no address that works without a permission check. A file is handed out by the application after that check, or through a link that expires within minutes. An upload is checked on the server for its size and its real type, stored under a generated name, and never executed or served as a page from the application's own address. A multi-tenant product keeps the tenant in the storage path and in the check. With assurance high, an upload is scanned before another user can open it.
- Check: Test requests a stored file without permission, as another tenant, and with an expired link, and expects a refusal each time. Test uploads a file that is too large and a file whose content does not match its name, and expects both to be refused.
- Why: A storage location readable by anyone who has the address is the most common way customer documents end up public.
