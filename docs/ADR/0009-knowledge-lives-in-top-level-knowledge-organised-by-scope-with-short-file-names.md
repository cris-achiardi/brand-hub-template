# ADR 0009 — Knowledge lives in top-level knowledge/, organised by scope, with short file names

- **Status:** Proposed
- **Date:** 2026-12-02
- **Deciders:** brand-hub-template (inherited); confirm at setup
- **Tags:** knowledge, repo-structure, naming
- **Related:** [ADR 0004 — The brand owner edits knowledge as plain Markdown in the repo](./0004-the-brand-owner-edits-knowledge-as-plain-markdown-in-the-repo.md), [ADR 0005 — Knowledge is one file per topic, routed by a map](./0005-knowledge-is-one-file-per-topic-routed-by-a-map.md), [ADR 0010 — Every knowledge file carries a frontmatter header from a controlled taxonomy, and cross-links use ids](./0010-knowledge-files-carry-a-frontmatter-header-from-a-controlled-taxonomy-and-link-by-id.md)

## Context

Inherited from `brand-hub-template`. The record states the decision the template is built on; review it at setup (see `SETUP.md`) and accept it, edit it, or supersede it.

[ADR 0001](./0001-the-repo-is-organised-in-separate-self-describing-layers.md) names `knowledge/` as the knowledge layer. Three layout questions remain, recorded together
because each depends on the one before: the folder is visible at the root only if it is a
top-level folder; the file names can be short only because the folders carry the scope.

- **Where.** The knowledge package (`packages/knowledge`) holds the loader, validation and map
  generator. Content could live inside it, or beside it.
- **How to folder.** By scope (whose material it is: the brand, one project) or by type (guides,
  references, templates).
- **How to name.** Flat knowledge bases put the scope in every file name
  (`brand_voice-and-tone.md`) because they have no folders.

The constraint: the brand owner opens this folder daily ([ADR 0004](./0004-the-brand-owner-edits-knowledge-as-plain-markdown-in-the-repo.md)), and agents refer to files by an id
that must not change when someone tidies a name.

## Decision

1. Knowledge content lives in a top-level **`knowledge/`** folder at the repo root. The code
   package `packages/knowledge` reads from it and holds no content.
2. The first level of folders is **by scope**: `knowledge/brand/`, and one folder per project
   (`knowledge/example-project/` in the template). A new body of material is a new top-level scope
   folder. The kind of document is a frontmatter field, never a folder.
3. File names are **short, lowercase and hyphenated**, without the scope: `brand/voice-and-tone.md`.
4. Every file's **`id`** is `<folder>-<filename>` without the extension:
   `knowledge/brand/voice-and-tone.md` → `brand-voice-and-tone`. Skills, the map and other files
   refer to knowledge by id.

## Contract

| Concern                                        | Where                                                         |
| ---------------------------------------------- | ------------------------------------------------------------- |
| Layout, naming rule and id rule, for editors   | [`knowledge/README.md`](../../knowledge/README.md) ("Layout") |
| The `id` and type fields in the header         | [`knowledge/taxonomy.md`](../../knowledge/taxonomy.md)        |
| Loader that reads `knowledge/`                 | `packages/knowledge` (`loadKnowledge`)                        |
| Enforcement: `id` equals `<folder>-<filename>` | none yet: reviewed by hand                                    |

## Consequences

**Positive**

- The brand owner sees the material at the top of the repo, not three folders into the code.
- Ids are unique across scopes (`brand-positioning` and `example-project-positioning` cannot
  collide) without long file names.

**Negative**

- Files only make sense inside their folder: `positioning.md` copied out of `brand/` loses its
  scope. Anything that flattens the tree (an upload to a flat knowledge tool, a zip) needs the ids,
  not the file names.
- A file that spans scopes (a brand rule that only applies to one project) has to pick one folder
  and link the other.
- Renaming or moving a file changes its id, and every skill that routes to the old id breaks.
  Nothing checks ids against paths or the routes in skill text, so this fails quietly.

## Alternatives considered

**Content inside `packages/knowledge/`.** Keeps code and content together, but buries the brand
owner's daily workspace inside a code package and mixes content changes with package changes.

**Folders by type** (`guides/`, `references/`). Splits one subject across several folders.

**Long names with the scope in them** (`brand_voice-and-tone.md`). Self-describing in a flat list,
but inside scoped folders it repeats the scope in every name.
