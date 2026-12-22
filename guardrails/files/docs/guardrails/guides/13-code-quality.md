# Decisions: code quality

### size-limits: How long and how complex a unit of code may be
- Signs: a function that cannot be read on one screen, deep nesting, a file everybody has to change.
- Try first: the limits in the profile, enforced by the linter.
- Options: the published numbers differ, so the limits are a choice:
  - **Function length**: one or two screens of 80 by 24 in the Linux kernel's standard [kernel-style]. 50 lines is the default of a widely used linter [eslint-max-lines]. The profile uses 50.
  - **Complexity**: 10 as a good starting point, from a NIST publication by Watson and McCabe, with up to 15 for projects with strong practices [ms-complexity]. Tool defaults are looser: 20 in one linter [eslint-complexity], 25 in Microsoft's analyser [ms-complexity]. The profile uses 10.
  - **Nesting**: "if you need more than 3 levels of indentation, you're screwed anyway, and should fix your program" [kernel-style]. The profile uses 3.
  - **Local state**: five to ten local variables at most [kernel-style].
  - **Parameters per function, lines per file, injected services**: no source was read for these numbers. They are this package's proposals.
  - **A band**: a target and an edge for function length, complexity and file length. Above the target and up to the edge passes and is counted, with a cap on its share of a module; above the edge fails. It fits a number on a smooth scale where one unit over does little harm, and keeps the target visible where raising the limit would hide it. For complexity the range above allows an edge up to 15 [ms-complexity]. The band, its cap and the edges for lines are this package's proposal.
- Not when: code that is long by nature, such as a schema, a route table or a dispatch table. Each exception carries its reason on the line. A check switched off is never in a band: it removes the limit.
- By scale: the same limits on every scale.
- Evidence: [kernel-style] [ms-complexity] [eslint-complexity] [eslint-max-lines]
- Strength: one long-lived project's standard, tool defaults, and a vendor's page citing the original publication, which itself was not read. None of these is a measured study of defects against size.
- Rules: COD-01, COD-02

### duplication: Sharing code or repeating it
- Signs: the same rule, limit or check appears in two places; or a shared function has grown a parameter for every caller.
- Try first: search the code base before writing, and reuse what already does the job.
- Options:
  - **One place for a business rule**: a limit, a set of statuses, a security check or a format is written once and imported. This is this package's proposal.
  - **Leaving two similar pieces apart**: "duplication is far cheaper than the wrong abstraction". A shared function goes wrong when a later, almost-matching need is met by adding a parameter and a condition, again and again [metz-abstraction].
  - **The way back**: inline the shared function into each caller, delete what each caller does not use, and extract again from what is really common [metz-abstraction].
- Not when: two pieces of code look alike but change for different reasons.
- By scale: these rules follow the application size, not the load: active from M, and on any size with high assurance (entry: application-size).
- Evidence: [metz-abstraction]
- Strength: one recognised author's essay, which argues for caution in sharing code, not for the rule itself. That findings outside a change go on a ledger (COD-11) is this package's proposal.
- Own proposal: COD-06, COD-09, COD-11
- Rules: COD-06, COD-09, COD-11

### separation: One job per unit, and logic apart from display
- Signs: a function whose description needs "and"; business logic inside a screen or a handler.
- Try first: split by what the code does, and name each part for its one job.
- Options:
  - **One thing per function**: "Functions should be short and sweet, and do just one thing" [kernel-style].
  - **Presentation apart from domain logic**: each layer can then be understood, replaced and tested with a narrower focus [fowler-layering].
  - **A function either calculates or changes something**: this package's proposal; no source was read for it.
  - **The simplest code that works**: this package's proposal.
  - **A caught error is shown or logged, never dropped**: this package's proposal. A related incident: at Knight Capital, automated warning messages were sent before the failure and nobody acted on them [sec-knight].
- Not when: splitting leaves functions that only pass their arguments on.
- By scale: a caught error (COD-03) and the plain way (COD-07) hold on every size. The others follow the application size: active from M, and on any size with high assurance (entry: application-size).
- Evidence: [kernel-style] [fowler-layering] [sec-knight]
- Strength: one project's standard and one recognised author. Three of the five options are this package's own proposals and are marked as such.
- Own proposal: COD-03, COD-07
- Rules: COD-04, COD-05, COD-07, COD-03
