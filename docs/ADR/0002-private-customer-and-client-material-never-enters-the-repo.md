# ADR 0002 — Private customer and client material never enters the repo

- **Status:** Proposed
- **Date:** 2026-12-02
- **Deciders:** brand-hub-template (inherited); confirm at setup
- **Tags:** privacy, governance
- **Related:** [ADR 0003 — The raw source export stays local; the knowledge base is the single source of truth](./0003-the-raw-source-export-stays-local-and-knowledge-is-the-source-of-truth.md)

## Context

Inherited from `brand-hub-template`. The record states the decision the template is built on; review it at setup (see `SETUP.md`) and accept it, edit it, or supersede it.

A brand's knowledge is usually derived from private material: customer conversations, client
work, emails, internal documents. That material often contains names, email addresses, message
bodies and IDs or links to private documents in other tools.

A commit is hard to take back: once pushed, the data is in every clone and in the remote's
history, and removing it needs a history rewrite on every copy. A single `git add .` on an
unignored folder is enough to commit it.

The repo is shared with people and agents who must not see this data, and agents read whatever is
in the working tree. The constraint is that the knowledge is derived from exactly this material.

## Decision

1. Private customer and client material never enters the repo: no customer or client names, email
   addresses, email or message bodies, feedback written to an individual, or IDs and links to
   private documents in other tools. This covers every tracked file, commit message, PR body, issue
   and review comment.
2. Knowledge derived from private material is written as generalised reference (a pattern, a
   rubric, an anonymised example written fresh), never copied or lightly edited from the source.
3. Private material that must sit inside the working tree is gitignored by a rule that covers its
   whole directory, not by individual file names.
4. If private material is ever committed, it is treated as an incident: the history is rewritten
   and the remote is cleaned, rather than deleting the file in a new commit.

## Contract

| Concern                                 | Where                                          |
| --------------------------------------- | ---------------------------------------------- |
| The private export is ignored as a whole | `.gitignore` (`docs/references/private/`)     |
| Where private material lives and why    | root `README.md`, "Private reference material" |
| Enforcement of rule 1 beyond the export | none: reviewed by hand                         |

## Consequences

**Positive**

- The repo can be shared with collaborators and agents without vetting each file for personal
  data.
- One clear rule for reviewers: a name, an email or a private ID in a diff is a defect, whatever
  the file.

**Negative**

- Writing knowledge costs more: every fact drawn from client work has to be generalised by hand,
  which is slower than copying a real example and loses some of its specificity.
- Real examples are often the best teaching material, and this forecloses using them verbatim.
- Only the export directory is enforced mechanically. A real customer name pasted into a knowledge
  file, a commit message or a PR comment passes every gate. It will fail quietly, and the cost of
  catching it late is a history rewrite.

## Alternatives considered

**Ignore only the subfolders of the export known to hold private data.** Rejected because it
protects named folders, not the data: a private file outside those folders, or a folder renamed in
the next export, would be tracked. See [ADR 0003 — The raw source export stays local; the knowledge base is the single source of truth](./0003-the-raw-source-export-stays-local-and-knowledge-is-the-source-of-truth.md) for the decision to keep the whole export local.
