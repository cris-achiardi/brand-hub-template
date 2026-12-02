# ADR 0004 — The brand owner edits knowledge as plain Markdown in the repo

- **Status:** Proposed
- **Date:** 2026-12-02
- **Deciders:** brand-hub-template (inherited); confirm at setup
- **Tags:** knowledge, editing, repo-structure
- **Related:** [ADR 0005 — Knowledge is one file per topic, routed by a map](./0005-knowledge-is-one-file-per-topic-routed-by-a-map.md), [ADR 0007 — The knowledge map is generated from frontmatter, never hand-edited](./0007-the-knowledge-map-is-generated-from-frontmatter-never-hand-edited.md), [ADR 0009 — Knowledge lives in top-level knowledge/, organised by scope, with short file names](./0009-knowledge-lives-in-top-level-knowledge-organised-by-scope-with-short-file-names.md), [ADR 0010 — Every knowledge file carries a frontmatter header from a controlled taxonomy, and cross-links use ids](./0010-knowledge-files-carry-a-frontmatter-header-from-a-controlled-taxonomy-and-link-by-id.md)

## Context

Inherited from `brand-hub-template`. The record states the decision the template is built on; review it at setup (see `SETUP.md`) and accept it, edit it, or supersede it.

Skills, apps and any later tool (a CLI, an MCP server) all read the knowledge base, so its storage
format is shared by every consumer. [ADR 0003 — The raw source export stays local; the knowledge base is the single source of truth](./0003-the-raw-source-export-stays-local-and-knowledge-is-the-source-of-truth.md) already makes `knowledge/` the single source of truth.
What is open is where the editing happens: a CMS or a sync from a notes tool would give the brand
owner a friendlier editor, but would put a second copy of the content outside git, with a sync step
between it and the consumers.

Assumption: the brand owner, {{BRAND_OWNER}}, is comfortable editing Markdown in an editor and
committing, with no build tooling. Check this at setup; if it is false, this record is the first to
revisit.

## Decision

1. Knowledge is stored as plain Markdown files (`.md`) with a YAML frontmatter header, in the repo.
2. The brand owner edits those files directly. There is no CMS, no sync from another tool and no
   other editing surface that writes into `knowledge/`.
3. Editing a knowledge file needs no tooling beyond an editor and git. Generated files (the map,
   [ADR 0007](./0007-the-knowledge-map-is-generated-from-frontmatter-never-hand-edited.md)) are rebuilt by a command, and CI says when that was forgotten.
4. Content held in other tools enters by the same route: rewritten into Markdown files in the repo,
   not synced.

## Contract

| Concern                                       | Where                                                                          |
| --------------------------------------------- | ------------------------------------------------------------------------------ |
| How to add or edit a file, in plain steps     | [`knowledge/README.md`](../../knowledge/README.md) ("Adding or editing a file") |
| The frontmatter header every file starts with | [`knowledge/taxonomy.md`](../../knowledge/taxonomy.md)                         |
| Loader that reads and validates the Markdown  | `packages/knowledge` (`loadKnowledge`, tested in `pnpm test`, gated in CI)     |

## Consequences

**Positive**

- One copy of the content, versioned with the code that reads it. Every edit is a reviewable diff.
- Every consumer reads the same files with no sync step to fail.
- No CMS to host, pay for or keep in step with the schema.

**Negative**

- The brand owner's editing experience is a text editor and git. There is no preview of how a
  consumer will use a file, no rich text, and every edit goes through a commit.
- Collaborators who do not use git cannot edit knowledge directly.
- Fails quietly when the brand owner keeps editing an original in another tool out of habit: the
  original and the repo file drift, and nothing detects it, because nothing reads the original.

## Alternatives considered

**A headless CMS as the editing surface, exported to Markdown.** Friendlier editor, but a second
source of truth and an export step every consumer depends on. Rejected for the single-source rule
([ADR 0003](./0003-the-raw-source-export-stays-local-and-knowledge-is-the-source-of-truth.md)).

**Keep a notes tool as the editor, with a sync into the repo.** Existing content is often already
there. Rejected because a sync is a standing copy: when it breaks or lags, consumers read stale
knowledge with no error.
