# {{BRAND_NAME}} brand hub

> **This repo is unfilled on purpose.** It was created from `brand-hub-template`: the machinery
> (workspace, knowledge reader, map generator, ADR index, CI checks) works, but the content is
> placeholder and `{{…}}` markers are still in the text. **Start with [`SETUP.md`](./SETUP.md).**

A pnpm monorepo that holds what is true about {{BRAND_NAME}} as plain Markdown, the procedures
agents follow to use it, and the decisions behind how it all works.

## Layers

The repo is split into layers, and each one has its own entry doc
([ADR 0001](./docs/ADR/0001-the-repo-is-organised-in-separate-self-describing-layers.md)):

| Layer     | Location          | Holds                                                 | Start at                                           |
| --------- | ----------------- | ----------------------------------------------------- | -------------------------------------------------- |
| Knowledge | `knowledge/`      | Reference content: what is true, not what to do.      | [`knowledge/README.md`](./knowledge/README.md)     |
| Skills    | `.claude/skills/` | Procedures: steps, order, done-criteria.              | `.claude/skills/<name>/SKILL.md`                   |
| Decisions | `docs/ADR/`       | One decision per record, with its context and costs.  | [`docs/ADR/README.md`](./docs/ADR/README.md)       |
| Evidence  | `docs/research/`  | Measurements and inventories; ends in open questions. | [`docs/research/README.md`](./docs/research/README.md) |
| Apps      | `apps/`           | Deployable applications (shared code in `packages/`). | this file                                          |

## Requirements

- Node.js 24 (see `.nvmrc`)
- pnpm 10 (`corepack enable` picks up the version pinned in `package.json`)
- Two TypeScript versions, on purpose: packages build with TypeScript 7 (`tsc`, also at the root as
  `@typescript/native`), while the root `typescript` is an alias of `@typescript/typescript6`
  because typescript-eslint needs the compiler API that TS 7 does not ship. Drop the alias once
  typescript-eslint supports TS >= 7.1.

## Layout

```
apps/                # deployable applications (empty in the template)
packages/knowledge/  # @brand/knowledge: typed reader for knowledge/ and the map generator
knowledge/           # the knowledge base (content)
docs/ADR/            # decision records and their generated index
docs/research/       # evidence that decisions rest on
scripts/             # repo checks: ADR index, taxonomy
.claude/skills/      # agent procedures (the `decide` skill ships with the template)
```

## Commands

```bash
pnpm install               # install all workspace deps
pnpm build                 # build every package
pnpm typecheck             # typecheck every package
pnpm test                  # run every package's tests
pnpm lint                  # ESLint on scripts/ and every package
pnpm format:check          # Prettier on code and config (Markdown is excluded)
pnpm knowledge:map         # regenerate knowledge/knowledge-map.md
pnpm adr-index             # regenerate the ADR index in docs/ADR/README.md
pnpm --filter <name> <script>   # run a script in one package
```

CI (`.github/workflows/checks.yml`) runs the `:check` and `:test` variants of these, plus lint,
format, build, typecheck and test. New packages extend `tsconfig.base.json` from the repo root.

## Private reference material

`docs/references/private/` is for the raw source export the knowledge base is built from (old
documents, earlier skills, notes from other tools). The whole directory is gitignored and exists
only on local machines, as a frozen archive. It must never be tracked: material like this usually
holds customer or client names, emails and private document IDs
([ADR 0002](./docs/ADR/0002-private-customer-and-client-material-never-enters-the-repo.md)).

The knowledge base in `knowledge/` is the single source of truth. Content moves from the export
into `knowledge/` deliberately, by rewriting it, never by copying the export
([ADR 0003](./docs/ADR/0003-the-raw-source-export-stays-local-and-knowledge-is-the-source-of-truth.md)).
