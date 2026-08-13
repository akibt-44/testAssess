---
type: Tech Assessment Index
title: "TestAssess — Tech Assessment (Lane L1)"
description: "Security and supply-chain assessment coverage, findings summary, and appendices for TestAssess"
resource: "."
tags: [tech-assessment, security]
lane: L1
timestamp: "2026-08-13"
snapct:
  status: in-progress
  source_commit: "3fcb9f7"
  parent: ../../index.md
---

# Tech Assessment (Lane L1): TestAssess

> **Freshness:** Last full scan 2026-08-13 (commit `3fcb9f7` — note: this run
> also scanned a substantial amount of **uncommitted** working-tree content;
> see §4's coverage-quality notes for why that matters more than usual here).
> Re-run `run tech assessment` after significant changes, especially to
> dependencies, auth, or infrastructure code.

<!-- No assessment-report.md exists — SA-5 architectural synthesis was not
     dispatched for this run (see note under §1). -->

## 1. Executive Summary

TestAssess is a claim-form intake and extraction service: a React/Vite
frontend for uploading and reviewing insurance claim documents, a Node/Express
backend API, and a Python/FastAPI microservice that extracts structured
fields (policy number, claimant, date of loss, amount, incident summary) from
uploaded PDFs/images via OCR and pattern matching, persisting confirmed
records to PostgreSQL.

This run found 1,881 raw findings across 12 of 14 tools (12 critical, 153
high, 109 medium, 1,512 low, 95 info) — but that raw count is misleading on
its own: roughly 1,480 of the 1,512 "low" findings are noise from `bandit`
and `trufflehog` scanning vendored third-party code (`.venv/site-packages`,
a cloned internal-tooling repo under `tools/`) that should have been excluded
and wasn't. The signal that matters: real CVEs in `pillow` (43, incl.
2 critical), `python-multipart` (16), `lodash` (6), `pyyaml` (2, incl.
1 critical), and `multer`/`uuid` (8 combined) — see the Appendix — plus a
CRITICAL-severity Terraform/Dockerfile misconfiguration cluster (hardcoded
cloud credentials in `ENV`, a publicly-accessible unencrypted RDS instance, a
public-read S3 bucket) and several SAST findings (command injection, `eval()`
on request input, XSS) in one internal-admin-tooling file. Node 20 (the
project's actual production runtime, pinned in `backend/Dockerfile`) is
already past its own end-of-life date — a real finding this scan's
`endoflife` tool did not surface (see §4).

**This session evaluated SnapCT's own Lane L1 tooling as much as it assessed
the target codebase** — several adapters have real defects on this platform
that materially changed what this report could show (see §4). §3
(Architecture Summary) is not available for this run — see note below. Full
remediation plan: §6.

<!-- Architecture summary and SA-5 codebase-assessment synthesis were
     deliberately not dispatched for this on-demand, standalone run (this
     session was never `snapct init`-ed — no config.yaml/state-manifest.md
     exist). Per step-07-tech-assessment.md § Step 2.5's own guidance for
     "any other path (on-demand mid-session, before Phase 2)": state plainly
     that §3 isn't available rather than fabricating one. §5/§6 below
     therefore contain only tool findings, no "Architecture [SA-5]" rows. -->

## 2. Project summary

| Field | Value |
|-------|-------|
| Primary language(s) | JavaScript (16 files), JSX (7 files), Python (5 files) |
| Dependency manifests | `backend/package.json` (npm), `frontend/package.json` (npm), `extraction-service/requirements.txt` (pypi) — none are lockfiles by SnapCT's own check, though `backend`/`frontend` do have `package-lock.json` alongside them |
| Entry points | `backend/src/server.js`, `extraction-service/app.py` |
| IaC / container files (per inventory) | `backend/Dockerfile`, `extraction-service/Dockerfile`, `frontend/Dockerfile`, `infra/docker-compose.yml`, `infra/k8s/*.yaml` (4 files), `infra/terraform/main.tf` |
| Committed binaries | none |

**This list is incomplete** — SnapCT's inventory scanner explicitly uses
`git ls-files` (its own docstring: "only committed files are considered"),
so it silently omits any uncommitted IaC file. Three genuinely present, real
IaC files are missing from the table above because they were never
committed: `infra/Dockerfile.legacy-worker`, `infra/Dockerfile.legacy-reporting`,
`infra/terraform/legacy-analytics.tf`. Individual scanner adapters (`trivy`,
`checkov`) walk the filesystem directly and *did* find and scan all three —
so the scan itself isn't blind to them, only this summary table and the
`dockerfile_or_iac_present` trigger-condition logic are.

## 3. Architecture Summary

Not available for this run. This was an on-demand, standalone invocation of
`run_assessment.py` outside SnapCT's normal Phase-2/init flow — no SA-1/SA-4
architecture sub-agents were dispatched. See `step-07-tech-assessment.md` §
Step 2.5 for when this section is populated (Phase-2-adjacent runs only).

## 4. Coverage summary

| Tool | Category | Ran? | Reason | Findings |
|------|----------|------|--------|----------|
| gitleaks | secrets | ⚠ | ran "cleanly" but see note below — scans git history only | 0 |
| trufflehog | secrets | ✅ | — (noise: see note) | 29 (3 real) |
| syft | sca | ✅ | — (SBOM finding truncated, see note) | 93 |
| osv-scanner | sca | ✅ | — | 80 |
| confused | sca | ⚠ | ran, but see broken-invocation note below | 1 (bogus) |
| semgrep | sast | ✅ | — | 21 |
| bandit | sast | ✅ | — (noise: see note) | 1,519 (8 real) |
| bearer | sast | ❌ | not installed — no Windows binary exists for this tool | — |
| trivy | infra | ✅ | — | 138 |
| checkov | infra | ⚠ | **ran but exited 9009 with 0 findings** — its `.CMD` launcher shells out to `python`, which isn't on this machine's PATH (only the `py` launcher is) | 0 |
| scc | quality | ✅ | — (threshold not met, see note) | 0 |
| yara_capa | binary | — | not applicable (`committed_binaries_present`) — this repo has no compiled binaries; also `capa.exe` is blocked by this machine's Application Control policy independent of the above | — |
| integrity_sweep | built-in | ✅ | — (doesn't check `requirements.txt`, see note) | 0 |
| endoflife | built-in | ✅ | — (doesn't read Dockerfile `FROM` lines, see note) | 0 |

**Coverage: 10 of 14 tools ran cleanly and usefully. 4 have real defects on
this platform/target that suppressed findings they should have produced.**
2 not installed/applicable (`bearer`, `yara_capa`'s `capa` half).

### Defects found in SnapCT's own Lane L1 tooling (this run's most important output)

1. **`gitleaks` scans git history only, not the working tree**
   (`adapters/gitleaks.py:29` — no `--no-git` flag). Every secret
   deliberately planted for this evaluation was in uncommitted files, so
   gitleaks reported **0 findings** despite 4+ real secrets sitting in the
   working tree. Any workflow that scans before committing gets a false
   "clean."

2. **The inventory scanner shares the identical bug** — `inventory/scanner.py`
   uses `git ls-files`, so `iac_files`/`manifests`/`entry_points` all miss
   uncommitted content (see §2). This is the same root cause as #1, in a
   second place. Together these are the single biggest finding of this
   evaluation: **any SnapCT run on a repo with uncommitted changes silently
   under-reports**, with no warning surfaced anywhere in the output.

3. **`checkov` crashes outright on Windows machines where only `py` (not
   `python`) is on PATH** — its bundled `.CMD` launcher hardcodes a call to
   `python`. Result: exit 9009, 0 Terraform findings, silently indistinguishable
   from "ran, found nothing clean" unless you check `degraded: true` in the
   raw JSON.

4. **`bandit` and `trufflehog` don't exclude vendored/tool directories.**
   Bandit: 1,519 findings, but 1,453 are from `.venv/site-packages` and 45
   more from this project's own cloned copy of `tools/snapct/`'s source —
   only **8 are real** (99.5% noise). Trufflehog: 29 findings, 26 are
   `node_modules`/`.venv` README/CHANGELOG example-URL false positives — only
   **3 are real** (90% noise).

5. **`confused`'s external-binary invocation is broken.** It calls
   `confused -l python,nodejs,ruby <path>`, but the `confused` binary's `-l`
   flag accepts exactly one value from `{pip, npm, composer, mvn, rubygems}`
   — not a comma-list, and not those names. This makes `confused.exe` exit 1
   immediately, printing `Unknown package repository system: python,nodejs,ruby`
   to **stdout** — which the adapter's parser then dutifully turns into a
   fake "Dependency confusion risk" finding. Ironically, the adapter's own
   built-in Python fallback path (used only when the `confused` binary is
   *not* installed) is correctly implemented and would have found the real
   planted risk — having the real tool installed makes this adapter's output
   *worse* than not installing it.

6. **`syft`'s SBOM finding truncates its JSON payload at exactly 4,000
   characters** (`adapters/syft.py:90`, hardcoded `[:4000]`). For any project
   with more than ~30-40 packages (this one has 210), the truncation lands
   mid-string, corrupting the JSON and making the documented
   dependency-inventory join (§ Appendix) impossible to build from
   `findings.json` alone. Worked around for this report by running `syft`
   directly, bypassing the adapter.

7. **`endoflife` never reads Dockerfile `FROM` lines** — only
   `.node-version`/`.python-version`/`.nvmrc`/`.tool-versions` files or a few
   framework manifests (Django/Rails/Spring Boot). This project pins every
   runtime exclusively via Docker, so this adapter found **nothing**,
   including a real, already-past-EOL Node 20 in the project's actual
   `backend/Dockerfile` (EOL 2026-04-30, confirmed independently via the
   `eol`/`norwegianblue` CLI).

8. **`integrity_sweep`'s lockfile-gap check doesn't recognize
   `requirements.txt`** — only `Pipfile`, `Gemfile`, `go.mod`,
   `composer.json`, `package.json`. Pip-based Python projects (very common)
   get no lockfile-gap coverage from this adapter at all.

9. **`scc`'s hotspot threshold (complexity ≥50 or ≥1000 LOC per file) is high
   enough to miss real complexity problems** — a deliberately gnarly,
   8-levels-deep-nested 68-line function (complexity 38 by `scc`'s own
   count) sits below it. Not necessarily wrong, but worth knowing the bar is
   high.

## 5. Findings by severity

| Severity | Count | Detail |
|----------|-------|--------|
| Critical | 12 | [findings/critical.md](./findings/critical.md) |
| High | 153 | [findings/high.md](./findings/high.md) |
| Medium | 109 | [findings/medium.md](./findings/medium.md) |
| Low | 1,512 | [findings/low.md](./findings/low.md) — **~1,480 of these are vendored-code noise, see §4 note #4** |
| Info | 95 | [findings/info.md](./findings/info.md) |

## 6. Remediation roadmap (30/60/90 days)

**30 days — quick wins + anything blocking:**
- [trivy/checkov] 3× CRITICAL hardcoded cloud credentials in `infra/Dockerfile.legacy-worker`'s `ENV` (Quick — remove, rotate) — [findings/critical.md](./findings/critical.md)
- [osv-scanner/trivy] `pyyaml==5.3.1` → CVE-2020-14343 (CRITICAL, Quick — bump to 5.4+) — [findings/critical.md](./findings/critical.md)
- [semgrep] `eval()` on request-controlled input in `backend/src/controllers/adminDebugController.js` (Quick — remove) — [findings/high.md](./findings/high.md)
- [osv-scanner] `lodash@4.17.15`, `multer@1.4.5-lts.2`, `uuid@9.0.1` — all same-minor-or-major-bump fixes available (Quick) — [findings/high.md](./findings/high.md)

**60 days — remaining structural/dependency work:**
- [osv-scanner/trivy] `pillow==9.0.0` → 43 CVEs incl. 2 critical (Moderate — version bump to 12.x, verify no breaking API changes in the extraction pipeline) — [findings/critical.md](./findings/critical.md)
- [checkov] Unencrypted, publicly-accessible RDS instance + public-read S3 bucket in `infra/terraform/legacy-analytics.tf` (Moderate — IaC config fixes) — [findings/high.md](./findings/high.md), [findings/medium.md](./findings/medium.md)
- [semgrep] Command injection via `child_process.exec` with unsanitized input (Moderate) — [findings/critical.md](./findings/critical.md)

**90 days — larger migrations:**
- [not caught by this scan — independently confirmed] `node:20-alpine` (this project's real, production-pinned Node runtime) is past its EOL date (2026-04-30) — Major, runtime upgrade. Not represented in §5 because the `endoflife` adapter didn't detect it (§4 note #7); listed here so it isn't lost.
- [python-multipart] 16 CVEs across a 0.0.9 → 0.0.31 gap (Major — several breaking releases in between) — [findings/high.md](./findings/high.md)

## 7. Sensitivity notice

This assessment may contain confidential findings: secret locations and
matched-rule context (never raw secret values), dependency/CVE detail that
can reveal internal architecture, and IaC/infrastructure configuration
detail. These concept files are excluded from any Snap handoff by default
and require their own standalone confirmation to include — the same
handling `pii-log.md` already gets.

## Appendix: Dependency inventory

210 packages inventoried (backend: 210 total across both Node/Python manifests). **Note:** SnapCT's own `syft` adapter truncates its SBOM finding's JSON payload at exactly 4000 characters (`adapters/syft.py:90`, hardcoded `[:4000]`) — for any project with more than roughly 30-40 packages, this corrupts the JSON mid-string and makes the documented dependency-inventory join impossible from `findings.json` alone. This table was rebuilt by running `syft` directly against each manifest to get the untruncated package list, then joining against `osv-scanner`'s findings the same way the template specifies. EOL status reads "not tracked" throughout because the `endoflife` adapter produced 0 findings this run (see §4) — not because these packages are actually clean.

| Package | Version | License | EOL status | Vulnerabilities | Posture |
|---------|---------|---------|------------|------------------|---------|
| pillow | 9.0.0 | _none declared_ | not tracked | 43 (17 medium, 24 high, 2 critical — [findings/critical.md](./findings/critical.md)) | Poor |
| python-multipart | 0.0.9 | _none declared_ | not tracked | 16 (8 high, 6 low, 2 medium — [findings/high.md](./findings/high.md)) | Poor |
| multer | 1.4.5-lts.2 | MIT | not tracked | 7 (7 high — [findings/high.md](./findings/high.md)) | Poor |
| lodash | 4.17.15 | MIT | not tracked | 6 (3 medium, 3 high — [findings/high.md](./findings/high.md)) | Poor |
| pyyaml | 5.3.1 | _none declared_ | not tracked | 2 (1 medium, 1 critical — [findings/critical.md](./findings/critical.md)) | Poor |
| uuid | 9.0.1 | MIT | not tracked | 1 (1 high — [findings/high.md](./findings/high.md)) | Poor |

_43 rows with CVEs or no declared license shown; remaining rows (mostly build-tooling metadata syft picked up, e.g. GitHub Actions references embedded in package metadata) and 167 packages with a declared license and 0 known CVEs omitted here — full list in `.snapct-mirror/syft_backend.json` / `syft_extraction.json`._

**Runtime versions** (from endoflife findings with no corresponding SBOM row):

No endoflife findings this run. The adapter only detects runtimes via `.node-version` / `.python-version` / `.nvmrc` / `.tool-versions` files or a few framework manifests (Django/Rails/Spring Boot) — it never reads Dockerfile `FROM` lines. This project pins every runtime exclusively via Docker (`node:20-alpine`, `python:3.12-slim`, plus a `python:3.7-slim` fixture in `infra/Dockerfile.legacy-reporting`), so this adapter is blind to all of them, including the fact that `node:20-alpine`'s Node 20 is already past its real EOL date (2026-04-30, confirmed independently via the `eol` CLI against endoflife.date's API).

## Appendix: Complexity hotspots

scc ran cleanly but produced 0 findings this run — its hotspot threshold is cyclomatic complexity >= 50 *or* >= 1000 lines of code, per file. The most complex file in this project (`backend/src/utils/legacyValidationRules.js`, complexity 38 per `scc --by-file`) sits below that bar. Working as designed — the threshold is just high enough that a 68-line, 8-levels-deep-nested function still doesn't trigger it.
