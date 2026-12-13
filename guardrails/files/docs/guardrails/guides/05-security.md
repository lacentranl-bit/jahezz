# Decisions: security

### tenant-isolation: How strongly to separate customers
- Signs: the product serves more than one customer organisation.
- Try first: shared infrastructure with the tenant on every row and enforced in the data layer.
- Options:
  - **Everything shared**: lowest cost and one system to maintain. The risks are data leaking between tenants, one tenant's load slowing the others, and an update that affects every customer at once [azure-tenancy].
  - **Shared application, separate database per tenant**: limits the effect of one tenant on the others' data, but each tenant's database must be deployed and managed automatically [azure-tenancy].
  - **Mixed**: most tenants shared, some dedicated, often for a premium price or a region [azure-tenancy].
  - **Dedicated per tenant**: strongest isolation and gradual rollouts, at low cost efficiency and heavy maintenance. It requires strong automation [azure-tenancy] [azure-stamps].
- Not when: dedicated deployments are not suitable when "your solution is simple and doesn't need to scale to a high degree" [azure-stamps].
- By scale: many customers push toward shared; a few customers, or high isolation or compliance needs, push toward dedicated [azure-tenancy]. S and M shared. L mixed.
- Evidence: [azure-tenancy] [azure-stamps] [notion-sharding]
- Strength: reference guidance. Notion's choice of the workspace as its shard key shows why the tenant belongs on every row from the first day [notion-sharding].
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
- Try first: a server-side session, when one application owns both the browser side and the server, immediate logout matters and requests already reach shared session state [sd-jwt].
- Options:
  - **Server-side session**: the server can end it at once [sd-jwt].
  - **Self-contained token (JWT)**: for independently operated services that need portable claims. It stays usable until it expires unless every verifier checks its state, which adds a network dependency. Revoking the refresh token does not remove access tokens already issued [sd-jwt].
  - **OAuth flow by kind of client**: authorisation code with PKCE for a server-rendered web application, a single-page application and a native application; client credentials for one service acting as itself. The implicit and password grants are rejected for new designs [sd-oauth2].
  - **Where a browser keeps a token**: behind a backend that holds it for the browser, in an HttpOnly cookie with protection against cross-site request forgery, or in memory. The token format does not make browser storage safe [sd-jwt]. For a single-page application the lesson prefers the backend that holds the token [sd-oauth2].
- Not when: "Choose JWT only when a defined protocol profile requires portable claims across trust boundaries" and you can operate its validation, key rotation and revocation. Otherwise prefer a server-side session [sd-jwt].
- By scale: S and M a session, or the standard flow of the identity provider in use. L per trust boundary.
- Evidence: [sd-jwt] [sd-oauth2] [owasp-top10] [owasp-api-top10]
- Strength: course material for the options. Two industry lists name authentication failures among the most common weaknesses. No case study was researched.
- Rules: SEC-12, SEC-10, SEC-15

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
- Not when: the scan only reports and nothing blocks.
- By scale: every scale.
- Evidence: [equifax-house] [owasp-top10]
- Strength: one detailed official report of an incident, and an industry list that names vulnerable and outdated components. Pinning through a lock file is this package's proposal.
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
