# Architecture Decision Records (ADRs)

Each ADR captures one decision about how this repository works: its context, the decision, and its
consequences. Humans and agents read the same records, so a decision that lives only in an issue tracker, a chat or in
someone's head does not exist for the next person who opens the repo.

**ADRs link their contracts, they don't inline them.** A record states the decision and stays
stable. The specifics that realize it (schemas, scripts, generated files, entry docs) are its
**contracts**: they live with the code they govern, and the record points at them from a
`## Contract` table. Contracts change on the implementation's schedule; keeping them out of the
record is what lets the decision hold still while the details move. The shape is in
[`0000-template.md`](./0000-template.md).

## Status

`Draft` → `Proposed` → `Accepted` → (`Superseded by NNNN` | `Deprecated`)

| Status                 | Means                                                                  |
| ---------------------- | ---------------------------------------------------------------------- |
| **Draft**              | Being worked out. Edited freely.                                       |
| **Proposed**           | Ready for a decision and waiting for someone with authority to agree.  |
| **Accepted**           | Decided **and already enforced in code**.                              |
| **Superseded by NNNN** | A later record replaced it. The text stays as written.                 |
| **Deprecated**         | No longer applies and nothing replaces it.                             |

**Pre-v0 policy.** Until the first release there is nothing downstream to protect, so records are
**edited in place** and stay **Draft**. Only decisions that are already enforced in code (a script,
a gate, a schema that fails the build) are **Accepted**. At v0, `Accepted` becomes immutable: to
change an Accepted decision, write a new record that supersedes it, and leave the old text alone.

_A decision nobody has implemented is a Draft, however confident it sounds._

**Records inherited from the template.** ADRs 0001 to 0011 come from `brand-hub-template` and start
at **Proposed**: the decision is written and the code that enforces it exists, but nobody on this
project has agreed to it yet. At setup, the deciders read each one and move it to **Accepted**, edit
it while still pre-v0, or replace it (see [`SETUP.md`](../../SETUP.md)).

## The records

> **The table below is generated** by `pnpm adr-index` from the records themselves: the number from
> the filename, the title from the H1, the status from each record's `- **Status:**` line. Do not
> edit it by hand; `pnpm adr-index:check` fails CI when it drifts. That is also why a record's
> status is only ever changed **in the record**.

<!-- adr-index:start -->

| # | Title | Status |
| --- | --- | --- |
| [0001](./0001-the-repo-is-organised-in-separate-self-describing-layers.md) | The repo is organised in separate layers, and each layer describes itself | Proposed |
| [0002](./0002-private-customer-and-client-material-never-enters-the-repo.md) | Private customer and client material never enters the repo | Proposed |
| [0003](./0003-the-raw-source-export-stays-local-and-knowledge-is-the-source-of-truth.md) | The raw source export stays local; the knowledge base is the single source of truth | Proposed |
| [0004](./0004-the-brand-owner-edits-knowledge-as-plain-markdown-in-the-repo.md) | The brand owner edits knowledge as plain Markdown in the repo | Proposed |
| [0005](./0005-knowledge-is-one-file-per-topic-routed-by-a-map.md) | Knowledge is one file per topic, routed by a map | Proposed |
| [0006](./0006-knowledge-holds-reference-and-skills-hold-procedure.md) | Knowledge holds reference; skills hold procedure | Proposed |
| [0007](./0007-the-knowledge-map-is-generated-from-frontmatter-never-hand-edited.md) | The knowledge map is generated from frontmatter, never hand-edited | Proposed |
| [0008](./0008-decisions-are-recorded-as-adrs-separate-from-knowledge-and-skills.md) | Decisions are recorded as ADRs, separate from knowledge and skills | Proposed |
| [0009](./0009-knowledge-lives-in-top-level-knowledge-organised-by-scope-with-short-file-names.md) | Knowledge lives in top-level knowledge/, organised by scope, with short file names | Proposed |
| [0010](./0010-knowledge-files-carry-a-frontmatter-header-from-a-controlled-taxonomy-and-link-by-id.md) | Every knowledge file carries a frontmatter header from a controlled taxonomy, and cross-links use ids | Proposed |
| [0011](./0011-the-knowledge-map-groups-files-by-load-condition-with-any-content-as-the-baseline.md) | The knowledge map groups files by load condition, with `any content` as the always-load baseline | Proposed |

<!-- adr-index:end -->

## Adding an ADR

1. Copy [`0000-template.md`](./0000-template.md) and number it sequentially:
   `NNNN-kebab-title.md`, where `NNNN` is the next free four-digit number.
2. Start at **Draft**. The status lives in the record and nowhere else.
3. Run **`pnpm adr-index`** and commit the regenerated table with the record.

An ADR that is not in the index does not exist, because nobody browses a directory listing.
`pnpm adr-index:check` fails the build if step 3 is skipped, and also fails when a record has no H1,
has no Status line, or reuses a number.

The [`decide`](../../.claude/skills/decide/SKILL.md) skill does all three, and refuses to
bundle two separable decisions into one record.

## What belongs here, and what does not

|                                                                     | Goes in          | Why                                                                 |
| ------------------------------------------------------------------- | ---------------- | ------------------------------------------------------------------- |
| A **decision**: "Private client material never enters the repo"     | `docs/ADR/`      | Changing it later has consequences worth tracing.                   |
| A **measurement or evidence**: "The export has 5 top-level folders" | `docs/research/` | It has no consequences of its own; it is evidence _for_ a decision. |
| The **schema or script that enforces** the decision                 | next to the code | A contract. It moves with the implementation; the ADR links it.     |

[`docs/research/`](../research/README.md) is the **pre-decision** space and `docs/ADR/` is the
**post-decision** space. A research document ends in open questions; an ADR answers one of them.

## Writing one that is worth reading

- **One decision per record.** If the draft contains two "we will" sentences that could be argued
  separately, it is two ADRs.
- **Context is evidence, not narrative.** Prefer a measured number to an adjective, and say where
  it came from. A claim with no source is labelled an assumption.
- **Consequences must include real negatives.** An ADR with only positives was an announcement, not
  a decision. Name what it costs, what it forecloses, and how it will fail quietly.
- **Alternatives considered** only where someone would genuinely have chosen differently. Do not
  pad.
