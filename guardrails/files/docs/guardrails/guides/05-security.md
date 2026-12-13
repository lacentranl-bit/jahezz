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
