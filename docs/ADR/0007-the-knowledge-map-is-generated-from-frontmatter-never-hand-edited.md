# ADR 0007 — The knowledge map is generated from frontmatter, never hand-edited

- **Status:** Proposed
- **Date:** 2026-12-02
- **Deciders:** brand-hub-template (inherited); confirm at setup
- **Tags:** knowledge, routing, generated-files, ci
- **Related:** [ADR 0004 — The brand owner edits knowledge as plain Markdown in the repo](./0004-the-brand-owner-edits-knowledge-as-plain-markdown-in-the-repo.md), [ADR 0005 — Knowledge is one file per topic, routed by a map](./0005-knowledge-is-one-file-per-topic-routed-by-a-map.md), [ADR 0006 — Knowledge holds reference; skills hold procedure](./0006-knowledge-holds-reference-and-skills-hold-procedure.md), [ADR 0010 — Every knowledge file carries a frontmatter header from a controlled taxonomy, and cross-links use ids](./0010-knowledge-files-carry-a-frontmatter-header-from-a-controlled-taxonomy-and-link-by-id.md), [ADR 0011 — The knowledge map groups files by load condition, with `any content` as the always-load baseline](./0011-the-knowledge-map-groups-files-by-load-condition-with-any-content-as-the-baseline.md)

## Context

Inherited from `brand-hub-template`. The record states the decision the template is built on; review it at setup (see `SETUP.md`) and accept it, edit it, or supersede it.

[ADR 0005](./0005-knowledge-is-one-file-per-topic-routed-by-a-map.md) routes agents through a map. A map can be written by hand or generated from the files.

A hand-written map drifts in its claims, not its links: it can promise a section a file no longer
has, or disagree with itself about which files to always load, while every link still resolves. A
link checker finds nothing wrong. A generated map can only say what the files say, so it cannot
drift from them.

Routing works best when the map states load conditions (group headings that say when to read a
file, and an additive signal table), so an agent can skip whole groups without reading each
description.

The tension: a generated map can only say what frontmatter says. Load conditions have to be written
into every file's header, which is more work per file than writing one map line.

## Decision

1. `knowledge/knowledge-map.md` is **generated** from each knowledge file's frontmatter (`title`,
   `description`, `load_when`, `channel`) and its H2 headings. Nobody edits it by hand.
2. CI **fails** when the committed map differs from what the generator produces.
3. The map contains, in this order: an H1 with a one-line purpose and a `Last generated` date; "How
   to use this map: fetch only the files relevant to the task"; H3 groups whose heading states the
   load condition; per file, a link, its `description` and its H2s as nested bullets; and an
   additive **Signal → load these files** table whose first row is the always-load baseline.
4. Links in the map are relative. Text names files by id, not by path.
5. The exact grouping rule is recorded in [ADR 0011](./0011-the-knowledge-map-groups-files-by-load-condition-with-any-content-as-the-baseline.md).

## Contract

| Concern                          | Where                                                                                       |
| -------------------------------- | ------------------------------------------------------------------------------------------- |
| Map format specification         | [`knowledge/README.md`](../../knowledge/README.md) ("The knowledge map")                    |
| Frontmatter fields the map reads | [`knowledge/taxonomy.md`](../../knowledge/taxonomy.md)                                      |
| Generator                        | [`packages/knowledge/src/map.ts`](../../packages/knowledge/src/map.ts) (`renderMap`), run by `pnpm knowledge:map` |
| Generated output                 | [`knowledge/knowledge-map.md`](../../knowledge/knowledge-map.md)                            |
| Enforcement: map freshness       | `pnpm knowledge:map:check`, a step in [`.github/workflows/checks.yml`](../../.github/workflows/checks.yml) |
| Enforcement: files with no H2    | none yet: reviewed by hand                                                                  |

## Consequences

**Positive**

- The map cannot claim something about a file that the file does not say: both come from the file.
- One routing surface. The group headings and the signal table are rendered from the same fields,
  so they cannot disagree.
- Adding a file to the map is the same act as writing its header.

**Negative**

- Every file needs a correct `load_when`. A weak condition ("useful sometimes") produces a weak map,
  and the generator cannot tell.
- Editing knowledge has a build step: change a heading or a description and the map has to be
  regenerated before CI passes. For the brand owner this is one command to remember, or a red check
  to understand.
- Fails quietly when frontmatter is wrong but well formed: a file tagged `load_when: any content`
  by mistake is loaded into every task, and no check knows the tag is wrong.

## Alternatives considered

**A hand-written map with a link checker.** Cheaper to start, but its drift is in claims, not links,
so the checker passes while the map misroutes.

**No map; agents list the folder and read headers.** No artifact to keep current, but every task
pays for reading every header, which is the cost the map exists to remove.
