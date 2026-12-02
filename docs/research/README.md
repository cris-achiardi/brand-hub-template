# Research

The **pre-decision** space. [`docs/ADR/`](../ADR/README.md) is the post-decision space.

A document here reports what is _true_ about a source, the repo, or a constraint: an inventory of
existing material, a comparison of tools, a measurement. **It ends in open questions.** It never
ends in "we will": that sentence belongs in an ADR, and an ADR answers one of the open questions
written here. Moving it there is the [`decide`](../../.claude/skills/decide/SKILL.md) skill's
job.

## Naming

`YYYY-MM-DD_topic.md`, dated the day the research was done, with a short kebab-case topic:
`2026-01-15_source-export-inventory.md`. The date orders the folder chronologically and tells a
reader how old the evidence is.

## Shape

```markdown
# <Topic>

- **Date:** YYYY-MM-DD
- **Source:** <repo path, issue, URL: specific enough to re-run>
- **Method:** <how it was read, and what was NOT covered>

## What is there (measured)

## What it appears to mean (inferred)

## Open questions
```

## The rule that makes a report worth trusting

**Measured and inferred are separate sections. Never merged.** A measurement is checkable and stays
true; an inference is a reading. A reader who cannot tell which is which will cite the second as if
it were the first. If something could not be measured, say so rather than filling the gap with a
plausible value.

"What was NOT covered" is part of the method, not an apology: a report that silently skipped half
its source reads as complete, and the next person builds on it.

## Privacy

Research about private material (customer or client details) describes its **shape**, never its
content: counts, folder names, file types. No names, emails, or IDs from that material are written
here. See
[ADR 0002](../ADR/0002-private-customer-and-client-material-never-enters-the-repo.md).
