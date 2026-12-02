# ADR 0003 — The raw source export stays local; the knowledge base is the single source of truth

- **Status:** Proposed
- **Date:** 2026-12-02
- **Deciders:** brand-hub-template (inherited); confirm at setup
- **Tags:** knowledge, privacy, repo-structure
- **Related:** [ADR 0001 — The repo is organised in separate layers, and each layer describes itself](./0001-the-repo-is-organised-in-separate-self-describing-layers.md), [ADR 0002 — Private customer and client material never enters the repo](./0002-private-customer-and-client-material-never-enters-the-repo.md), [ADR 0010 — Every knowledge file carries a frontmatter header from a controlled taxonomy, and cross-links use ids](./0010-knowledge-files-carry-a-frontmatter-header-from-a-controlled-taxonomy-and-link-by-id.md)

## Context

Inherited from `brand-hub-template`. The record states the decision the template is built on; review it at setup (see `SETUP.md`) and accept it, edit it, or supersede it.

Brand knowledge usually starts as a raw export from somewhere else: a folder of documents, an
earlier set of agent skills, notes from another tool. Parts of it are private ([ADR 0002 — Private customer and client material never enters the repo](./0002-private-customer-and-client-material-never-enters-the-repo.md)).

If the export is tracked in git next to `knowledge/`, there are two copies of the same facts, and
nobody can tell which one to edit. An edit to the export silently never reaches the knowledge base,
or the reverse. Ignoring only the private parts would keep that second copy.

## Decision

1. The raw source export is a **frozen local archive** at `docs/references/private/`. Its whole
   directory is gitignored and it is never tracked, in part or in full.
2. `knowledge/` is the **single source of truth** for the brand's knowledge. Skills and apps read
   knowledge, never the export.
3. Content moves from the export into `knowledge/` deliberately, by rewriting it into the knowledge
   format, never by copying files or folders across.
4. The export is not edited. A correction is made in `knowledge/`.

## Contract

| Concern                           | Where                                          |
| --------------------------------- | ---------------------------------------------- |
| The export is ignored as a whole  | `.gitignore` (`docs/references/private/`)      |
| The rule stated for contributors  | root `README.md`, "Private reference material" |
| The knowledge base and its format | `knowledge/README.md`, `knowledge/taxonomy.md` |
| Enforcement of rules 2-4          | none: reviewed by hand                         |

## Consequences

**Positive**

- One place to edit. A fact has one home, so there is no question of which copy is current.
- Removes the privacy risk of the export wholesale, not folder by folder.

**Negative**

- The export exists only on the machines that already have it. A new collaborator cannot see the
  source a knowledge file was derived from, and if every local copy is lost, so is the archive.
- Migration is manual work: every piece of knowledge has to be rewritten into `knowledge/` before
  skills or apps can use it.
- Provenance is weak: a knowledge file can name its source in `source:`, but cannot link to it,
  because that link would resolve on almost no machine.
- It will fail quietly if someone keeps editing their local export and treats it as current;
  nothing compares the two.

## Alternatives considered

**Track the non-private parts of the export.** Rejected: it keeps two copies of the same knowledge
in the repo, which is the drift this decision exists to prevent.

**Keep the export outside the repo.** Satisfies rule 1 equally. Not the default because a known path
inside the checkout lets the person migrating it reference it next to `knowledge/`.
