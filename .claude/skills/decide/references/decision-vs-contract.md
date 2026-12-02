# Decision vs contract: where the line falls

> **An ADR records the decision and stays stable. The specifics that realize it are its
> contracts, they live with the code they govern, and the record _links_ them.**

## Why

Contracts change on the implementation's schedule: a schema gains a field, a script gets a new
check, a README grows a section. If those specifics live inside the record, every one of those
changes is an edit to the decision, and a record that is edited constantly is one nobody trusts to
still mean what it said.

## The test

Ask: **if this changed, would the decision have changed?**

- No → it is a contract. Link it from the `## Contract` table.
- Yes → it is part of the decision. Write it in `## Decision`.

Adding a pattern to `.gitignore` does not change the decision "the raw source export stays local".
So `.gitignore` is a contract. Deciding that the _whole_ export is ignored, rather than some of its
folders, does change the decision, so it belongs in the record.

## Worked example

From ADR 0003 (the raw source export stays local):

| Belongs in the **record**                                         | Belongs in the **Contract table**                         |
| ----------------------------------------------------------------- | --------------------------------------------------------- |
| "The raw source export is a frozen local archive, never tracked" | `.gitignore` (`docs/references/private/`) |
| "Content moves into `knowledge/` by rewriting, never by copying"  | root `README.md`, "Private reference material"            |
| "`knowledge/` is the single source of truth"                      | `knowledge/README.md`                                     |

The left column is **rules**, the right column is **files**. If the left column has a file path in
it, or the right column has a sentence in it, the line is in the wrong place.

## Name the enforcement

Always say **how** a contract is enforced, not just where it lives:

| Concern     | Where                                                   |
| ----------- | ------------------------------------------------------- |
| Enforcement | `scripts/adr-index.mjs` (`pnpm adr-index:check`, in CI) |
| Enforcement | none: reviewed by hand                                  |

A contract with no gate is a suggestion, and the record should say which of the two it is.

## The failure mode to watch for

Erosion is gradual: one convenient detail at a time, each reasonable on its own. A record that
started as a decision becomes a specification, then stale, then misleading. The moment you want to
paste a schema fragment or a folder listing "so it is all in one place", that is the erosion
starting.
