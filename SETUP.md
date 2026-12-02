# Setting up a brand hub from this template

A checklist for turning `brand-hub-template` into one brand's repo. Work top to bottom; each step
says how to tell it is done. Delete this file (or keep it as a record) when every box is ticked.

## 1. Create the repo

- [ ] On GitHub, **Use this template** → create the new repo → clone it.
- [ ] `corepack enable && pnpm install`, then run the full check list in step 9 once. It should be
      green before you change anything, so later failures are yours.

## 2. Fill the text placeholders

Two placeholders live in Markdown only. Nothing parses them, so the build passes with them in place.

| Placeholder       | Replace with                                                                 |
| ----------------- | ---------------------------------------------------------------------------- |
| `{{BRAND_NAME}}`  | The brand's name                                                             |
| `{{BRAND_OWNER}}` | Whoever edits knowledge and signs files off (sets `confirmed`, `evidence: decided`) |

- [ ] Find them: `git grep -n -F -e '{{BRAND_NAME}}' -e '{{BRAND_OWNER}}'`
- [ ] Replace each one. Done when that command prints only lines in this file. (A plain
      `git grep '{{'` also finds GitHub Actions expressions like `${{ github.ref }}` in
      `.github/workflows/checks.yml`; those are not placeholders and stay.)

## 3. Rename the package scope

`@brand/knowledge` is a working default so the template builds. Rename it if you want your own
scope (e.g. `@acme/knowledge`):

- [ ] `packages/knowledge/package.json` (`name`)
- [ ] `.github/workflows/checks.yml` (the `--filter` and the `import()` in the export check)
- [ ] `packages/knowledge/README.md` and the root `README.md`
- [ ] Root `package.json` `name` (`brand-hub`), if you want
- [ ] `pnpm install` to refresh `pnpm-lock.yaml`, and commit the lockfile.
- [ ] Done when `git grep -n '@brand/'` prints nothing (except this file).

## 4. Private reference material

- [ ] Put the raw source export in `docs/references/private/` (already gitignored). Or rename the
      folder in `.gitignore` and the root `README.md`, keeping one rule that covers the whole folder.
- [ ] Check it is ignored: `git status` does not list it, and `git check-ignore -v <a file in it>`
      names the `.gitignore` rule.

## 5. Set the taxonomy

The vocabularies in `knowledge/taxonomy.md` are a seed. Replace them with the brand's own. Every
vocabulary lives in three places that must agree:

| File                                    | What to change                                        |
| --------------------------------------- | ----------------------------------------------------- |
| `knowledge/taxonomy.md`                 | the value tables, rule 4 (folder ⇄ scope/project), the example headers |
| `knowledge/taxonomy.schema.json`        | the matching `enum` arrays                            |
| `packages/knowledge/src/frontmatter.ts` | the matching `as const` arrays                        |

Also in `packages/knowledge/src/map.ts`: `CHANNEL_LABELS` (how each channel is named in the map)
and `FOLDER_ORDER` (which folders sort first inside a map group).

- [ ] Done when `pnpm taxonomy:check`, `pnpm taxonomy:test` and `pnpm test` pass. The tests in
      `scripts/taxonomy-check.test.mjs` and `packages/knowledge/src/*.test.ts` use seed values;
      update the ones that name a value you removed.

## 6. Replace the example knowledge

- [ ] Rename `knowledge/example-project/` to a real project, and rename the `example-project`
      value with it in all three vocabulary files (step 5).
- [ ] **No project yet?** Delete the folder but keep `example-project` in the `project` vocabulary
      until the first real project replaces it. Do not empty the list: JSON Schema rejects an
      empty `enum`, and every check that reads knowledge then fails with "enum must have non-empty
      array", even with only `brand/` files. (Dropping the `project` field altogether is a schema
      change to `taxonomy.md`, `taxonomy.schema.json`, `frontmatter.ts` and the tests; record it
      as an ADR superseding 0010 decision 3.)
- [ ] Rewrite `knowledge/brand/principles.md`, `voice-and-tone.md` and `anti-patterns.md`, or
      replace them. Set `status`, `evidence` and `confirmed` honestly and drop the placeholder `note`.
- [ ] Follow [`knowledge/README.md`](./knowledge/README.md) for every new file.

## 7. Regenerate

- [ ] `pnpm knowledge:map` and `pnpm adr-index`, and commit the results with the change.

## 8. Review the inherited decisions

ADRs 0001 to 0011 in [`docs/ADR/`](./docs/ADR/README.md) arrive as **Proposed**.

- [ ] Replace `Deciders: brand-hub-template (inherited); confirm at setup` with who actually decided.
- [ ] For each record: move it to **Accepted** (its Contract rows exist and their gates run), edit
      it (allowed before v0), or supersede it with a new record (the `decide` skill does this).
- [ ] Check ADR 0004's assumption about the brand owner editing Markdown in git. If it is false,
      that record is the first to revisit.
- [ ] `pnpm adr-index` after any status change.

## 9. Run every check

The same steps as CI, from the repo root:

```bash
pnpm install --frozen-lockfile
pnpm adr-index:check
pnpm adr-index:test
pnpm taxonomy:check
pnpm taxonomy:test
pnpm lint
pnpm format:check
pnpm build
pnpm typecheck
pnpm test
pnpm knowledge:map:check
# plus the package-export check: see the step after `pnpm build` in .github/workflows/checks.yml
```

- [ ] All green, locally and on the first pull request.
