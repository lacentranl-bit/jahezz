# Decisions: security

### tenant-isolation: How strongly to separate customers
- Signs: the product serves more than one customer organisation.
- Try first: shared infrastructure with the tenant on every row and enforced in the data layer.
- Options:
  - **Everything shared**: lowest cost and one system to maintain. The risks are data leaking between tenants, one tenant's load slowing the others, and an update that affects every customer at once [azure-tenancy].
  - **Row-level security as the second barrier**: superusers, roles allowed to bypass it and, unless the table is told otherwise, the table's owner are not bound by the policies. A tenant kept in a session variable may not be compatible with a connection pool that shares sessions, so the pooling must be tested [aws-rls]. This package's conclusion: the application connects as a role that does not own the tables, and sets the tenant for one transaction at a time.
  - **The tenant in the keys**: Citus's guide for multi-tenant schemas makes primary and foreign keys composite by adding the tenant column, and notes that uniqueness per tenant is what such an application needs anyway [citus-tenant-keys]. Citus asks for this so that it can distribute the data. This package takes it for isolation: a foreign key that includes the tenant cannot point at another tenant's row.
  - **Shared application, separate database per tenant**: limits the effect of one tenant on the others' data, but each tenant's database must be deployed and managed automatically [azure-tenancy].
  - **Mixed**: most tenants shared, some dedicated, often for a premium price or a region [azure-tenancy].
  - **Dedicated per tenant**: strongest isolation and gradual rollouts, at low cost efficiency and heavy maintenance. It requires strong automation [azure-tenancy] [azure-stamps].
- Not when: dedicated deployments are not suitable when "your solution is simple and doesn't need to scale to a high degree" [azure-stamps].
- By scale: many customers push toward shared; a few customers, or high isolation or compliance needs, push toward dedicated [azure-tenancy]. S and M shared. L mixed.
- Evidence: [azure-tenancy] [azure-stamps] [notion-sharding] [aws-rls] [citus-tenant-keys]
- Strength: reference guidance. Setting the tenant per transaction, and using the tenant in the keys for isolation and not only for distribution, are this package's conclusions from that guidance. Notion's choice of the workspace as its shard key shows why the tenant belongs on every row from the first day [notion-sharding].
- Rules: SEC-03, DAT-12, SEC-12

### file-uploads: Accepting and serving files
- Signs: users upload files, or the product generates files for download.
- Try first: the full list of upload controls. It is short: allow only the needed extensions, validate the type without trusting the declared one, give the file a generated name, limit its size, let only authorised users upload, store it away from the application's web root, and scan it where possible [owasp-upload].
- Options:
  - **Through the application**: fits when the application must process the data before it is stored or sent [azure-valet-key].
  - **A time-limited, narrowly scoped link straight to storage**: fits when clients "regularly upload or download data, particularly where there's a large volume or when each operation involves large files". Keep the validity short and the scope to the one file [azure-valet-key].
- Not when: a public storage location is never the fast option.
- By scale: every scale.
- Course options [sd-object-storage]:
  - **Presigned link**: grants one method on one object for a short time; bind the content limits where the store supports it.
  - **Versioning**: recovers from a bad overwrite or delete; kept versions multiply the stored volume.
  - **Storage tiers and lifecycle rules**: move ageing files to cheaper tiers; retrieval then costs money and time, and early deletion can be charged.
  - **Immutable retention**: blocks changes for a declared period, including changes you may legitimately need.
- Evidence: [owasp-upload] [azure-valet-key]
- Strength: reference guidance from a security body and a vendor.
- Component: file-storage
- Rules: SEC-18, DAT-16

### outbound-requests: The server fetches an address
- Signs: a feature makes the server call an address that came from a user or another system: a webhook, an import by link, a preview.
- Try first: ask whether the feature can work from a fixed list of destinations.
- Options:
  - **Known destinations only**: an allow-list. Validate the host, build the request yourself, and restrict the network so only those systems can be reached [owasp-ssrf].
  - **Any external destination**: block private, loopback and link-local ranges, confirm the name resolves only to public addresses and connect to the address you validated, and do not follow redirects [owasp-ssrf].
- Not when: a block-list alone is easy to bypass and is a last resort [owasp-ssrf].
- By scale: every scale.
- Evidence: [owasp-ssrf] [capitalone]
- Strength: reference guidance and a major incident.
- Rules: SEC-16, SEC-17

### shared-cache-privacy: Private pages and shared caches
- Signs: anything sits between the application and the browser that stores responses: a delivery network, a proxy cache.
- Try first: mark every response behind the login as private or not to be stored. A cache then leaves it alone by default [cloudflare-wcd].
- Options:
  - **Strict paths at the origin**: never answer a made-up path with the content of its parent page; return not found [cloudflare-wcd].
  - **Cache by explicit list**: only the paths the design names. A "cache everything" setting overrides the headers [cloudflare-wcd].
- Not when: never rely on the file extension in the address to decide what is public.
- By scale: every scale.
- Evidence: [cloudflare-wcd]
- Strength: a documented attack technique.
- Rules: SCL-12, SEC-15

### sign-in: How users and services prove who they are
- Signs: the product has users who log in, or services that call each other.
- Try first: the framework's own server-side session in an HttpOnly, Secure, SameSite cookie, or an identity provider through a standard protocol. Not a scheme of your own [owasp-authentication] [owasp-session].
- Options:
  - **Server-side session**: the server looks up who is asking on every request, so it can end a session at once [owasp-session] [video-auth].
  - **Self-contained token (JWT)**: for independently operated services that need portable claims. It stays usable until it expires unless every verifier checks its state, which adds a network dependency [sd-jwt] [video-auth]. See token-verification.
  - **An identity provider**: OpenID Connect for consumer and mobile sign-in and single sign-on, on top of OAuth 2.0; SAML for enterprises with an existing directory and for business-to-business; Kerberos and LDAP inside a corporate network [medium-auth].
  - **OAuth flow by kind of client**: authorisation code with PKCE for a server-rendered web application, a single-page application and a native application; client credentials for one service acting as itself. The implicit and password grants are rejected for new designs [sd-oauth2].
  - **Certificates on both sides** for one system calling another [medium-auth]. See service-trust.
  - **Which value identifies a user who comes from an identity provider**: OpenID Connect says the subject and the issuer together are the only claims that can be relied on as a stable, unique identifier, and that the e-mail address, the telephone number and the preferred user name must not be used as one [oidc-core]. Applications that recognised users by the e-mail claim of one large provider could be taken over by anyone who set a victim's address on an account of their own; researchers found this in 2023, and a later study still found it in about one in eleven of the applications it tested [noauth].
  - **Where a browser keeps a session or a token**: an HttpOnly cookie, or a backend that holds the token for the browser [owasp-session] [sd-oauth2].
  - **Before moving away from a session for load**: one read of the session per request is the price of ending a session at once. Measure it first; a lookup by key is cheap, and a cache in front of it is a smaller step than a change of sign-in model. This is this package's conclusion from SCL-01.
- Not when: a token or session identifier in the browser's local or session storage. "Do not store session identifiers in local storage as the data is always accessible by JavaScript" [owasp-html5] [owasp-session]. Teaching material that recommends local storage to avoid forged requests trades that risk for theft of the token by any script on the page [video-auth]. And: "Choose JWT only when a defined protocol profile requires portable claims across trust boundaries" [sd-jwt].
- By scale: S and M a session, or the standard flow of the identity provider in use. L per trust boundary.
- Evidence: [owasp-session] [owasp-html5] [owasp-authentication] [owasp-top10] [owasp-api-top10] [oidc-core] [noauth] [sd-jwt] [sd-oauth2] [medium-auth] [video-auth]
- Strength: reference guidance from a standard body for the default and for what not to do; the protocol's own specification and a published vulnerability for the identifying claim; course material for the list of protocols and flows.
- Rules: SEC-12, SEC-10, SEC-15, SEC-23

### authorisation: Who may do what
- Signs: any endpoint that returns or changes something that belongs to someone.
- Try first: deny by default. An endpoint states its requirement, and one check on the server reads it for every request.
- Options:
  - **A check per function**: may this role call this endpoint at all.
  - **A check per object**: may this caller touch this particular record. Missing object-level checks are first in the industry list of API weaknesses, and broken access control is first in the general list [owasp-api-top10] [owasp-top10].
  - **Least privilege for accounts and keys**: in Uber's 2014 breach one access key posted on GitHub gave full administrative access to the stored data; the regulator named a single shared administrator key and missing multi-factor authentication among the failures [ftc-uber].
  - **Exact rules that fail closed**: a rule that needs an attribute denies when the attribute is missing. A broad allow for a whole group grants more than most callers need [sd-zero-trust].
- Not when: the check lives only in the user interface, or the caller's identity is read from the request body.
- By scale: every scale.
- Evidence: [owasp-top10] [owasp-api-top10] [ftc-uber] [sd-zero-trust]
- Strength: two industry lists built from tested applications, one regulator's account of an incident, and course material.
- Rules: SEC-02, SEC-06, SEC-14, SEC-12

### secrets: Passwords, keys and tokens the code needs
- Signs: the code needs a credential.
- Try first: the environment or a secret store, never the code. The test: could the code base be made public at any moment without exposing a credential [twelve-factor-config].
- Options:
  - **One scoped credential per service**: not one shared administrator key [ftc-uber].
  - **Scanning every commit**: about 28.65 million new secrets appeared in public GitHub commits in 2025, a third more than the year before, and most credentials found valid in 2022 were still valid in 2026 [gitguardian-2026].
  - **Nothing secret in logs**: at Twitter a bug wrote passwords to an internal log before they were hashed, and more than 300 million users were asked to change their password [twitter-passwords]. Passwords, tokens, session identifiers and keys are on the list of what never to log [owasp-logging].
- Not when: a private repository is treated as a safe place. Uber's 2016 breach used a key in a private repository, reached through engineers' reused passwords [ftc-uber]. Internal repositories were about six times more likely to hold a secret than public ones [gitguardian-2026].
- By scale: every scale. The same report measured commits made with an AI coding assistant leaking at about twice the base rate, which is the reason the agent does not read or write secret files [gitguardian-2026].
- Evidence: [ftc-uber] [twitter-passwords] [gitguardian-2026] [twelve-factor-config] [owasp-logging]
- Strength: two incidents, a vendor's yearly measurement and reference guidance.
- Rules: SEC-01, SEC-06, DAT-08

### dependency-updates: Known flaws in third-party code
- Signs: the product uses third-party packages, which is always.
- Try first: a scan on every change that blocks a known critical or high flaw when a fix exists.
- Options:
  - **A deadline for patching**: at Equifax a flaw in a web framework was disclosed on 7 March 2017, and an internal message two days later demanded patching within 48 hours. The system was still unpatched when attackers entered on 13 May. They stayed 76 days and took data on 148 million people. The report blames unclear responsibility and a gap between policy and execution, and calls the breach "entirely preventable" [equifax-house].
  - **A named owner per system**: the same report traces the missed patch to weak accountability and unclear lines of authority, not to a missing policy [equifax-house].
  - **Supported versions of everything underneath**: the industry list counts software as at risk when it is "vulnerable, unsupported, or out of date", and names the operating system, the server, the database and the runtime environment beside the libraries [owasp-a06].
- Not when: the scan only reports and nothing blocks.
- By scale: every scale.
- Evidence: [equifax-house] [owasp-top10] [owasp-a06]
- Strength: one detailed official report of an incident, and an industry list that names vulnerable and outdated components. Pinning through a lock file, and writing down the date support ends, are this package's proposal.
- Rules: SEC-05, GOV-06

### service-trust: Trust between services and networks
- Signs: more than one service, or an internal tool that is "only reachable from inside".
- Try first: authenticate every call, including internal ones.
- Options:
  - **Trust by network position**: Google moved away from it because remote work made the private network a burden, cloud services blurred its edge, and compromised devices kept getting inside it [beyondcorp].
  - **Every request authenticated, authorised and encrypted**: access depends on what is known about the user and the device, not on the network the request comes from. Getting the basics in place took Google several years [beyondcorp].
  - **Identity per workload with mutual TLS**: proves which service is calling. It proves identity and grants no permission by itself, so each request still needs an authorisation rule [sd-zero-trust].
  - **When the policy service is unreachable**: use the last known good policy, signed and limited in age. Failing open is an exception with a named owner, a narrow scope and a short automatic expiry [sd-zero-trust].
- Not when: one deployable has nothing to authenticate between its modules; its administrative endpoints still need it.
- By scale: S authenticated administrative and internal endpoints. M authenticated calls between services. L identity per workload.
- Evidence: [beyondcorp] [sd-zero-trust]
- Strength: one case study and course material.
- Rules: SEC-08, SEC-15

### encryption-and-passwords: Protecting data in transit, at rest, and passwords
- Signs: the product stores personal or sensitive data, or has users with passwords.
- Try first: TLS on every connection and the platform's encryption at rest.
- Options:
  - **Encryption at rest**: the data protection regulation names encryption among the security measures [gdpr-art32]. Unencrypted storage was among the failures in the Uber case [ftc-uber], and at Equifax a file of unencrypted user names and passwords opened 48 further databases to the attackers [equifax-house].
  - **Passwords are hashed, never encrypted**: a hash cannot be reversed. Argon2id first (at least 19 MiB of memory, 2 iterations), scrypt where it is not available, bcrypt only for legacy systems (work factor of at least 10), PBKDF2 with 600,000 iterations where FIPS is required [owasp-passwords].
  - **Certificates are watched**: at Equifax an expired certificate left traffic inspection blind for 19 months [equifax-house].
- Not when: a home-made algorithm, or a fast general-purpose hash for passwords.
- By scale: every scale.
- Evidence: [gdpr-art32] [owasp-passwords] [ftc-uber] [equifax-house]
- Strength: the law, reference guidance and two incidents.
- Rules: SEC-09

### input-handling: Input from outside the system
- Signs: any input that crosses the boundary: a request, a file, a message, a webhook.
- Try first: validate against a schema where the input enters, and parameterise every query.
- Options:
  - **Validation at the boundary, parameterised queries, output encoded for its context** [sd-web-security].
  - **Why it stays on the list**: injection is third in the industry ranking; 94% of the applications behind the ranking were tested for it, with an incidence of up to 19% [owasp-top10].
- Not when: validation happens only in the browser.
- By scale: every scale.
- Evidence: [owasp-top10] [sd-web-security]
- Strength: an industry list built from test data, and course material.
- Rules: SEC-04

### browser-protections: The controls a browser front end needs
- Signs: the product has a browser front end with a signed-in session.
- Try first: the framework's defaults, switched on and not weakened.
- Options: what each control is for [sd-web-security]:
  - **Cookie attributes** (HttpOnly, Secure, SameSite): keep the session cookie away from scripts and from other sites.
  - **Content Security Policy**: limits which scripts may run.
  - **Protection against cross-site request forgery**: for every request that changes state.
  - **Cross-origin rules (CORS)**: say which other origins may call the API.
  - **Frame rules**: stop the pages being embedded in another site.
- Not when: a token in browser storage is assumed safe because of its format [sd-jwt].
- By scale: every scale with a browser front end.
- Evidence: [sd-web-security] [sd-jwt]
- Strength: course material only. No standard or incident was researched for this entry.
- Rules: SEC-10

### session-lifecycle: The life of a session
- Signs: the product keeps users signed in.
- Try first: the framework's session handling with its defaults checked against the list below.
- Options: these are requirements, not alternatives [owasp-session]:
  - **Unguessable**: from a cryptographically secure random generator, with at least 64 bits of entropy; at least 128 bits long when the application generates the identifier itself.
  - **Renewed**: a new identifier after sign-in and after any change of privilege, such as a password or role change, and the old one destroyed. Otherwise an attacker can plant an identifier before the user signs in.
  - **Limited in time**: an idle timeout (2 to 5 minutes for high-value applications, 15 to 30 minutes for low-risk ones) and an absolute timeout (4 to 8 hours for someone working a full day), both enforced on the server.
  - **Ended on the server**: sign-out invalidates the session on the server. Deleting the cookie is not enough.
  - **Kept in a cookie**: HttpOnly so scripts cannot read it, Secure so it travels only over HTTPS, SameSite as an extra defence against forged requests, not as a replacement for the usual protection.
- Not when: the timeouts are relaxed because a product is small. The standard sets them by the value of what is protected, not by the size of the service.
- By scale: every scale. The timeouts follow assurance: the long end for standard, the short end for high.
- Evidence: [owasp-session] [owasp-html5]
- Strength: reference guidance from a standard body. The timeout ranges are its examples; the values in the profile are a choice within them.
- Rules: SEC-19, SEC-10

### multi-factor: A second factor at sign-in
- Signs: the product has accounts whose takeover would hurt: administrators, staff who see customer data, or users with money, health or legal data.
- Try first: a second factor for every privileged account.
- Options:
  - **When to ask**: always; as the user's choice; by risk, when the device, place or behaviour is unusual; or stepped up, only before a sensitive operation [medium-auth]. The standard asks for it at sign-in, for sensitive actions such as changing a password, an e-mail address or the second factor itself, and for privileged users [owasp-mfa].
  - **Passkey or security key**: the strongest, and resistant to phishing; a key can be lost [owasp-mfa] [medium-auth].
  - **Code from an authenticator application**: cheap and based on a standard, works offline; can be phished and is lost with the device [owasp-mfa].
  - **Text message or voice call**: restricted, because a telephone number can be taken over or the message intercepted [owasp-mfa].
  - **Recovery from a lost factor**: single-use codes issued at set-up, a second enrolled factor, or a rigorous identity check. It must not become the way around the second factor, and no single method is best [owasp-mfa].
- Not when: a text message is the only factor offered.
- By scale: privileged accounts on every scale. All users when assurance is high.
- Evidence: [owasp-mfa] [ftc-uber] [medium-auth]
- Strength: reference guidance from a standard body, and one regulator's account of a breach where a second factor was missing. The figure of 99.9% of account compromises prevented is Microsoft's, quoted by the guidance and not read at its source.
- Rules: SEC-20, SEC-22

### token-verification: Accepting a self-contained token
- Signs: the product issues or accepts self-contained tokens such as JWT, its own or an identity provider's.
- Try first: the identity provider's or the framework's verifier, configured with a fixed algorithm.
- Options: these are requirements once tokens are in use:
  - **The verifier decides the algorithm**: published attacks include a token accepted with no signature, and a token relabelled so that a public key is used as a shared secret [rfc8725].
  - **A key pair, not a shared secret, across services**: with a shared secret every service that can verify a token can also forge one. An asymmetric algorithm is preferred, so that a verifier holds only the public key [medium-auth] [rfc8725].
  - **Issuer, audience and expiry checked**, and the whole token rejected if any check fails [rfc8725].
  - **A lifetime of minutes**, 15 to 30 in the course material, with a refresh token replaced at each use [medium-auth].
  - **Nothing secret in the payload**: it is encoded, not encrypted [medium-auth].
  - **A stale permission**: a role copied into a token stays valid until the token expires, so an action that must respect a withdrawn permission checks the current state [video-auth] [sd-jwt].
- Not when: tokens are chosen to save one database read per request, without a measurement; see sign-in.
- By scale: S and M only where an identity provider issues them. L per trust boundary.
- Evidence: [rfc8725] [sd-jwt] [medium-auth] [video-auth]
- Strength: a published standard for the verification rules; course material for the lifetime and for the choice of algorithm.
- Component: token
- Rules: SEC-21, SEC-06

### login-hardening: Making sign-in hard to attack
- Signs: the product has a sign-in, a password reset or a registration form.
- Try first: the settings of the identity provider or the library in use, checked against the list below.
- Options: these are requirements [owasp-authentication]:
  - **The same answer for a known and an unknown account**, at sign-in ("Login failed; Invalid user ID or password"), at reset and at registration.
  - **Failed attempts capped per account**, not per address, with an optional growing delay. A CAPTCHA is an extra layer and not prevention.
  - **Current credentials asked again** before a change of password or e-mail address and before a sensitive transaction. No security questions.
  - **Long passwords allowed**: a minimum of 8 characters with a second factor and 15 without, at least 64 accepted, every character allowed, no rules on composition, known breached passwords refused.
  - **An established protocol or a maintained library**: an application should not store its users' passwords itself where OAuth, OpenID Connect, SAML or passkeys can do the job.
- Not when: protection is left out because a service is small or unlikely to be attacked. Automated attacks do not choose by size.
- By scale: every scale.
- Evidence: [owasp-authentication] [owasp-mfa] [owasp-top10]
- Strength: reference guidance from a standard body. The number of failed attempts in the profile is this package's proposal; the guidance gives none.
- Rules: SEC-22, SEC-13, SEC-23

### access-model: Roles, attributes or policies
- Signs: more than one kind of user, or permissions that depend on who owns a record.
- Try first: a small set of roles, checked on the server in one place, plus the check on the record itself.
- Options:
  - **Roles**: a user has roles and a role has permissions. Simple to explain and to audit [medium-auth].
  - **Attributes**: a rule over attributes of the user, the record and the context, such as the department, the owner or the time [medium-auth].
  - **Policies**: rules kept apart from the code and evaluated by an engine, as cloud platforms do for their own resources [medium-auth].
  - **Scopes**: what a token may do on someone's behalf, in OAuth 2.0 [medium-auth].
- Not when: the model is expected to do the work of the check per record. Whatever the model, missing checks on the individual object are the first weakness in the industry list for APIs [owasp-api-top10].
- By scale: S roles. M roles plus ownership. L attributes or policies where the roles have multiplied.
- Evidence: [medium-auth] [owasp-api-top10] [owasp-top10]
- Strength: course-level material for the models; no primary source was read for them, and the answer per scale is this package's proposal. The warning rests on an industry list.
- Rules: SEC-02, SEC-14, SEC-06

### staff-access: The operator's own staff and customers' data
- Signs: support, operations or engineering staff can reach a customer's data in production.
- Try first: no standing access. Many support questions can be answered from identifiers and from logs that hold no content.
- Options:
  - **Access for a task, for a time**: Microsoft describes giving its service engineers temporary access with just enough rights for the task, on a request that states the need and is approved by an authorised manager [ms365-engineer-access].
  - **The customer approves too**: where a customer has switched that on, a request to reach the customer's own content must also be approved by an administrator of that customer [ms365-engineer-access].
- Not when: a shared administrator account, or a support role that can open every customer.
- By scale: S a named person, a reason and an audit record. M and L, or assurance high: requested, limited in time and recorded by the product itself.
- Evidence: [ms365-engineer-access]
- Strength: one large provider's own published practice. No incident was researched. What a small team needs is this package's proposal.
- Rules: SEC-06, OBS-07, SEC-20

### second-approval: Actions that need a second person
- Signs: one account can, on its own, do something whose mistake or misuse costs money, rights or trust: publish rules or prices, grant a privileged role, release a large payment, export or delete in bulk.
- Try first: list those actions, and decide for each.
- Options:
  - **Approval by a second user, inside the product**: OWASP's verification standard asks that high-value business flows need approval from more than one user, against unauthorised or accidental actions, and places this at its highest level. The summary read for it adds design notes: the approver is not the requester, the approval is bound to the exact request, and a pending approval expires [asvs5-approval].
  - **A peer, not a board**: for changes to software, DORA's research finds that approval works best as review by a peer during development, and found no evidence that a more formal approval from outside the team lowers the rate of failed changes [dora-change-approval].
- Not when: everything needs two people. Approval that is asked for everything is given without reading.
- By scale: S by decision. M and L, or assurance high: the list, and the decision for each action.
- Evidence: [asvs5-approval] [dora-change-approval]
- Strength: a verification standard, read through a vendor's summary because the standard's own file could not be opened, and a research programme on software changes. The standard asks for this only at its highest level, so which actions qualify stays the project's choice, and the rule asks for the list and the reasons, not for approval everywhere.
- Rules: SEC-24, OBS-07
