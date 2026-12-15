# Design: <feature>

- Spec: `docs/specs/<feature>.md`
- Class: significant
- Scale tier and assurance: (from the profile)
- Author: architect
- Status: Draft (then Reviewed, Approved)

## 1. What we are building

Two or three sentences. What changes for the user.

## 2. Critical paths and budgets

Estimated load for the next twelve months, from the profile's targets (SCL-16, tier M and L): requests per second at peak (daily volume times the peak factor used), concurrent users, rows and bytes added each month, storage, the work one request causes downstream, and the share the busiest tenant, key or region can take. Rough figures and the margin used.

| User path | P95 budget | P99 budget | What happens when it fails |
|---|---|---|---|
| | | | |

## 3. Shape of the solution

Modules touched or added, and who owns which data. A small diagram or a list is enough. Name the one write owner for each new fact (BND-02). List any new dependency between modules and confirm it follows the module map in the profile (BND-10). Say where the design departs from the layering style declared in the profile, if anywhere (BND-12, BND-13).

For each pattern or component this design adds, from its entry in the decision guide (`node scripts/guardrails.mjs guide <name>`):

| Decision (guide entry) | Signs this project shows, and how we know | Tried first | Option chosen, and why it fits | Source keys |
|---|---|---|---|---|
| | | | | |

Considered and not added now, with the sign that would change the answer:

Existing pieces this design reuses, with their paths (COD-09):

## 4. Contracts

Endpoints, events or jobs added or changed: request, success response, error responses, retry behaviour, pagination. Link the contract file.

## 5. Data

New tables and fields. Invariants, one sentence each (DAT-01). For each value shown from a copy or a prediction: who owns the fact, and where it is confirmed before a commitment (DAT-19). For each derived copy: how it is compared with its source and rebuilt (DAT-20). Personal-data fields with purpose, owner, retention and deletion path (DAT-06). For multi-tenant projects: how the new data is exported, archived, restored and deleted for one tenant (DAT-12). For each record more than one person or job can change: its version check (DAT-22). Amounts with their type, currency and rounding step, and which dates are calendar dates (DAT-23). For each outcome worked out from rules, rates or parameters that can change: where the version and the inputs are recorded (DAT-24). What the other environments use for data (DAT-21). Migration approach.

## 6. Dependencies and failure

| Dependency | Timeout | Retry | Fallback when slow or down |
|---|---|---|---|
| | | | |

Order of degradation (REL-03): what is dropped first under pressure, what is never dropped, and the switch that turns each optional part off without a deploy.

## 7. Threat model (if the feature touches login, money, personal data, uploads or admin)

What an attacker wants, how they would try, what stops them. When the feature touches sign-in: the library or identity provider used (SEC-23), where the session or token is kept (SEC-10), the timeouts (SEC-19), who needs a second factor and which actions count as sensitive (SEC-20), and the value an external account is recognised by (SEC-23). The actions with legal or financial weight, and for each whether a second person approves or why not (SEC-24). How the operator's own staff reach a customer's data (SEC-06).

## 7a. AI features (if the design uses a model)

| Use of AI | Suggests or decides | What the model is given, and filtered by which permissions | Tools it may call, with limits | Fallback |
|---|---|---|---|---|
| | | | | |

What users can type into the feature, what they are told about it beforehand, and how long it is kept (AIG-05).

## 8. Guardrail checklist

Run `node scripts/guardrails.mjs list --stage design` and answer every area. One line each. "Not applicable" needs a reason. An exception needs a decision record.

| Area | Answer (applied / not applicable / exception) | Notes, rule IDs, decision record |
|---|---|---|
| BND Boundaries and APIs | | |
| SCL Scalability | | |
| PRF Performance | | |
| REL Reliability | | |
| SEC Security | | |
| DAT Data and privacy | | |
| OBS Observability | | |
| DLV Delivery | | |
| CST Cost | | |
| GOV Governance | | |
| ACC Accessibility | | |
| AIG AI governance | | |
| COD Code quality | | |

## 9. Hard rules this feature must prove

The hard (test) and hard (pipeline) rules that apply, each with the test QA will write.

| Rule ID | Test or pipeline step |
|---|---|
| | |

## 10. Build outline

The build in order, as steps that can each be merged on their own. The Lead Developer turns this into `docs/plans/<feature>.md`.

1.

## 11. Open questions

## Review verdict

(Filled in from the analysis: findings by rule ID, then Approved or Changes needed.)
