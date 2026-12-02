# Knowledge taxonomy

Every file in `knowledge/` starts with a YAML frontmatter header built from the fields and
vocabularies below. The loader, the knowledge map and anything else that reads the knowledge base
filter on these values, so a value that is not listed here is an error.

This file is the human source of truth. `taxonomy.schema.json` (JSON Schema draft 2020-12) mirrors
it for machines, and `packages/knowledge/src/frontmatter.ts` mirrors it for TypeScript. The three
must agree; `pnpm taxonomy:check` and the package's drift tests fail when they don't (see
[Checking this file](#checking-this-file)).

The **fields** are part of the template's design (ADR 0010). The **vocabularies** are a starting
seed shipped by `brand-hub-template`: {{BRAND_NAME}} owns them and is expected to replace them. See
[Adding values later](#adding-values-later).

## Fields

| Field          | Type     | Required        | Rule                                                                                         |
| -------------- | -------- | --------------- | -------------------------------------------------------------------------------------------- |
| `id`           | string   | yes             | `^[a-z0-9]+(-[a-z0-9]+)*$`; equals `<folder>-<filename-without-.md>`; unique                 |
| `title`        | string   | yes             | Human-readable title                                                                         |
| `description`  | string   | yes             | One sentence; reused verbatim by the knowledge map                                           |
| `type`         | enum     | yes             | One value from [`type`](#type)                                                               |
| `scope`        | enum     | exactly one of… | `org-wide` (see [`scope` / `project`](#scope--project))                                      |
| `project`      | enum     | …these two      | One value from [`project`](#scope--project)                                                  |
| `status`       | enum     | yes             | One value from [`status`](#status)                                                           |
| `audience`     | enum[]   | yes             | One or more values from [`audience`](#audience)                                              |
| `channel`      | enum[]   | yes             | One or more values from [`channel`](#channel); `all` must appear alone                       |
| `load_when`    | string   | yes             | Short trigger phrase; becomes the map's load condition. `any content` is reserved (below)    |
| `tags`         | string[] | yes             | 3–6 items, kebab-case, unique, from the [tag seed list](#tags)                               |
| `related`      | string[] | no              | Ids of other entries; each must resolve to an existing `id`                                  |
| `evidence`     | enum     | yes             | One value from [`evidence`](#evidence)                                                       |
| `source`       | string   | no              | Where the content came from (a path in the private export, a document title), for traceability |
| `last_updated` | date     | yes             | A real calendar date, `YYYY-MM-DD` (`2026-02-31` is rejected)                                |
| `confirmed`    | date     | no              | A real calendar date, `YYYY-MM-DD`: the day {{BRAND_OWNER}} signed the file off. Empty or absent = not yet confirmed |
| `note`         | string   | no              | A flag for anything a reader could easily misread                                            |

No other fields are allowed. A misspelt field (`tag:` for `tags:`) is an error, not a silent extra.
To add a field, add it here, in the schema and in `frontmatter.ts` in the same change.

### The reserved `load_when` value: `any content`

`load_when: any content` marks a file as part of the **always-load baseline**: an agent reads it for
every task. In the knowledge map these files are grouped first, under `### Load for any content`,
and they make up the first row of the signal table. The match ignores case and surrounding spaces
(`Any content` counts), but nothing else: "Writing or reviewing any content" is an ordinary
condition with its own group. Use it only for files every task needs; each one is loaded into every
task. The schema does not change: `load_when` stays a free string. Recorded in
[ADR 0011](../docs/ADR/0011-the-knowledge-map-groups-files-by-load-condition-with-any-content-as-the-baseline.md).

### Rules the schema cannot express

These are cross-file rules. The reader rejects duplicate ids; the others are not checked by any
gate yet and are reviewed by hand:

1. `id` equals `<folder>-<filename-without-.md>`, e.g. `knowledge/brand/voice-and-tone.md` →
   `brand-voice-and-tone`.
2. Every `id` is unique across `knowledge/` (checked by the reader).
3. Every entry in `related` is the `id` of an existing file.
4. The folder and `scope`/`project` agree:

   | Folder             | Allowed                    |
   | ------------------ | -------------------------- |
   | `brand/`           | `scope: org-wide`          |
   | `example-project/` | `project: example-project` |

## Vocabularies

Each table below is read by `pnpm taxonomy:check` and compared with the schema. Keep one value per
row, in backticks, in the first column.

### `type`

What kind of knowledge the file holds. Pick the one an agent would use to decide whether to load it.

| Value          | Meaning                                                                |
| -------------- | ---------------------------------------------------------------------- |
| `principle`    | A belief that governs all of the brand's work                          |
| `voice`        | How the brand sounds: tone, rhythm, structural patterns of its writing |
| `anti-pattern` | What never to do in the brand's writing or products                    |
| `positioning`  | Who the brand is for, what it stands for, how it differs               |
| `product`      | A one-pager or overview of something the brand offers                  |
| `reference`    | Source material to look things up in, not rules (archives, glossaries) |

### `scope` / `project`

Which part of the brand's work the file belongs to. A file has **exactly one** of the two fields,
never both and never neither.

`scope` is for standing guidance that applies everywhere:

| Value      | Meaning                                                |
| ---------- | ------------------------------------------------------ |
| `org-wide` | Applies to all of the brand's work (voice, principles) |

`project` is for material tied to one piece of work:

| Value             | Meaning                                                        |
| ----------------- | -------------------------------------------------------------- |
| `example-project` | Placeholder project shipped by the template. Replace or remove |

The folder decides which values are allowed: see rule 4 under
[Rules the schema cannot express](#rules-the-schema-cannot-express).

### `status`

How far an agent should trust the file. {{BRAND_OWNER}} sets it.

| Value   | Meaning                                                                  |
| ------- | ------------------------------------------------------------------------ |
| `final` | This is right. Use it as the rule.                                       |
| `wip`   | True today but still changing. Use it, and flag anything that looks off. |
| `draft` | A rough idea or early version. Don't treat it as the brand's position.   |

`status`, `confirmed` and `evidence` answer three different questions and stay separate: how
finished the file is (`status`), when {{BRAND_OWNER}} signed it off (`confirmed`), and whether its
content was stated by {{BRAND_OWNER}} or inferred from existing material (`evidence`).

### `audience`

Who the content is ultimately for.

| Value       | Meaning                                     |
| ----------- | ------------------------------------------- |
| `customers` | People who buy or use what the brand offers |
| `team`      | People who work for or with the brand       |
| `everyone`  | Both of the above                           |

### `channel`

Where content built from this file ends up.

| Value        | Meaning                                            |
| ------------ | -------------------------------------------------- |
| `all`        | Every channel. Must appear alone: `channel: [all]` |
| `social`     | Social media posts                                 |
| `newsletter` | The newsletter                                     |
| `email`      | Email marketing and announcements                  |
| `website`    | Website and landing pages                          |
| `sales`      | Proposals, decks and other sales material          |

### `evidence`

Where the content comes from.

| Value      | Meaning                                            |
| ---------- | -------------------------------------------------- |
| `decided`  | {{BRAND_OWNER}} stated or confirmed it             |
| `observed` | Inferred from existing material; not yet confirmed |

### Tags

`tags` holds 3–6 kebab-case values (`^[a-z0-9]+(-[a-z0-9]+)*$`), no duplicates, taken from the seed
list below.

| Value             | Covers                                      |
| ----------------- | ------------------------------------------- |
| `voice`           | How the brand sounds                        |
| `positioning`     | What the brand stands for and who it serves |
| `audience`        | Who the content is for                      |
| `messaging`       | Key messages and claims                     |
| `writing-craft`   | How the brand's writing is built            |
| `visual-identity` | The brand's visual direction                |
| `naming`          | Names, terms and vocabulary the brand uses  |
| `product`         | What the brand offers                       |

## Corrections inside a file

Dated corrections stay in the body, where the corrected text is, as a callout:

```markdown
> **Corrected 2026-01-15:** The question closer holds for the newsletter, not for social posts.
```

Each correction also bumps `last_updated`.

A `> **Confirmed YYYY-MM-DD:** …` callout, in the same place and shape, records a statement
{{BRAND_OWNER}} confirmed on that date without changing it.

## Adding values later

The vocabularies are expected to grow, and the seed values are expected to be replaced.

- **Adding a value** (a new type, channel, tag or project) is an edit to this file, to
  `taxonomy.schema.json` and to `packages/knowledge/src/frontmatter.ts` in the same change. Ids are
  built from folder and file name, not from any vocabulary value, so existing files are not
  renamed. A new channel can also get a label in `CHANNEL_LABELS` (`packages/knowledge/src/map.ts`);
  without one the map capitalises the value.
- **Adding a folder** adds a `project` (or `scope`) value and a row to rule 4. Existing folders and
  ids don't change.
- **Removing or renaming a value** is the only change that touches existing files: every file using
  it must be updated in the same change, or the reader rejects it.

## Example headers

One filled-in header per `type`. `pnpm taxonomy:check` validates every `yaml` block in this section
against the schema. The comment on the first line is the file's path.

### `principle`

```yaml
# knowledge/brand/principles.md
id: brand-principles
title: Brand principles
description: The principles that govern every piece of the brand's content.
type: principle
scope: org-wide
status: wip
audience: [everyone]
channel: [all]
load_when: Writing or reviewing any content for the brand
tags: [positioning, messaging, voice]
related: [brand-voice-and-tone]
evidence: decided
source: brand guidelines, section 1
last_updated: 2026-01-15
```

### `voice`

```yaml
# knowledge/brand/voice-and-tone.md
id: brand-voice-and-tone
title: Voice and tone
description: How the brand sounds, and how its tone shifts by situation.
type: voice
scope: org-wide
status: final
audience: [everyone]
channel: [all]
load_when: Writing any content in the brand's voice
tags: [voice, writing-craft, messaging]
related: [brand-principles, brand-anti-patterns]
evidence: decided
last_updated: 2026-01-15
confirmed: 2026-01-15
```

### `anti-pattern`

```yaml
# knowledge/brand/anti-patterns.md
id: brand-anti-patterns
title: Writing anti-patterns
description: Phrasings and structures that make a draft read as off-brand or generic.
type: anti-pattern
scope: org-wide
status: final
audience: [everyone]
channel: [all]
load_when: Checking a draft before it goes to review
tags: [writing-craft, voice, naming]
related: [brand-voice-and-tone]
evidence: decided
last_updated: 2026-01-15
note: Rules dated 2026-01-15 came from flagged live drafts.
```

### `positioning`

```yaml
# knowledge/brand/positioning.md
id: brand-positioning
title: Positioning
description: Who the brand is for, what it stands for and how it differs.
type: positioning
scope: org-wide
status: wip
audience: [customers]
channel: [social, website, sales]
load_when: Explaining what the brand does or who it is for
tags: [positioning, audience, messaging]
related: [brand-principles]
evidence: observed
last_updated: 2026-01-15
```

### `product`

```yaml
# knowledge/example-project/overview.md
id: example-project-overview
title: Example project overview
description: What the example project is, who it is for and the job it does.
type: product
project: example-project
status: draft
audience: [customers]
channel: [website, sales]
load_when: Working on the example project or its marketing
tags: [product, audience, messaging]
evidence: observed
last_updated: 2026-01-15
note: Placeholder shipped by brand-hub-template.
```

### `reference`

```yaml
# knowledge/brand/glossary.md
id: brand-glossary
title: Glossary
description: Terms the brand uses, with the meaning it gives each one.
type: reference
scope: org-wide
status: wip
audience: [everyone]
channel: [all]
load_when: Checking that a term is used the brand's way
tags: [naming, voice, writing-craft]
evidence: observed
last_updated: 2026-01-15
confirmed:
```

## Checking this file

```bash
pnpm taxonomy:check
```

It checks that every vocabulary table above matches the enums in `taxonomy.schema.json`, and that
every example header validates against the schema. Run it after any change to this file or the
schema.
