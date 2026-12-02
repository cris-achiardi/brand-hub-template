---
name: decide
description: Turn an open question into a numbered ADR in docs/ADR/. Use when asked to "record this decision" or "write the ADR". NOT for knowledge content (knowledge/) or skills. Never writes code.
metadata:
  status: active
  summary: Records one decision per ADR from the template and regenerates the index.
  writes-to: '`docs/ADR/`'
---

# decide

Convert an open question into a decision somebody can comply with or violate, recorded as one ADR.

This skill writes only under `docs/ADR/`. It does not write knowledge (`knowledge/`), skills
(`.claude/skills/`), research (`docs/research/`) or code. If the request is really one of those,
say so and stop.

## Before you start

| When                                       | Read                                                                                      |
| ------------------------------------------ | ----------------------------------------------------------------------------------------- |
| **Always, first**                          | `docs/ADR/README.md`: the status ladder, the pre-v0 policy, what belongs here             |
| Writing the file                           | `docs/ADR/0000-template.md`: the shape, with the rules inline as comments                 |
| Deciding what goes in the record vs a file | [`references/decision-vs-contract.md`](./references/decision-vs-contract.md)              |
| Choosing or changing a status              | [`references/status-ladder.md`](./references/status-ladder.md)                            |
| The question came out of research          | the research doc in `docs/research/` it came from: link it from Context, don't re-measure |

## Procedure

1. **Check it is one decision.** If the draft has two "we will" sentences that a reasonable person
   could accept one of and reject the other, it is two ADRs. **Refuse to bundle them**: write
   separate records, or ask which one to record now. The test is independence, not length.
2. **Copy the template.** `cp docs/ADR/0000-template.md docs/ADR/NNNN-kebab-title.md`, where `NNNN`
   is the next free four-digit number (look at the highest existing record, never reuse a number)
   and the kebab title states the decision.
3. **Fill the header.** `Status: Draft`, today's date, the people who actually decided, tags.
4. **Write Context from evidence only.** Every factual claim traces to a line in a research doc, an
   issue, or something you can point at in the repo; cite it. **Refuse to invent
   evidence**: a claim with no source is written as an assumption, in so many words ("Assumption:
   …"). A confident, unsourced Context is the most expensive kind of record to be wrong.
5. **Write the Decision** as a numbered list of rules in the present tense, each one something a
   reader could violate. Write corollaries that bind future work explicitly.
6. **Fill the Contract table** with the files that realize the decision and how each is enforced.
   Link them; do not paste their contents. A row with no gate says "none: reviewed by hand". A row
   for something not built yet says "pending" and the issue that builds it.
7. **Write Consequences with real negatives.** Name what it costs, what it forecloses, and how it
   will fail quietly. **Refuse to finish a record with no negatives**: if you cannot find one, the
   decision is not understood well enough to record.
8. **Alternatives considered** only where someone would genuinely have chosen differently.
9. **Run `pnpm adr-index`** and include the regenerated `docs/ADR/README.md` in the same commit.
   Never edit the table by hand and never write a status into it: the generator reads it from the
   record. `pnpm adr-index:check` fails CI otherwise.
10. **Link `Related` both ways.** For every record you list in `Related:`, add this record to that
    record's `Related:` line. If this record supersedes another, set the old one's status to
    `Superseded by NNNN` **in that record**, leave its text alone, and run `pnpm adr-index` again.

## Status

Start at **Draft**. Before v0, records are edited in place and stay Draft. Promote to **Accepted**
only when the decision is already enforced in code: every Contract row points at something that
exists, and the gates it names run. After v0, an Accepted record is immutable; supersede it.

## Title rule

The reader learns the _decision_ from the title, not the topic.

- good: "Private client material never enters the repo"
- bad: "Privacy"

## Done when

- [ ] One decision, in `docs/ADR/NNNN-kebab-title.md`, numbered sequentially.
- [ ] Status `Draft` (or a status justified by `references/status-ladder.md`).
- [ ] Every Context claim is sourced or labelled an assumption.
- [ ] Consequences include at least one real negative.
- [ ] `pnpm adr-index` run; `pnpm adr-index:check` passes.
- [ ] `Related` links exist in both directions.
