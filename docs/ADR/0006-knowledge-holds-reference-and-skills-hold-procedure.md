# ADR 0006 — Knowledge holds reference; skills hold procedure

- **Status:** Proposed
- **Date:** 2026-12-02
- **Deciders:** brand-hub-template (inherited); confirm at setup
- **Tags:** knowledge, skills, boundary
- **Related:** [ADR 0005 — Knowledge is one file per topic, routed by a map](./0005-knowledge-is-one-file-per-topic-routed-by-a-map.md), [ADR 0007 — The knowledge map is generated from frontmatter, never hand-edited](./0007-the-knowledge-map-is-generated-from-frontmatter-never-hand-edited.md), [ADR 0008 — Decisions are recorded as ADRs, separate from knowledge and skills](./0008-decisions-are-recorded-as-adrs-separate-from-knowledge-and-skills.md), [ADR 0010 — Every knowledge file carries a frontmatter header from a controlled taxonomy, and cross-links use ids](./0010-knowledge-files-carry-a-frontmatter-header-from-a-controlled-taxonomy-and-link-by-id.md)

## Context

Inherited from `brand-hub-template`. The record states the decision the template is built on; review it at setup (see `SETUP.md`) and accept it, edit it, or supersede it.

[ADR 0001](./0001-the-repo-is-organised-in-separate-self-describing-layers.md) puts knowledge and skills in separate layers and says material that fits both is split. This
record gives the test for the split.

Skills written before a knowledge base exists tend to mix the two: a procedure ("read these three
files before writing") next to sections that summarise those same files. The summaries are a second
copy that nothing keeps in step.

The tension: some sentences look like both. "Social posts close on a flat statement" reads like an
instruction, but it is a fact about the brand's writing that holds whatever procedure is running.

## Decision

1. **The test:** _if this changed, would the procedure change?_ No → it is knowledge. Yes → it is
   skill material.
2. **Knowledge** (`knowledge/`) is reference: facts about the brand and its projects, including
   rules phrased as facts ("the brand doesn't use exclamation marks"). A knowledge file contains no
   step order, no "you must first", and no done-criteria.
3. **Skills** (`.claude/skills/`) are procedure: steps, load order and decision logic. A skill
   contains no brand values: no voice rules, names or positioning text.
4. A skill routes to knowledge by id, with the condition to read it, in a **When | Read** table
   (`Always, first | brand-voice-and-tone`; `Only for social posts | brand-anti-patterns`). It never
   says "read everything" and never copies knowledge into itself.
5. When a skill needs knowledge that does not exist, it reports the gap; it does not fill it from
   general knowledge.

## Contract

| Concern                                     | Where                                                                                  |
| ------------------------------------------- | -------------------------------------------------------------------------------------- |
| The test, with worked examples, for editors | [`knowledge/README.md`](../../knowledge/README.md) ("Knowledge or skill?")             |
| The When / Read routing shape               | [`.claude/skills/decide/SKILL.md`](../../.claude/skills/decide/SKILL.md) ("Before you start") follows it |
| Enforcement                                 | none: reviewed by hand                                                                 |

## Consequences

**Positive**

- A brand fact has one home. Changing the voice is an edit to one knowledge file, and every skill
  picks it up.
- Skills stay short enough to read in full every time; knowledge loads only when its condition
  holds.
- The brand owner can edit knowledge without reading or understanding any procedure.

**Negative**

- Porting existing skills is a rewrite, not a move: each has to be split, and any summaries of
  brand content inside it deleted in favour of routes.
- A skill becomes harder to read on its own; understanding what it will write means following its
  routes into knowledge.
- Nothing enforces the boundary. It fails quietly: a skill author pastes a brand rule into a step
  for emphasis, it is correct on the day, and it stays in the skill after the rule changes.

## Alternatives considered

**Self-contained skills** that carry the knowledge they need. Each skill works on its own, but every
brand fact exists in as many copies as there are skills that use it.
