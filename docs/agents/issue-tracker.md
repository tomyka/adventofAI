# Issue tracker

Work is tracked as GitHub issues in **`tomyka/adventofAI`** with the `gh` CLI
(set `GH_HOST=github.com`). The repo is public: issues carry persona names and
data only, never real family data (R-10). When to file and close issues is in
`CLAUDE.md` > Workflow. Copied from `tomyka/mychess` (R-12).

```bash
gh issue view <n> --comments
gh issue list --state open --label size/small
gh issue create --title "..." --label size/small,area/day-page,role/web-dev
```

## Structure

- **Epic** (`epic`): a body with goal, scope and non-goals; its tasks are
  GitHub **sub-issues**
  (`gh api -X POST repos/tomyka/adventofAI/issues/<epic>/sub_issues -F sub_issue_id=<issue id>`,
  where the id is `gh api repos/tomyka/adventofAI/issues/<n> --jq .id`).
- A task body starts with `Part of #<epic>.` and ends with acceptance
  criteria. The closing comment cites the commit range and the CI result.
- A persona run is one epic; the lead groups the testers' findings into
  sub-issues and puts every question the rulings do not answer into one
  "owner rulings needed" sub-issue.

## Labels

| Label | Meaning |
| --- | --- |
| `epic` | groups tasks as sub-issues |
| `size/small` | self-contained, implementation-ready |
| `size/large` | brainstorm -> spec -> plan before code |
| `area/*` | day-page, home, admin, scoring, treats, auth, copy, ux, infra, content |
| `persona/*` | elze, matas, ugne, rasa, algirdas: which persona journey it affects or came from |
| `role/*` | the agent role that owns it (lead, architect, db-dev, web-dev, ux-designer, qa, security-reviewer, devops) |
| `bug` | something that works wrongly |
| `blocked` | waiting on something outside the issue; the comment says what |
| `parked` | lowest priority, set by the owner; only the owner removes it |

Commit messages reference the issue: `Treats keep their count when renamed (#4)`.
