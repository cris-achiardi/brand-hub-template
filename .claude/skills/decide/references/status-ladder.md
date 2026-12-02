# Status ladder

```
Draft -> Proposed -> Accepted -> (Superseded by NNNN | Deprecated)
```

| Status                 | Means                                                                 | Promote when                                                |
| ---------------------- | --------------------------------------------------------------------- | ----------------------------------------------------------- |
| **Draft**              | Being worked out. Edited freely.                                      | —                                                           |
| **Proposed**           | Ready for a decision, awaiting one. Use when a human has to sign off. | someone with the authority agrees                           |
| **Accepted**           | Decided **and enforced in code**.                                     | the Contract table points at something that exists and runs |
| **Superseded by NNNN** | A later record replaced it. The text stays as written.                | never edit it: write the replacement                        |
| **Deprecated**         | No longer applies and nothing replaces it.                            | rare; usually you supersede instead                         |

The status lives in the record's `- **Status:**` line and nowhere else. `pnpm adr-index` copies it
into the index; `pnpm adr-index:check` fails CI if the index is stale.

## The Accepted bar

**A decision nobody has implemented is a Draft, however confident it sounds.**

Without this rule, ADRs accumulate as a wish list and a reader cannot tell which records describe
the repo and which describe an intention. With it, `Accepted` means "this is how the repo actually
works".

Before promoting, open the `## Contract` table and check that each path exists and each named gate
runs. A row that says "none: reviewed by hand" does not block Accepted, but say so in the record.

## Pre-v0

Until the first release there is nothing downstream to protect, so:

- ADRs are **edited in place**. Decisions can still move.
- Most stay **Draft**, and that is the healthy state, not a backlog.
- Only decisions already enforced in code are Accepted.

At v0, `Accepted` becomes immutable: supersede, don't edit.

## Superseding

1. Write the new record. Its Context explains **what changed**, not just what the new decision is.
   A supersession that does not say why the old reasoning stopped holding is unreadable in a year.
2. Set the old record's status to `Superseded by NNNN`, linked, in the old record.
3. **Leave the old text alone.** It is the record of what was decided and why.
4. Run `pnpm adr-index`; the old row's status updates and the new row appears.
