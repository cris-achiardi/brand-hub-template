# ADR 0010 — Every knowledge file carries a frontmatter header from a controlled taxonomy, and cross-links use ids

- **Status:** Proposed
- **Date:** 2026-12-02
- **Deciders:** brand-hub-template (inherited); confirm at setup
- **Tags:** knowledge, taxonomy, metadata
- **Related:** [ADR 0001 — The repo is organised in separate layers, and each layer describes itself](./0001-the-repo-is-organised-in-separate-self-describing-layers.md), [ADR 0003 — The raw source export stays local; the knowledge base is the single source of truth](./0003-the-raw-source-export-stays-local-and-knowledge-is-the-source-of-truth.md), [ADR 0004 — The brand owner edits knowledge as plain Markdown in the repo](./0004-the-brand-owner-edits-knowledge-as-plain-markdown-in-the-repo.md), [ADR 0005 — Knowledge is one file per topic, routed by a map](./0005-knowledge-is-one-file-per-topic-routed-by-a-map.md), [ADR 0006 — Knowledge holds reference; skills hold procedure](./0006-knowledge-holds-reference-and-skills-hold-procedure.md), [ADR 0007 — The knowledge map is generated from frontmatter, never hand-edited](./0007-the-knowledge-map-is-generated-from-frontmatter-never-hand-edited.md), [ADR 0008 — Decisions are recorded as ADRs, separate from knowledge and skills](./0008-decisions-are-recorded-as-adrs-separate-from-knowledge-and-skills.md), [ADR 0009 — Knowledge lives in top-level knowledge/, organised by scope, with short file names](./0009-knowledge-lives-in-top-level-knowledge-organised-by-scope-with-short-file-names.md), [ADR 0011 — The knowledge map groups files by load condition, with `any content` as the always-load baseline](./0011-the-knowledge-map-groups-files-by-load-condition-with-any-content-as-the-baseline.md)

## Context

Inherited from `brand-hub-template`. The record states the decision the template is built on; review it at setup (see `SETUP.md`) and accept it, edit it, or supersede it.

The knowledge base is read mainly by agents. An agent sees a file's name, its folder and whatever
metadata sits at the top. Several consumers filter on that header: the loader, the generated
knowledge map, and any later CLI, MCP server or app. If the header is free text, each consumer
guesses at spellings; if it is controlled, a typo is an error instead of a silently missed file.

The fields (what a header says) are part of the template's design. The vocabularies (the allowed
values) depend on the brand: the template ships a small seed in `knowledge/taxonomy.md` that
{{BRAND_NAME}} is expected to replace.

## Decision

1. Every markdown file in a subfolder of `knowledge/` starts with a YAML frontmatter header. A file
   without one, or with a field not in the taxonomy, is invalid.
2. Every enumerated field (`type`, `scope`, `project`, `status`, `audience`, `channel`, `tags`,
   `evidence`) takes values only from the controlled vocabulary in `knowledge/taxonomy.md`. Free
   text is allowed only in `title`, `description`, `load_when`, `source` and `note`.
3. A file has exactly one of `scope` or `project`; the folder it lives in fixes which values are
   allowed.
4. Every file has an `id` equal to `<folder>-<filename-without-.md>`, unique across `knowledge/`.
   Files refer to each other through `related:` by `id`, never by path, and every `related` id must
   resolve.
5. `knowledge/taxonomy.md` is the human source of truth, `knowledge/taxonomy.schema.json` the
   machine mirror and `packages/knowledge/src/frontmatter.ts` the TypeScript mirror. They change
   together, in the same commit; checks fail when they disagree.
6. The vocabularies grow by adding values. Adding a value or a folder never renames an existing
   file. Removing or renaming a value updates every file that uses it in the same change.

## Contract

| Concern                                             | Where                                                                    |
| --------------------------------------------------- | ------------------------------------------------------------------------ |
| Fields, vocabularies, meanings, example headers     | [`knowledge/taxonomy.md`](../../knowledge/taxonomy.md)                   |
| Machine-readable header shape (JSON Schema 2020-12) | [`knowledge/taxonomy.schema.json`](../../knowledge/taxonomy.schema.json) |
| `taxonomy.md` ⇄ schema agreement, examples validate | `scripts/taxonomy-check.mjs` (`pnpm taxonomy:check` and `pnpm taxonomy:test`, gated in CI) |
| Schema ⇄ TypeScript types agreement                 | `packages/knowledge/src/frontmatter.test.ts` (`pnpm test`, gated in CI)  |
| Every header read is checked against the schema; duplicate ids rejected | `loadKnowledge` in [`packages/knowledge`](../../packages/knowledge/README.md), run on the real `knowledge/` by `pnpm knowledge:map:check` in CI |
| id = folder-filename, `related` resolves, folder ⇄ scope/project | none yet: reviewed by hand                                   |

## Consequences

**Positive**

- The loader, the map and later consumers can filter on exact values; no guessing at spellings.
- Links survive tidying: a link is an id, not a path.

**Negative**

- Every new file costs a 12–17 line header before any content, and the author has to choose values
  from lists rather than write what they mean.
- A closed vocabulary forecloses one-off labels: something that fits no value waits for a taxonomy
  change (three files, one commit) before it can be added.
- Renaming a file changes its `id`, so every `related` entry pointing at it must change too.
- **Quiet failure:** a wrong value that is still a _valid_ value (`status: final` on something still
  changing, a misleading `tags` choice) passes every check. The schema proves the header is
  well-formed, not that it is true; agents will then trust a file more than they should.

## Alternatives considered

**One `project` field instead of `scope` XOR `project`.** The folder already says brand vs project;
a single field would drop one field and one cross-field rule. Not chosen: `scope` separates standing
guidance from project material in a way a reader sees in the header without knowing the folders.

**Free-text tags.** Easier to write, but tags drift into near-duplicates that no filter can rely on.
