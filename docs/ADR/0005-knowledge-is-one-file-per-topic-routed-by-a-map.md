# ADR 0005 — Knowledge is one file per topic, routed by a map

- **Status:** Proposed
- **Date:** 2026-12-02
- **Deciders:** brand-hub-template (inherited); confirm at setup
- **Tags:** knowledge, granularity, routing
- **Related:** [ADR 0004 — The brand owner edits knowledge as plain Markdown in the repo](./0004-the-brand-owner-edits-knowledge-as-plain-markdown-in-the-repo.md), [ADR 0006 — Knowledge holds reference; skills hold procedure](./0006-knowledge-holds-reference-and-skills-hold-procedure.md), [ADR 0007 — The knowledge map is generated from frontmatter, never hand-edited](./0007-the-knowledge-map-is-generated-from-frontmatter-never-hand-edited.md), [ADR 0009 — Knowledge lives in top-level knowledge/, organised by scope, with short file names](./0009-knowledge-lives-in-top-level-knowledge-organised-by-scope-with-short-file-names.md), [ADR 0010 — Every knowledge file carries a frontmatter header from a controlled taxonomy, and cross-links use ids](./0010-knowledge-files-carry-a-frontmatter-header-from-a-controlled-taxonomy-and-link-by-id.md)

## Context

Inherited from `brand-hub-template`. The record states the decision the template is built on; review it at setup (see `SETUP.md`) and accept it, edit it, or supersede it.

An agent should load only the knowledge a task needs. The grain of a file decides how precisely it
can do that:

- **One file per fact** makes a map with hundreds of entries, and an agent has to load many files
  to assemble one topic.
- **One file per scope** (all of the brand in one file) makes every task load everything.

Assumption: a file of 50 to 150 lines fits in an agent's context alongside the task without
crowding it, and is long enough to hold one topic. The range is a starting point, not a measured
optimum.

## Decision

1. A knowledge file covers **one topic**: something a person would look up on its own, such as
   `voice-and-tone` or `principles`.
2. A file targets **50 to 150 lines**. A topic that outgrows it splits into narrower topics, not
   into one file per section.
3. Sections inside a file are **H2 headings** with stable, self-describing names. They are reached
   by heading, and are never split out into separate files.
4. Rules are written as tables (Do / Don't, Incorrect / Correct) where the content is a set of
   rules.
5. A file ends with a `## Related` section listing the ids in its frontmatter `related` field.
6. Agents find files through the knowledge map ([ADR 0007](./0007-the-knowledge-map-is-generated-from-frontmatter-never-hand-edited.md)), not by listing folders or loading a whole
   scope.

## Contract

| Concern                           | Where                                                                                        |
| --------------------------------- | -------------------------------------------------------------------------------------------- |
| The granularity and section rules | [`knowledge/README.md`](../../knowledge/README.md) ("The rules", "Adding or editing a file") |
| The routing index                 | [`knowledge/knowledge-map.md`](../../knowledge/knowledge-map.md) (generated; format in [ADR 0007](./0007-the-knowledge-map-is-generated-from-frontmatter-never-hand-edited.md)) |
| `related` field in the header     | [`knowledge/taxonomy.md`](../../knowledge/taxonomy.md)                                       |
| Enforcement: line range, H2 present, `## Related` matches `related` | none yet: reviewed by hand                                 |

## Consequences

**Positive**

- A skill can say "read `brand-voice-and-tone`" and get exactly that topic.
- H2s double as map bullets and as search anchors, so a well-named heading is useful more than once.

**Negative**

- Splitting topics is a judgement call. Two editors will draw the boundary between, say,
  `principles` and `positioning` differently, and moving content between files later breaks ids
  that skills route to.
- The line range is a target, not a law. Large source documents take real editorial work to split.
- Fails quietly when a heading is renamed: the map regenerates, but a skill that told an agent to
  "jump to `## Words the brand avoids`" now points at nothing, and no check reads skill text.

## Alternatives considered

**One file per fact** (atomic notes). Maximally precise routing, but the map becomes the content's
table of contents at the sentence level, and an agent needs many fetches to assemble one topic.

**One file per scope.** Simplest to edit, but it recreates "read everything", which is what the map
exists to stop.
