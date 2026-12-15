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
- Rule: Tenant scoping is applied in one place in the data layer, so a handler cannot forget it. Prefer a mechanism that cannot be faked: a tenant-scoped handle (a transaction or repository) that only one module can create, with a lint rule against forging it. Use two barriers: database row-level security, and the tenant column named in every statement, because migrations, seeds and owner-role jobs bypass row-level security. Background jobs, exports, caches and search indexes carry the tenant as well. The tenant that row-level security reads is set for one transaction only, so a pooled connection never carries it into the next request, and the application connects as a role that neither owns the tables nor may bypass the policies. The tenant is part of every unique constraint and of every foreign key between tenant-owned tables, so a row cannot point at another tenant's row.
- Check: Test creates two tenants and proves that no read, write, search or export for one returns data of the other. A scan or lint rule fails on a data function that reaches a tenant-owned table without the scoped handle or without the tenant column. Where a connection pool is used, a test serves two tenants one after the other on a single connection and finds nothing of the first in the second.
- Why: A cross-tenant leak ends customer trust and is a reportable data breach. A tenant left behind on a pooled connection, and a database role that the policies do not bind, are the two ways row-level security is known to fail open (guide: tenant-isolation).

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
- Rule: A dependency scan runs on every change. A known critical or high vulnerability with an available fix blocks the merge. Dependencies are pinned through a lock file. The language runtime, the framework, the database and the base image are dependencies too: each runs a version its maker still supports, the date that support ends is written down, and the upgrade is planned before it.
- Check: Dependency scan stage in the pipeline. Reviewer finds the end-of-support date of the runtime, the framework and the database.
- Why: Most of a product's code is other people's code, and a version nobody maintains gets no fix when the next flaw is found (guide: dependency-updates).

### SEC-06 Least privilege
- Tiers: M L
- Assurance: high
- Stage: design
- Type: soft (review)
- Rule: Each service account, database user and API token has only the permissions its job needs. The application does not connect to the database as owner or admin. Tokens are scoped and expire. The operator's own staff have no standing access to customers' data: access to one customer's data is asked for with a reason, limited to what the task needs, ends by itself, and is written to the audit trail (OBS-07).
- Check: Reviewer checks the permissions requested in the design and in infrastructure code, and finds how staff access to a customer's data is requested, limited in time and recorded.
- Why: Privilege limits how far a single mistake or breach can reach. A support account that can open every customer is the largest privilege most products have (guide: staff-access).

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
- Rule: Session cookies are HttpOnly, Secure and SameSite. No session identifier or token is kept in the browser's local or session storage, where any script on the page can read it. A Content Security Policy is set. State-changing requests are protected against cross-site request forgery.
- Check: Test inspects response headers and cookie attributes on a representative page, and finds no token in the browser's storage after sign-in.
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

### SEC-19 A session is unguessable, renewed, limited in time and ended on the server
- Tiers: S M L
- Stage: design, code
- Type: hard (test)
- Rule: A session identifier comes from a cryptographically secure random generator, with at least 64 bits of entropy, and at least 128 bits long when the application generates it itself. It is replaced at sign-in and at every change of privilege, and the old one stops working. A session ends after the idle timeout and after the absolute timeout in the profile, both enforced on the server. Sign-out, a password change and a revocation by an administrator end the session on the server, not only in the browser.
- Check: Test signs in and asserts a new identifier; signs out and asserts the old identifier is refused; replays an identifier after the idle timeout and expects a refusal.
- Why: An identifier that survives sign-in can be planted by an attacker beforehand, and one that never expires stays useful long after it is stolen (guide: session-lifecycle).

### SEC-20 Privileged accounts sign in with a second factor
- Tiers: S M L
- Stage: design, code
- Type: hard (test)
- Rule: Administrators, support staff who can see customer data, and anyone who can change permissions, billing or security settings sign in with a second factor. When assurance is high, every user does, at sign-in or at the latest before a sensitive action. The design lists the actions that count as sensitive: at the least a change of password, e-mail address or second factor, and whatever else the product decides, such as an export, a payment or a view of especially sensitive data. A text message is never the only factor offered, a phishing-resistant factor (a passkey or a security key) is offered where the platform supports it, and the recovery from a lost factor is not a way around it. Where sign-in is delegated to an identity provider, this is set and verified there.
- Check: Test signs in to a privileged account with a password alone and expects no privileged session. Reviewer finds the recovery path and the list of sensitive actions in the design.
- Why: A password alone is the weakest point of most products. A regulator named missing multi-factor authentication among the failures behind a breach of 25 million people's data (guide: multi-factor).

### SEC-21 A self-contained token is verified strictly and trusted briefly
- Tiers: L
- Component: token
- Stage: design, code
- Type: hard (test)
- Rule: Where the product issues or accepts self-contained tokens (such as JWT): the verifier allows a fixed list of algorithms and never takes the algorithm from the token itself; a service that only verifies holds a public key, never a key that can sign; issuer, audience and expiry are checked on every request; the lifetime is minutes, and a longer session uses a refresh token that is replaced at each use; the payload holds no secret, because anyone holding the token can read it; and an action that depends on a permission that may have been withdrawn checks the current state, not the copy in the token.
- Check: Test presents a token with no signature, with a changed algorithm, with the wrong audience and after its expiry, and expects a refusal each time.
- Why: A token cannot be taken back before it expires, and the published attacks on tokens start from a verifier that believes what the token says about itself (guide: token-verification).

### SEC-22 Sign-in gives nothing away and resists guessing
- Tiers: S M L
- Stage: design, code
- Type: hard (test)
- Rule: Sign-in, password reset and registration answer the same way whether or not the account exists. Failed attempts are counted per account, not only per address, and are slowed or locked after the limit in the profile. Changing a password, an e-mail address or a second factor asks for the current credentials again. Passwords of at least 64 characters are accepted, with no rules on their composition; the minimum length is 8 with a second factor and 15 without; known breached passwords are refused. Where sign-in is delegated to an identity provider, these are settings of that provider and are verified there.
- Check: Test compares the answers for an existing and a non-existing account at sign-in and at reset; exceeds the limit of failed attempts and expects a delay or a lock; changes the e-mail address without the current password and expects a refusal.
- Why: An answer that differs for a known account tells an attacker which accounts exist, and a limit per address does nothing against attempts spread over many addresses (guide: login-hardening).

### SEC-23 Sign-in is not home-made
- Tiers: S M L
- Stage: design
- Type: soft (review)
- Rule: Sign-in, session handling, password storage and token verification use the framework's own mechanism, a maintained library, or an identity provider through a standard protocol (OpenID Connect, OAuth 2.0, SAML, passkeys). The product does not implement its own session scheme, token format or cryptography. The choice is a recorded decision (GOV-02). An account that comes from an identity provider is recognised by the provider's issuer and subject identifier together, never by an e-mail address or a user name, which can change and be given to someone else. Two accounts are not joined because an e-mail address matches, unless the provider states that it verified the address.
- Check: Reviewer finds the library or provider named in the design, no custom cryptographic or token code in the change, and the issuer and subject as the key of an external account.
- Why: The mistakes in this area are well known and already fixed in the maintained libraries. Teaching material reviewed for the guide got signing, encryption and token storage wrong, and applications that recognised users by the e-mail address in a token could be taken over by anyone who set that address at the provider (guide: sign-in).

### SEC-24 An action with legal or financial weight needs a second person, or a reason why not
- Tiers: M L
- Assurance: high
- Stage: design
- Type: soft (review)
- Rule: The design lists the actions inside the product whose mistake or misuse would cost money, rights or trust: publishing rules or prices that decide outcomes, granting a privileged role, a large payment or refund, an export or a deletion in bulk. For each it says whether a second person must approve before it takes effect, and where the answer is no, why. Where approval is required the product enforces it: the approver is not the person who made the change, the approval is tied to exactly what was submitted, and both are written to the audit trail (OBS-07).
- Check: Reviewer finds the list and the answer for each action. Where approval is required, a test submits and approves a change as the same person and expects refusal.
- Why: One mistaken or stolen account should not be enough for the actions that hurt most. A security verification standard asks for approval by more than one user for high-value flows, and delivery research finds review by a peer effective where approval by an outside board is not (guide: second-approval).
