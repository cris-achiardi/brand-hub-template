# ADR 0001 — The repo is organised in separate layers, and each layer describes itself

- **Status:** Proposed
- **Date:** 2026-12-02
- **Deciders:** brand-hub-template (inherited); confirm at setup
- **Tags:** repo-structure, governance, documentation
- **Related:** [ADR 0003 — The raw source export stays local; the knowledge base is the single source of truth](./0003-the-raw-source-export-stays-local-and-knowledge-is-the-source-of-truth.md), [ADR 0010 — Every knowledge file carries a frontmatter header from a controlled taxonomy, and cross-links use ids](./0010-knowledge-files-carry-a-frontmatter-header-from-a-controlled-taxonomy-and-link-by-id.md)

## Context

Inherited from `brand-hub-template`. The record states the decision the template is built on; review it at setup (see `SETUP.md`) and accept it, edit it, or supersede it.

A brand hub holds five kinds of material with different owners, different readers and different
rates of change:

- **Knowledge**: what is true about the brand. The brand owner edits it.
- **Skills**: procedures an agent follows (Claude Code skills).
- **Decisions**: why the repo works the way it does.
- **Evidence**: measurements and inventories that decisions rest on.
- **Apps**: deployable code.

Decisions that live only in a chat thread, an issue tracker or someone's head do not exist for an
agent working in the repo: it reads the working tree, not those places.

The tension: mixing these kinds of material in one place makes each harder to find and to keep
correct (a procedure that restates a brand value drifts when the value changes), but every extra
layer is one more place a reader has to know about. The layers are only cheap if a reader can find
the right one without already knowing the repo.

## Decision

1. The repo has five layers, each in its own location:

   | Layer     | Location          | Holds                                                 |
   | --------- | ----------------- | ----------------------------------------------------- |
   | Knowledge | `knowledge/`      | Reference content: what is true, not what to do.      |
   | Skills    | `.claude/skills/` | Procedures: steps, order, done-criteria.              |
   | Decisions | `docs/ADR/`       | One decision per record, with its context and costs.  |
   | Evidence  | `docs/research/`  | Measurements and inventories; ends in open questions. |
   | Apps      | `apps/`           | Deployable applications (shared code in `packages/`). |

2. A file belongs to exactly one layer. Material that fits two layers is split, and one side links
   to the other rather than restating it.
3. Each layer describes itself: it has an entry doc (`README.md`, or `SKILL.md` per skill) that
   says what the layer is for, how it relates to its neighbours, and what is inside it.
4. A new top-level layer requires a new ADR. Adding a folder inside an existing layer does not.

## Contract

| Concern                         | Where                                                   |
| ------------------------------- | ------------------------------------------------------- |
| Knowledge layer entry doc       | `knowledge/README.md`                                   |
| Skills: one entry doc per skill | `.claude/skills/<name>/SKILL.md`                        |
| Decisions layer entry doc       | `docs/ADR/README.md`                                    |
| Decision index enforcement      | `scripts/adr-index.mjs` (`pnpm adr-index:check`, in CI) |
| Evidence layer entry doc        | `docs/research/README.md`                               |
| Apps layer and workspace        | root `README.md`, `pnpm-workspace.yaml`                 |
| Entry-doc coverage enforcement  | none yet: reviewed by hand                              |

## Consequences

**Positive**

- A person or an agent can start at any layer's entry doc and reach the right material without
  loading the whole repo.
- Each layer can carry its own gate (the ADR index, the taxonomy check, map freshness) because its
  contents have one shape.
- The brand owner edits knowledge without touching procedures, and a procedure change does not
  rewrite knowledge.

**Negative**

- More indirection: answering one question can mean following a link from a skill to a knowledge
  file to an ADR.
- The knowledge/skills boundary is a judgement call per file. [ADR 0006 — Knowledge holds reference; skills hold procedure](./0006-knowledge-holds-reference-and-skills-hold-procedure.md) gives rule 2 its test ("if this
  changed, would the procedure change?"), but applying it is still a call an editor makes each
  time, and nothing checks it.
- Nothing checks rule 3. A folder with no entry doc, or an entry doc that exists but says nothing,
  passes every gate. It will fail quietly: a fact gets restated in a second layer, both copies are
  correct on the day, and they drift with nothing objecting.

## Alternatives considered

**Everything under `docs/`** (knowledge, decisions and research as subfolders). Rejected because
knowledge is the brand's product content, edited by the brand owner and read by apps and skills,
not documentation about the repo. Putting it under `docs/` hides it behind a name that says "about
the code".
