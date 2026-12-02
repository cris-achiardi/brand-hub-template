# @brand/knowledge

The typed reader for the repo's [`knowledge/`](../../knowledge/README.md) folder. It is the single
read path for the knowledge map generator and for any later consumer (a CLI, an MCP server, an
app): they all load entries through `loadKnowledge`, so header parsing, validation and filtering are
written once.

This package holds code only. The content lives in `knowledge/` (ADR 0009). To add or edit
knowledge files, follow [`knowledge/README.md`](../../knowledge/README.md); the header fields and
their allowed values are in [`knowledge/taxonomy.md`](../../knowledge/taxonomy.md).

## API

```ts
import { loadKnowledge, KnowledgeError } from '@brand/knowledge';

const knowledge = await loadKnowledge(); // or loadKnowledge({ root: '/path/to/knowledge' })

knowledge.list(); // Entry[], sorted by id
knowledge.get('brand-voice-and-tone'); // Entry | undefined
knowledge.filter({ channel: 'social', status: 'final' }); // Entry[], sorted by id
```

```ts
interface Entry {
  id: string;
  path: string; // relative to the knowledge root, POSIX separators: "brand/voice-and-tone.md"
  frontmatter: Frontmatter; // the validated header
  body: string; // the Markdown after the header
  sections: string[]; // text of each `## ` heading, in order, ignoring fenced code blocks
}
```

### Rules

- **Root.** Defaults to the repo's `knowledge/` folder, resolved from this package's location, not
  from `process.cwd()`. Exported as `DEFAULT_ROOT`.
- **Entries.** Every `*.md` file inside a subfolder of the root, at any depth. Files directly in the
  root (`README.md`, `taxonomy.md`, `knowledge-map.md`) are not entries.
- **Empty root.** A root with no entries loads as an empty `Knowledge`; no error.
- **Validation.** Each header is validated against the root's `taxonomy.schema.json` (Ajv, JSON
  Schema 2020-12, the same settings as `scripts/taxonomy-check.mjs`). `loadKnowledge` rejects with a
  `KnowledgeError` when a header is missing, is not parseable YAML, is not a mapping of fields, or
  fails the schema. `error.path` is the file (relative to the root) and `error.fields` lists the
  failing header fields; both are also in `error.message`.
- **Duplicate ids.** Rejected with a `KnowledgeError` naming both files.
- **Filters.** Keys are ANDed; omitted keys match everything. `type`, `status`, `scope` and
  `project` match exactly. `tag` matches when the entry's `tags` include it. `channel` matches when
  the entry's `channel` includes it **or** is `[all]`.

Not checked here (no knowledge validator exists yet): `id` equals `<folder>-<filename>`, `related`
ids resolve, `scope`/`project` match the folder, private-data patterns, and plain-language error
messages.

### Types

`Frontmatter` is hand-written from `knowledge/taxonomy.schema.json`. Each vocabulary is exported as
an `as const` array (`ENTRY_TYPES`, `SCOPES`, `PROJECTS`, `STATUSES`, `AUDIENCES`, `CHANNELS`,
`EVIDENCE`, `TAGS`) with its union type derived from it (`EntryType`, `Scope`, ...). A drift test
fails if any array or the set of header keys stops matching the schema, so a taxonomy change must
update `src/frontmatter.ts` in the same commit.

## Development

Sources are erasable-syntax TypeScript (`erasableSyntaxOnly`), so Node 24 runs them and their tests
directly, with no build step or loader. `tsc` (TypeScript 7) compiles `src/` to `dist/` (JS and
`.d.ts`) for consumers of the package export.

From the repo root (`pnpm -r` runs every package) or from this folder:

| Command          | What it does                                            |
| ---------------- | ------------------------------------------------------- |
| `pnpm build`     | `tsc` to `dist/`                                        |
| `pnpm typecheck` | `tsc --noEmit`, tests included                          |
| `pnpm lint`      | ESLint, with the root `eslint.config.mjs`               |
| `pnpm test`      | `node --test` on `src/**/*.test.ts`                     |

Tests run against the fixtures in `test/fixtures/`, never against the real `knowledge/` content
(one test only checks that the default root loads). Each fixture folder is a knowledge root: `valid/`
holds entries across two scope folders plus root-level files that must be skipped; every other
folder holds one invalid case. Tests copy a fixture root to a temp folder together with the real
`knowledge/taxonomy.schema.json`, so the fixtures are always checked against the schema the repo
ships. To add a case, add a folder (or a file in `valid/`) and a test in `src/reader.test.ts`.
