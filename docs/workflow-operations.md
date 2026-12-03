# Workflow and release operations

[← README](../README.md) · [Template development](template-development.md)

This repository is the canonical source of **thin workflow callers** in [`.github/workflows/`](../.github/workflows/). Their implementations and the cross-repository synchronization controller are maintained in [moyarich/reusable-workflows](https://github.com/moyarich/reusable-workflows).

## Before enabling releases

> [!CAUTION]
> Templates include **examples**, not production-ready publishing settings. Keep automated release and publish workflows disabled or in dry-run mode until you've reviewed their configuration.

Check the following for each destination repository:

- Package selectors and publishable workspaces
- Release triggers, versioning behavior, and branch names
- Registry credentials, secrets, and workflow permissions
- Build paths and generated distribution files
- Compatibility with upstream publishing workflows

## Choose a release workflow

In the GitHub Actions sidebar, choose the workflow by its purpose. These are independent operations, not a mandatory sequence.

| Workflow | Purpose |
| --- | --- |
| **Release / Drafter Auto** | Automatically maintain release notes and drafts on main; manual preview is also available. |
| **Release / Prepare Files PR** | Review version, manifest and lockfile changes before release. |
| **Release / Package Assets** | Resolve versions, validate packages, prepare tags and GitHub releases; retain the draft/finalized choice. |
| **Publish / npm** | Publish prepared npm packages to selected registries and finalize releases after successful publication. |
| **Publish / VS Code** or **Publish / Browser Extension** | Publish extension artifacts to the appropriate stores. |
| **Release / Drafter on PR Merge** | Process merged preparation PRs automatically or replay by number. |
| **Sync / Workflow Packages** | Maintain package selectors. |
| **Release Recovery / ...** | Reset, restore, delete or manage tags when needed. |

Use Prepare Files PR when a version change requires review. If manifests already contain the intended version, use Package Assets directly. Publish npm only when distributing packages. For GitHub-only releases, Package Assets retains `draft: false`.

### Important defaults

| Setting                                    | Behavior                                                                                                                                                   |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `release-prepare-files-pr.yml` version selection | `auto` (default) resolves the initial or next version; `package-json` uses declared versions, `bump` applies the selected SemVer increment, and `exact` uses the requested version  |
| Workspace Tools CLI source                 | Migrated callers use `checkout:upstream;branch:main`, not `checkout:current`, since this template does not contain Workspace Tools                         |
| `check-dist.yml`                           | Opt-in for projects committing build output; it fails with gitignored package `dist/` directories until you track the output or use an artifact-only check |
| `npm run pack:check`                       | Dry-runs packaging for every npm workspace; narrow the selection if needed                                                                                 |

For reproducible releases, pin a published Workspace Tools CLI version or immutable commit rather than a moving branch.

### Changesets and optional release notes

The **Release / Prepare Files PR** dispatch form forwards the following options to the upstream reusable workflow:

| Input | Default | Purpose |
| --- | --- | --- |
| release-engine | native | Choose native or changesets stable release planning |
| changesets-state | empty | Optional verified publication state and reviewed notes JSON |
| changelog | false | Finalize existing Unreleased, reviewed and dependency notes |
| changelog-from-git | false | Include package-scoped Git commit notes; implies changelog |
| changelog-output | file | file, stdout (Markdown) or json (structured notes) |

Example settings for a preview without writing physical changelogs:

```yaml
package: all
release-engine: changesets
version-mode: auto
changelog-from-git: true
changelog-output: json
dry-run: true
```

Choose file to prepare physical CHANGELOG.md files, or stdout/json to leave those files unchanged. Non-file modes return proposed notes in the job summary and prepared-release-notes artifact; json includes structured notes and rendered Markdown. The prepared-release-manifest artifact is independent. Dry-run still prepares changes locally in the disposable runner but never opens a PR. Set dry-run to false to create a review PR. Generated notes are not automatically transferred to release drafts by this caller.

The changelog options require stable Changesets auto/bump mode. Full Git history and matching published tags are needed for Git-derived notes. Newly generated headings use the UTC preparation date. Use verified state JSON for confirmed unpublished packages (null) or approved targets; do not include credentials. The input summary excludes the state JSON from its displayed parameter list.

**Rollout dependency:** [Workspace Tools #158](https://github.com/moyarich/workspace-tools/pull/158) and [Reusable Workflows #371](https://github.com/moyarich/reusable-workflows/pull/371) must land on main before this caller can be activated or distributed, because it references the upstream reusable workflow at main. Keep native defaults for existing consumers. See the [upstream release preparation guide](https://github.com/moyarich/reusable-workflows/blob/main/docs/release-preparation.md).

## Updating callers across repositories

The copy dispatcher in this repository runs **manually**. Merging changes to this template does **not** automatically synchronize other repositories.

1. Update the canonical `.github/workflows/*.yml` caller here and merge your change.
2. Open [Copy files to another repository](https://github.com/moyarich/reusable-workflows-callers/actions/workflows/copy-files-to-another-repository.yml) in this repository.
3. Dispatch with `dry-run: true` to preview the proposed changes. Optionally select a single `owner/repo` destination.
4. When the preview is correct, dispatch with `dry-run: false` to create destination pull requests.
5. Review the destination PRs and CI results before merging.

The default PR mode does **not** directly rewrite a destination's `main` branch.

### How synchronization works

- [Central copy configuration](https://github.com/moyarich/reusable-workflows/blob/main/.github/copy-files-config.yml) defines `source.repository: moyarich/reusable-workflows-callers`, filename patterns, destinations, exclusions, and overrides.
- [The caller-owned copy dispatcher](../.github/workflows/copy-files-to-another-repository.yml) invokes [`reusable_copy-files-to-another-repository.yml`](https://github.com/moyarich/reusable-workflows/blob/main/.github/workflows/reusable_copy-files-to-another-repository.yml).
- [The copier implementation and tests](https://github.com/moyarich/reusable-workflows/tree/main/packages/copy-files-to-another-repository) live upstream.
- Existing selected workflow files are updated and new files are copied. The shared copier retires obsolete release filenames only when their replacements are generated, using exact delete-files paths. Existing open synchronization PRs are reused.
- Per-repository `exclude` and `overrides` rules stay in the upstream configuration.
- Compatibility checks protect publishing implementations; template package selectors are preserved when the release package choice synchronizer is not selected.

**Do not copy the central destination inventory into this template.** The upstream `.github/copy-files-config.yml` is repository-local and isn't automatically shared with repositories created from the template. A repository independently invoking the copier needs **its own** configuration with an explicit `source.repository`.

### Required permissions

The upstream central caller passes the `_WORKFLOW_TOKEN` secret as `workflow-token`. It must be able to read the source and create commits or PRs updating the selected destination workflow files.

See the [copier operations guide](https://github.com/moyarich/reusable-workflows/blob/main/docs/02-guides/copy-files-to-another-repository.md) for complete configuration and troubleshooting.

## Workflow consumer inventory

Run the private/manual **Inventory reusable workflow consumers** workflow with `workflow_dispatch` to scan default-branch workflows in repositories accessible through `_WORKFLOW_TOKEN`.

The job commits [the generated inventory](workflow-consumers.md) and prints the table in its Actions summary. The token needs read access to the repositories being scanned and write access to this repository.

> [!WARNING]
> Private repositories are excluded by default. Enabling the `include-private` input can publish their names in a **committed Markdown file in this public repository**.

## Related documentation

- [Template development](template-development.md)
- [Generated workflow consumer inventory](workflow-consumers.md)
- [Upstream reusable workflows](https://github.com/moyarich/reusable-workflows)

## Approved preparation PR releases

The `release-drafter-on-pr-merge.yml` caller runs automatically after a same-repository `release/prepare-*` PR is merged into `main`. It also supports **Run workflow** with `pr-number` to validate and replay a previously merged preparation PR. For manual runs, `dry-run` defaults to **true**, previewing GitHub Release drafts without writing them; select `false` only when ready to create or update drafts. Automatic merged-PR runs use `dry-run: false`.

The **Approved release inputs** job validates the merged PR and writes a GitHub Actions job summary with the PR number, title, source branch, merge SHA, reusable workflow, and effective dry-run mode. The reusable workflow is [`reusable_release-approved.yml`](https://github.com/moyarich/reusable-workflows/blob/main/.github/workflows/reusable_release-approved.yml). Reset/restore callers use the upstream bulk workflows, which in turn invoke `reusable_release-reset.yml` and `reusable_release-restore.yml`.

## GitHub Actions JavaScript runtime versions

Caller templates use `actions/checkout@v7` and `actions/setup-node@v7` (and `actions/setup-python@v7` where applicable), avoiding deprecated Node.js 20 action runtimes. The regression check at `tests/workflow-actions-version.test.mjs` audits every `.github/workflows/*.yml` file and fails if these first-party actions are downgraded.

Other reusable jobs are implemented in [moyarich/reusable-workflows](https://github.com/moyarich/reusable-workflows), which owns its own action versions. New action majors should be reviewed for compatibility, including runner requirements and behavior changes, before updating the template.
