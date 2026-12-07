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

## Usage: from draft to published package

Run the workflows in the destination repository, from its **Actions** tab. The recommended npm release sequence is:

```mermaid
flowchart TD
    A["Merge normal changes into main"] --> B["Release / Package Draft Auto<br/>Automatic: create or update drafts"]
    B --> C["Release / Prepare Files PR<br/>Manual: preview, then dry-run: false"]
    C --> D["Review versions and CHANGELOG.md<br/>Merge preparation PR"]
    D --> E["Release / Package Draft Auto<br/>Automatic: detect merged PR and sync drafts"]
    E --> F["Review GitHub release drafts"]
    F --> G["Release / Package Assets<br/>drafts · draft: false · dry-run: true"]
    G --> H{"Correct packages and versions?"}
    H -->|No| F
    H -->|Yes| I["Release / Package Assets<br/>drafts · draft: false · dry-run: false"]
    I --> J["Published GitHub releases and version tags"]
    J --> K["Publish / npm<br/>package-json · dry-run: true"]
    K --> L{"Correct registry publication plan?"}
    L -->|No| K
    L -->|Yes| M["Publish / npm<br/>dry-run: false"]
    M --> N["Verify registry versions"]
```

Draft releases remain editable and accumulate notes as changes land on main. Merging a release preparation PR synchronizes the approved versions and finalized changelog sections into the matching drafts; subsequent drafting can still update unpublished releases. No PR number is needed for the normal automatic path.

### Workflow inputs and order

| Order | Workflow                                                                            | Trigger                    | Key inputs or action                                                                                                                   |
| ----- | ----------------------------------------------------------------------------------- | -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | [Release / Package Draft Auto](../.github/workflows/release-package-draft-auto.yml) | Automatic push to main     | Maintain release drafts while development continues.                                                                                   |
| 2     | [Release / Prepare Files PR](../.github/workflows/release-prepare-files-pr.yml)     | Manual                     | Choose packages and version mode; preview with `dry-run: true`, then use `false` to open the review PR.                                |
| 3     | Review and merge preparation PR                                                     | Manual                     | Review manifests, lockfile and user-facing changelog entries.                                                                          |
| 4     | [Release / Package Draft Auto](../.github/workflows/release-package-draft-auto.yml) | Automatic push after merge | Detect preparation PR, verify approval and synchronize the exact package versions and notes.                                           |
| 5     | [Release / Package Assets](../.github/workflows/release-package-assets.yml)         | Manual                     | `selection-source: drafts`, `package: all` or one package, `draft: false`, `dry-run: true`. Review, then repeat with `dry-run: false`. |
| 6     | [Publish / npm](../.github/workflows/publish-npm.yml)                               | Manual                     | `version-mode: package-json`, `verify-git-tag: true`, `registry: npm`, `dry-run: true`. Review, then repeat with `dry-run: false`.     |

### Finalize existing drafts

Use these inputs for **Release / Package Assets**:

```yaml
selection-source: drafts
package: all
commit-version-changes: false
update-major-tag: false
draft: false
dry-run: true
```

The draft selection mode finds existing package release drafts, checks their versions against committed manifests, builds and validates packages, and preserves release titles and notes. It skips packages without drafts and rejects stale or ambiguous drafts. Version planning inputs apply only to `selection-source: manual`. Enable major compatibility aliases only if your project uses them.

After a successful preview, dispatch again with `dry-run: false` to create version tags and finalize those drafts. For GitHub-only releases, stop here.

### Publish packages to npm

```yaml
package: all
registry: npm
version-mode: package-json
verify-git-tag: true
dry-run: true
```

Review the preview against the releases just finalized: the npm workflow independently discovers packages and does not inherit the draft selection. Confirm the intended versions, registry and tag verification; use individual package selections if necessary. Then dispatch with `dry-run: false` and verify the published registry versions. Do not disable tag verification to bypass a missing release tag.

### Other workflows

Use **Release / Package Assets** with `selection-source: manual` for deliberate direct release planning outside the draft-first path. **Release / Package Draft Auto** also supports manual previews and replay of a merged preparation PR with `pr-number`. Extension publishing, package selector synchronization and release recovery workflows are separate operations, not required steps in an npm release.

### Important defaults

| Setting                                          | Behavior                                                                                                                                                                           |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `release-prepare-files-pr.yml` version selection | `auto` (default) resolves the initial or next version; `package-json` uses declared versions, `bump` applies the selected SemVer increment, and `exact` uses the requested version |
| Workspace Tools CLI source                       | Migrated callers use `checkout:upstream;branch:main`, not `checkout:current`, since this template does not contain Workspace Tools                                                 |
| `check-dist.yml`                                 | Opt-in for projects committing build output; it fails with gitignored package `dist/` directories until you track the output or use an artifact-only check                         |
| `npm run pack:check`                             | Dry-runs packaging for every npm workspace; narrow the selection if needed                                                                                                         |

For reproducible releases, pin a published Workspace Tools CLI version or immutable commit rather than a moving branch.

### Changesets and optional release notes

The **Release / Prepare Files PR** dispatch form forwards the following options to the upstream reusable workflow:

| Input              | Default | Purpose                                                     |
| ------------------ | ------- | ----------------------------------------------------------- |
| changesets-state   | empty   | Optional verified publication state and reviewed notes JSON |
| changelog          | false   | Finalize existing Unreleased, reviewed and dependency notes |
| changelog-from-git | false   | Include package-scoped Git commit notes; implies changelog  |
| changelog-output   | file    | file, stdout (Markdown) or json (structured notes)          |

Example settings for a preview without writing physical changelogs:

```yaml
package: all
version-mode: auto
changelog-from-git: true
changelog-output: json
dry-run: true
```

Choose file to prepare physical CHANGELOG.md files, or stdout/json to leave those files unchanged. Non-file modes return proposed notes in the job summary and prepared-release-notes artifact; json includes structured notes and rendered Markdown. The prepared-release-manifest artifact is independent. Dry-run still prepares changes locally in the disposable runner but never opens a PR. Set dry-run to false to create a review PR. Non-file note artifacts are not committed changelogs. After the preparation PR merges, Release / Package Draft Auto synchronizes the approved release selection and committed version-specific changelog sections.

The changelog options require stable auto/bump mode. Full Git history and matching published tags are needed for Git-derived notes. Newly generated headings use the UTC preparation date. Use verified state JSON for confirmed unpublished packages (null) or approved targets; do not include credentials. The input summary excludes the state JSON from its displayed parameter list.

See the [upstream release preparation guide](https://github.com/moyarich/reusable-workflows/blob/main/docs/release-preparation.md).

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

## GitHub Actions JavaScript runtime versions

Caller templates use `actions/checkout@v7` and `actions/setup-node@v7` (and `actions/setup-python@v7` where applicable), avoiding deprecated Node.js 20 action runtimes. The regression check at `tests/workflow-actions-version.test.mjs` audits every `.github/workflows/*.yml` file and fails if these first-party actions are downgraded.

Other reusable jobs are implemented in [moyarich/reusable-workflows](https://github.com/moyarich/reusable-workflows), which owns its own action versions. New action majors should be reviewed for compatibility, including runner requirements and behavior changes, before updating the template.
