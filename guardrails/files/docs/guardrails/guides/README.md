# Decision guide

The rule cards say what must hold. This guide helps to decide: for a situation, which signs show that you are in it, what to try first, which options exist, and which option fits which case.

## Evidence, not opinion

Every entry rests on published sources, listed in `sources.md` with a link and a note on what each contributes. The kinds of source are case studies by the companies themselves, published incidents, sizing guides, and reference guidance from vendors, standard bodies and recognised authors. Course material is used as a checklist of topics, never for a number.

Each entry ends with a **Strength** line that says how good the evidence is. Where a source did not say something, the entry says so. A sentence without a source key is this package's own conclusion and should be read as such.

## How to use it

```
node scripts/guardrails.mjs guide                    list every decision with its signs
node scripts/guardrails.mjs guide caching            one decision, with its sources
node scripts/guardrails.mjs guide --area SCL         the decisions that lead to rules of one area
node scripts/guardrails.mjs guide --search latency   decisions whose text mentions a word
```

Read an entry before choosing a pattern, a component or a data store. Then record the choice in the design, and when it adds a component, in a decision record.

## The shape of an entry

| Line | Meaning |
|---|---|
| Signs | What you can observe or measure when you are in this situation |
| Try first | The cheaper step that often removes the need |
| Options | Each option, and the case it fits |
| Not when | The cases where the sources advise against it |
| By scale | The usual answer on S, M and L. A project that shows the signs takes the option, whatever its scale |
| Evidence, Strength | Source keys, and how strong they are |
| Component | The component this decision adds. Once a project has it, the rules for that component apply on any scale |
| Rules | The rules that then govern how it is done |

## Scale is the default, the situation decides

The scale tier says what a project needs by default. It does not forbid anything. A small project that shows the signs of an entry takes the option, records it, and from then on follows that component's rules. `00-application-size.md` gives the benchmark for the tiers and for assurance.

## Not yet covered by evidence

These decisions have rules but no researched entry yet. Until they have one, treat the rule as this package's proposal:

- how users sign in (sessions or tokens), and the model for permissions
- more than one writable copy of the data
- the style of an API, and how it is versioned and paged
- the accessibility level to aim for
- the limits on function and file size: the usual source for a complexity limit of 10 is a NIST publication by McCabe, but the page that could be read for this guide did not state the number
- retention periods and deletion
