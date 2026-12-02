# ADR 0011 — The knowledge map groups files by load condition, with `any content` as the always-load baseline

- **Status:** Proposed
- **Date:** 2026-12-02
- **Deciders:** brand-hub-template (inherited); confirm at setup
- **Tags:** knowledge, routing, generated-files
- **Related:** [ADR 0007 — The knowledge map is generated from frontmatter, never hand-edited](./0007-the-knowledge-map-is-generated-from-frontmatter-never-hand-edited.md), [ADR 0010 — Every knowledge file carries a frontmatter header from a controlled taxonomy, and cross-links use ids](./0010-knowledge-files-carry-a-frontmatter-header-from-a-controlled-taxonomy-and-link-by-id.md)

## Context

Inherited from `brand-hub-template`. The record states the decision the template is built on; review it at setup (see `SETUP.md`) and accept it, edit it, or supersede it.

[ADR 0007](./0007-the-knowledge-map-is-generated-from-frontmatter-never-hand-edited.md) makes the map's H3 groups state a load condition, so an agent can skip whole groups without
reading each description. Two header fields could form the groups: `scope`/`project` (whose
material it is) and `load_when` (when to read it).

Grouping by `scope`/`project` repeats what the folder already says ([ADR 0009](./0009-knowledge-lives-in-top-level-knowledge-organised-by-scope-with-short-file-names.md)) and does not answer the
agent's question, which is "do I need this for this task?". `load_when` answers it directly, but it
is a free string ([ADR 0010](./0010-knowledge-files-carry-a-frontmatter-header-from-a-controlled-taxonomy-and-link-by-id.md)), so two spellings of one condition would split into two groups.

The map also needs a baseline: files every task loads, rendered first, and the first row of the
additive signal table ([ADR 0007](./0007-the-knowledge-map-is-generated-from-frontmatter-never-hand-edited.md), decision 3).

## Decision

1. The map has one H3 group per distinct `load_when` value. Values are compared after trimming
   surrounding whitespace and case-folding; nothing else is normalized.
2. `any content` is a **reserved** `load_when` value: the always-load baseline. Its group is
   `### Load for any content` and always comes first. It is documented in `knowledge/taxonomy.md`.
   The schema does not change: `load_when` stays a free string.
3. Every other group reads `### Load when <load_when>`, first letter lowercased, using the first
   spelling in the group's own order. These groups are sorted alphabetically by the compared
   value, after the baseline.
4. Inside a group, files are sorted by folder (the folders in `FOLDER_ORDER`, `brand` in the
   template, then any other folder alphabetically) and then by id.
5. `scope`/`project` does not form groups. It shows only through the folder order inside a group.

Corollary: a new body of material (a new top-level folder) needs no generator change; it sorts
after the listed folders until someone adds it to the order.

## Contract

| Concern                                   | Where                                                                                       |
| ----------------------------------------- | ------------------------------------------------------------------------------------------- |
| Map format, date stamp, signal-table rows | [`knowledge/README.md`](../../knowledge/README.md) ("The knowledge map")                    |
| The reserved `any content` value          | [`knowledge/taxonomy.md`](../../knowledge/taxonomy.md) ("The reserved `load_when` value")   |
| Generator                                 | [`packages/knowledge/src/map.ts`](../../packages/knowledge/src/map.ts) (`renderMap`), tested by `map.test.ts` in `pnpm test` |
| Generated map                             | [`knowledge/knowledge-map.md`](../../knowledge/knowledge-map.md), written by `pnpm knowledge:map` |
| Enforcement: map freshness                | `pnpm knowledge:map:check`, a step in [`.github/workflows/checks.yml`](../../.github/workflows/checks.yml) |
| Enforcement: near-duplicate `load_when`   | none yet: reviewed by hand                                                                  |

## Consequences

**Positive**

- A group heading is the answer to "do I need these files for this task?", in the file author's
  own words.
- The baseline is one explicit value, so the first group and the first signal row cannot disagree:
  both are rendered from the same entries.
- Case and spacing slips (`Writing a social post` / `writing a social post `) do not split a group.

**Negative**

- Fails quietly on wording: `writing a social post` and `social posts` are two groups, and no check
  catches it. Review has to.
- A file can only be in one group. A file needed for two different tasks has to pick one
  `load_when`, or the condition becomes a compound phrase that forms its own group.
- `any content` is load-bearing. A file tagged with it by mistake is loaded into every task, and a
  baseline file that drifts to `Any content for the brand` silently leaves the baseline.
- The heading's first-letter lowercasing assumes `load_when` starts with an ordinary word; a
  condition starting with a proper noun or acronym renders with its first letter lowercased.
- Alphabetical order says nothing about importance: the most common task may sit at the bottom.

## Alternatives considered

**Group by `scope`/`project`, condition in the heading.** Matches the folders, but a folder holds
files with different load conditions, so the heading could state only one of them and the rest
would be misrouted.

**A boolean `baseline: true` header field instead of a reserved value.** Explicit and harder to
typo, but it is a schema change on every file for one bit of information that `load_when` already
carries, and a file could say `baseline: true` with a non-baseline `load_when`.
