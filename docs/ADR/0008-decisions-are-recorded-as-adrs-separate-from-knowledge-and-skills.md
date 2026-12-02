# ADR 0008 — Decisions are recorded as ADRs, separate from knowledge and skills

- **Status:** Proposed
- **Date:** 2026-12-02
- **Deciders:** brand-hub-template (inherited); confirm at setup
- **Tags:** governance, knowledge, skills, adr
- **Related:** [ADR 0006 — Knowledge holds reference; skills hold procedure](./0006-knowledge-holds-reference-and-skills-hold-procedure.md), [ADR 0010 — Every knowledge file carries a frontmatter header from a controlled taxonomy, and cross-links use ids](./0010-knowledge-files-carry-a-frontmatter-header-from-a-controlled-taxonomy-and-link-by-id.md)

## Context

Inherited from `brand-hub-template`. The record states the decision the template is built on; review it at setup (see `SETUP.md`) and accept it, edit it, or supersede it.

[ADR 0006](./0006-knowledge-holds-reference-and-skills-hold-procedure.md) sorts sentences into knowledge (what is true) and skills (what to do). A third kind does not
fit either: _why_ something is the way it is. "The map is generated, never hand-edited" is not a
fact about the brand, and it is not a step. Brand choices have the same shape: a knowledge file can
say "the brand doesn't use exclamation marks", but the reason it became a rule, what was weighed,
and what it costs belong to neither the rule nor any procedure that applies it.

[ADR 0001](./0001-the-repo-is-organised-in-separate-self-describing-layers.md) gives decisions their own layer, `docs/ADR/`. This record settles how decisions relate to the
knowledge and skills they shape.

## Decision

1. Decisions about the brand, the knowledge base and the system are **ADRs** in `docs/ADR/`: one
   decision per record, a title that states the decision, a status on the ladder
   (`Draft` → `Proposed` → `Accepted` → `Superseded by NNNN` | `Deprecated`), and a generated
   index.
2. A knowledge file states the **resulting fact** and nothing about how it was decided: no
   rationale, no alternatives, no history. Where the reason matters to a reader, the file links the
   ADR.
3. A skill states the **resulting step**. It does not argue for it; where the reason matters, it
   links the ADR.
4. A decision is changed by editing its record (before v0) or superseding it (after v0, per
   `docs/ADR/README.md`), never by editing the knowledge file or skill alone.

## Contract

| Concern                                      | Where                                                                                 |
| -------------------------------------------- | ------------------------------------------------------------------------------------- |
| Record format and status ladder              | [`docs/ADR/README.md`](./README.md), [`docs/ADR/0000-template.md`](./0000-template.md) |
| Procedure for writing a record               | [`.claude/skills/decide/SKILL.md`](../../.claude/skills/decide/SKILL.md)              |
| Enforcement: index complete and current      | [`scripts/adr-index.mjs`](../../scripts/adr-index.mjs) (`pnpm adr-index:check`, in CI) |
| Enforcement: no rationale in knowledge files | none: reviewed by hand                                                                |

## Consequences

**Positive**

- Knowledge files stay short and factual; the reasoning lives in one place and does not get
  repeated in every file the decision touches.
- When a rule looks wrong later, there is a record of what was weighed and what it cost.
- The same `decide` procedure serves brand and system decisions, so there is one habit to learn.

**Negative**

- One more place to look. Understanding a rule fully can mean reading a knowledge file, then its
  ADR.
- Writing a record is slower than editing a line in a knowledge file. The temptation will be to
  skip it for "small" brand changes.
- Fails quietly when a decision is changed by editing the knowledge file directly: the file and
  its ADR disagree, the ADR index still passes, and the record keeps describing a rule that no
  longer exists.

## Alternatives considered

**Rationale inline in knowledge files** (a "Why" section per file). Keeps the reason next to the
fact, but makes knowledge files longer than [ADR 0005](./0005-knowledge-is-one-file-per-topic-routed-by-a-map.md) allows and mixes reference content with the
history of how it was decided.

**Decisions only in an issue tracker or chat.** An agent working in the repo does not read those
([ADR 0001](./0001-the-repo-is-organised-in-separate-self-describing-layers.md)), so decisions recorded only there do not exist for it.
