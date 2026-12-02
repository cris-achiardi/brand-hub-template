# ADR NNNN — <title stating the decision>

<!--
  Title rule: the reader learns the decision from the title alone, not just the topic.
    good: "Private client material never enters the repo"
    bad:  "Privacy"
  `pnpm adr-index` reads this H1 (minus the "ADR NNNN — " prefix) into the index.
-->

- **Status:** Draft
- **Date:** YYYY-MM-DD
- **Deciders:** <who actually decided: a name or a team, not "the project">
- **Tags:** <comma-separated, e.g. repo-structure, knowledge, skills, privacy, governance>
- **Related:** [ADR NNNN — Title](./NNNN-kebab-title.md) <!-- omit the line if there are none -->

<!-- `pnpm adr-index` reads the Status line above into the index. Change status here, never in the table. -->

## Context

What is true today, and what forces a decision. **Evidence, not narrative**: prefer a measured
number to an adjective, and say where it came from (an issue, a research doc, a path in the
repo). If the evidence lives in `docs/research/`, link it rather than re-measuring. A claim with no
source is labelled as an assumption.

State the constraint that makes this hard. A decision with no tension in it did not need a record.

## Decision

The decision, in the present tense, as a numbered list. Each item is a rule a reader could comply
with or violate.

1. …
2. …

If a rule has a corollary that binds future work, say it here rather than leaving it implied.

## Contract

The realizing specifics live with the code they govern, not here. This table points at them.

| Concern                    | Where                                         |
| -------------------------- | --------------------------------------------- |
| <what the artifact is for> | `path/to/artifact`                            |
| Enforcement                | `path/to/gate` (`pnpm <script>`, gated in CI) |

<!-- Name how each contract is enforced, not just where it lives; a contract with no gate is a
     suggestion. If there are no artifacts yet, say so in the table and keep the record Draft. -->

## Consequences

**Positive**

- …

**Negative**

- …

<!--
  A record with no negatives was an announcement, not a decision. Name at least:
    - what this costs, in work or in flexibility
    - what it forecloses
    - how it will fail QUIETLY, since that is the failure nobody catches
-->

## Alternatives considered

**<Alternative>** — why it was not chosen.

<!-- Only where someone would genuinely have chosen differently. Do not pad. -->
