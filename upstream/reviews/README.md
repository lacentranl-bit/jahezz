# Reviews

One file per review, named by its date: `2027-01-20.md`. A review file is written by `/upstream-review` and then filled in by a person. It is kept, also when nothing was found, so that the next review knows where the last one stopped.

## The format

```
# Upstream review: <date>

- Sources read: <key> (<from version or commit> to <to version or commit>), ...
- Sources not read, and why: none
- Reviewed by: <who ran it>

## Findings

| # | Source | What changed or what they do | Link | Part of Jahezz | Class | Proposal | Decision |
|---|---|---|---|---|---|---|---|
| 1 | claude-code 2.1.300 | ... | <link> | `guardrails/hooks/hooks.json` | Breaks | ... | |

## Nothing to do

Entries that were read and need no change, one line each, so they are not read again.
```

## The classes

| Class | Meaning | What happens |
|---|---|---|
| Breaks | A part of Jahezz no longer works, or will stop working at a named version | Fixed first, in its own change |
| Deprecated | It still works, and the source says it will go | Planned, with the version at which it goes |
| Built in | Claude Code now does what a part of Jahezz does by hand | A person decides whether to keep our part, and why |
| Out of step | Our files do not follow the current way of writing a plugin, a skill or a hook | Corrected when the file is next changed, or at once when it causes an error |
| Idea | A technique from another way of working | Taken only into the file that already owns that job |

## The decision column

A person writes one of: `Accepted`, `Not now` or `No`, with a few words of reason. Only a person writes it. An accepted finding becomes an ordinary change to a package: its own pull request, a version, a changelog entry that names this review and the source.
