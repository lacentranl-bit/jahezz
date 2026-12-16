# Decision guide

The rule cards say what must hold. This guide helps to decide: for a situation, which signs show that you are in it, what to try first, which options exist, and which option fits which case.

## Evidence, not opinion

Every entry rests on published sources, listed in `sources.md` with a link, a kind, and a note on what each contributes. The kinds, from strongest to weakest for our purpose:

| Kind | What it is | Used for |
|---|---|---|
| case | A company describing what it hit and what it changed, or its own published practice | When a situation really occurs, and what worked |
| incident | A published failure | Why a rule exists |
| law | A legal text, a ruling, or a regulator's or law firm's account of one | What is required, not merely advisable |
| study | A measured study, a survey or a research programme | Numbers |
| sizing | A published sizing guide | The size benchmark |
| default | A project's published standard or a widely used tool's default | Numbers where no study was found |
| guidance | Reference guidance from a vendor, a standard body or a recognised author | The options and when each fits |
| course | Teaching material | The list of options and the trade-off of each. Never proof that a company did something, and a figure from a course is marked as its illustration |

Each entry ends with a **Strength** line that says how good the evidence is. Where a source did not say something, the entry says so. A sentence without a source key is this package's own conclusion. A rule that no source supports is named on the entry's **Own proposal** line.

## How to use it

```
node scripts/guardrails.mjs guide                    list every decision with its signs
node scripts/guardrails.mjs guide caching            one decision, with its sources
node scripts/guardrails.mjs guide --area SCL         the decisions that lead to rules of one area
node scripts/guardrails.mjs guide --search latency   decisions whose text mentions a word
node scripts/guardrails.mjs guide --rule SCL-07      what one rule rests on, and the decisions that lead to it
node scripts/guardrails.mjs guide --coverage         every rule, grouped by what it rests on
```

Read an entry before choosing a pattern, a component or a data store. Then record the choice in the design, and when it adds a component, in a decision record.

## The shape of an entry

| Line | Meaning |
|---|---|
| Signs | What you can observe or measure when you are in this situation |
| Try first | The cheaper step that often removes the need |
| Options | Each option, and the case it fits |
| Course options | Further options and their trade-offs, taken from course material and marked as such |
| Not when | The cases where the sources advise against it |
| By scale | The usual answer on S, M and L. A project that shows the signs takes the option, whatever its scale |
| Reconsider when | The sign that reopens the decision, or that makes the component unnecessary. Written only where the entry's sources support it (entry: `simplify`, rule GOV-10) |
| Evidence, Strength | Source keys, and how strong they are |
| Own proposal | The rules under this entry that no source supports. They are this package's proposal and yours to change |
| Component | The component this decision adds. Once a project has it, the rules for that component apply on any scale |
| Rules | The rules that then govern how it is done |

## Scale is the default, the situation decides

The scale tier says what a project needs by default. It does not forbid anything. A small project that shows the signs of an entry takes the option, records it, and from then on follows that component's rules. `00-application-size.md` gives the benchmark for the tiers and for assurance.

There are two sizes, and they are kept apart. The scale tier is about load: it decides the ceiling, capacity and the targets. The application size is about how much there is to build: it decides only the rules about the structure of the code. A large application with little load gets structure and stays on a simple deployment; a small application with heavy load gets capacity and keeps its simple structure.

A decision also runs the other way. A component that was right when it was added is reviewed when its reason changes, and may be removed by a new decision (entry: `simplify`).

## What rests on what

Every rule is named by at least one decision, and `guide --coverage` groups all rules by their basis: published sources, course material only, or this package's own proposal. Three limits are worth knowing:

- **A rule named by a sourced entry is not proven by it.** The entry shows that the situation is real and which options exist. The exact wording and the thresholds of a rule are still a choice; the Strength line says where.
- **Some entries rest on course material only**: more than one writable copy, isolation levels and guarded writes, browser protections, health checks, the index behind retrieval, the records kept about AI outcomes, the access models (roles, attributes, policies), and the comparison of a derived copy with its source. No case study or incident was researched for them.
- **Teaching material can be wrong.** Three outside case studies were checked against the guide. One video recommended keeping a sign-in token in the browser's local storage and described signing as encryption; the standards say otherwise, so the standards were followed and the contradiction is recorded with the source (`video-auth` in `sources.md`). This is why course material gives options and never proof.
- **Laws are quoted, not interpreted.** The entries on personal data, erasure, accessibility and AI disclosure quote the text or a regulator's or law firm's account. Whether and how a law applies to a product is for a qualified person to decide.

The sources were read through extracted summaries of each page, not line by line. Before relying on a figure, open its link.
