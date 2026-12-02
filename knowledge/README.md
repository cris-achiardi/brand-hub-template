# Knowledge

This folder is the single source of truth for what is true about {{BRAND_NAME}}: its brand and the
projects it runs. Skills, apps and any other tool read from here. Nobody keeps a second copy
anywhere else.

You edit it as plain Markdown files, directly in the repo. No CMS, no sync from another tool, no
extra software.

> **Template status:** the files in `brand/` and `example-project/` are placeholders shipped by
> `brand-hub-template` so the map and its CI check work out of the box. Replace them (see
> [`SETUP.md`](../SETUP.md)).

## Layout

```
knowledge/
├── README.md            ← this file
├── taxonomy.md          ← the header every file starts with (fields and allowed values)
├── taxonomy.schema.json ← the same rules, for machines
├── knowledge-map.md     ← GENERATED. Never edit by hand.
├── brand/               ← who the brand is, how it sounds, what it stands for
└── example-project/     ← placeholder for one body of project material. Rename or remove
```

### The rules

1. **Folders are scopes.** A folder answers "whose material is this about?": `brand/`, or one
   folder per project. A new body of material gets a new top-level folder. There are no folders by
   type (no `guides/`, `templates/`); the type goes in the file's header.
2. **One file per topic.** A file covers one topic a person would look up on its own, such as
   `voice-and-tone`. Aim for 50 to 150 lines. Inside the file, each section is an H2 (`## …`). Do
   not split sections into their own files, and do not put a whole scope in one file.
3. **Short file names.** Lowercase words joined by hyphens, `.md` at the end. The folder already
   says the scope, so the name does not repeat it: `brand/voice-and-tone.md`, not
   `brand/brand_voice-and-tone.md`.
4. **The id is the folder plus the file name.** Every file's header has an `id`, and it is always
   `<folder>-<filename>` without `.md`:

   | File                                  | `id`                       |
   | ------------------------------------- | -------------------------- |
   | `knowledge/brand/voice-and-tone.md`   | `brand-voice-and-tone`     |
   | `knowledge/example-project/overview.md` | `example-project-overview` |

   Skills, the map and other files refer to a file by its id, not its path. No gate checks this
   rule yet; it is reviewed by hand.

## Adding or editing a file

You do not need to know anything about the code to do this.

**To edit a file:** open it, change the text, save, commit. If you renamed, added or removed a
`## ` heading, or changed the `description` or `load_when` in the header, the map needs
regenerating (step 5 below).

**To add a file:**

1. Pick the folder by scope.
2. Name the file after its topic, in short hyphenated lowercase: `anti-patterns.md`.
3. Start it with the header. The fields and their allowed values are in
   [`taxonomy.md`](./taxonomy.md). The ones the map reads are:
   - `id`: the folder plus the file name, e.g. `brand-anti-patterns`.
   - `title`: the human name, e.g. `Anti-patterns`.
   - `description`: one sentence saying what is in the file. This is what an agent reads to decide
     whether to open it, so say what it contains, not why it matters.
   - `load_when`: when an agent should read this file, e.g. "any content" or "writing a social
     post".
   - `scope` or `project` (exactly one): `scope: org-wide` for `brand/`, `project: …` for a project
     folder.
   - `channel`: where content built from the file ends up, e.g. `[social]`, or `[all]`.
   - `related`: ids of files that belong next to this one. They are listed under `## Related` at
     the end of the file.
4. Write the body as `## ` sections with plain, self-describing names (`## Words the brand avoids`,
   not `## Notes`). Each heading shows up in the map, and an agent jumps straight to it. Use tables
   for rules (Do / Don't, Incorrect / Correct).
5. Regenerate the map with `pnpm knowledge:map` and commit the file and the map together. If you
   forget, the CI check (`pnpm knowledge:map:check`) on the pull request fails and tells you.

## Knowledge or skill?

This folder holds **reference**: facts about the brand and its projects. Rules that are facts belong
here too.

Skills hold **procedure**: steps, the order to do them in, which files to read and when, and how to
tell when the work is done.

**The test:** _if this changed, would the steps change?_

- **No** → it is knowledge. It goes in this folder.
- **Yes** → it is skill material. It goes in the skill, which points to knowledge files by id and
  never copies them.

| Sentence                                                          | Would the steps change?                     | Where it goes                                                       |
| ----------------------------------------------------------------- | ------------------------------------------- | ------------------------------------------------------------------- |
| "The brand doesn't use exclamation marks."                        | No. Only the writing changes.               | Knowledge (`brand/`)                                                |
| "Before writing any content, read the baseline files in the map." | Yes. It is a step.                          | Skill                                                               |
| "A launch announcement → use the formal register."                | Yes. It picks which branch the skill takes. | Skill. The registers themselves are knowledge (`brand-voice-and-tone`). |

Two consequences:

- A knowledge file never says "first", "you must", "before you start" or "you are done when". If you
  catch yourself writing a step, it belongs in a skill.
- A skill never contains brand values: no voice rules, names, positioning text. If a skill needs
  them, it lists the file to read in a **When | Read** table (`Always, first | brand-voice-and-tone`).

Decisions about how the system works (like the ones on this page) are a third kind of file. They
are neither knowledge nor skill and live in [`docs/ADR/`](../docs/ADR/).

## The knowledge map

`knowledge-map.md` is how agents find the right file without reading everything. It is
**generated** from each file's header and its `## ` headings by `pnpm knowledge:map`, and it is
never edited by hand. CI fails if the committed map is out of date (`pnpm knowledge:map:check`).
This section is the generator's contract; the grouping rule, the date stamp and the signal rows are
recorded in [ADR 0011](../docs/ADR/0011-the-knowledge-map-groups-files-by-load-condition-with-any-content-as-the-baseline.md).

The generated file contains, in this order:

1. **Title and stamp.** An H1, a one-line purpose, and `Last generated: <ISO date>`. The date is
   the latest `last_updated` across the files, never today's date, so an unchanged knowledge folder
   gives an unchanged map. With no files it reads `Last generated: —`.
2. **`## How to use this map`.** Tells the reader to fetch only the files relevant to the task.
3. **`## Files`.** Files grouped under H3 headings, one per distinct `load_when` (compared after
   trimming and ignoring case). Files with the reserved `load_when: any content` come first under
   `### Load for any content`; every other group reads `### Load when <load_when>` and the groups
   are sorted alphabetically. Inside a group, files are sorted by folder (`brand` first, then any
   other folder alphabetically; see `FOLDER_ORDER` in `packages/knowledge/src/map.ts`) and then by
   id. With no files, the section says `No files yet.`
4. **One entry per file**, under its group:
   - `[title](relative path)`, then the header's `description`;
   - the file's `## ` headings as nested bullets.
5. **`## Signal → load these files`.** A two-column table, `Signal | Load these files`. It is
   additive: the first row is the always-load baseline and later rows add to it with `+`.
   Rows come from `load_when`, and from `channel` when it is not `all` (one row per channel, in
   taxonomy order).
6. **Links and ids.** Links are relative to `knowledge/`. Running text names files by id, never by
   path.

A file with no `## ` headings still gets an entry, but an entry without sections gives an agent
nothing to jump to.

## Decisions behind this page

| ADR                                                                                                          | Decision                                                                               |
| ------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| [0004](../docs/ADR/0004-the-brand-owner-edits-knowledge-as-plain-markdown-in-the-repo.md)                    | The brand owner edits knowledge as plain Markdown in the repo.                         |
| [0005](../docs/ADR/0005-knowledge-is-one-file-per-topic-routed-by-a-map.md)                                  | Knowledge is one file per topic, routed by a map.                                      |
| [0006](../docs/ADR/0006-knowledge-holds-reference-and-skills-hold-procedure.md)                              | Knowledge holds reference; skills hold procedure.                                      |
| [0007](../docs/ADR/0007-the-knowledge-map-is-generated-from-frontmatter-never-hand-edited.md)                | The knowledge map is generated from frontmatter, never hand-edited.                    |
| [0008](../docs/ADR/0008-decisions-are-recorded-as-adrs-separate-from-knowledge-and-skills.md)                | Decisions are recorded as ADRs, separate from knowledge and skills.                    |
| [0009](../docs/ADR/0009-knowledge-lives-in-top-level-knowledge-organised-by-scope-with-short-file-names.md) | Knowledge lives in top-level `knowledge/`, organised by scope, with short file names.  |
| [0010](../docs/ADR/0010-knowledge-files-carry-a-frontmatter-header-from-a-controlled-taxonomy-and-link-by-id.md) | Every knowledge file carries a frontmatter header from a controlled taxonomy.      |
| [0011](../docs/ADR/0011-the-knowledge-map-groups-files-by-load-condition-with-any-content-as-the-baseline.md) | The knowledge map groups files by load condition, with `any content` as the baseline. |
