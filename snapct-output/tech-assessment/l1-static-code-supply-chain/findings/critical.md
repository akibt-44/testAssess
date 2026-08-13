---
type: Finding Group
title: "Critical Findings — Lane L1"
description: "12 Lane L1 findings, grouped by severity, for TestAssess"
resource: "."
tags: ["critical", tech-assessment]
lane: L1
timestamp: "2026-08-13"
snapct:
  status: in-progress
  confidence: "verified"
  source_commit: "3fcb9f7"
  parent: ./index.md
---

# Critical Findings — Lane L1

## Findings

| Tool | Finding | File:Line | Confidence | Description |
|------|---------|-----------|------------|--------------|
| osv-scanner | Malicious package: multer@1.4.5-lts.2 (GHSA-4pg4-qvpc-4q3h) | `backend\package-lock.json` | 1.0 | ⚠ MALICIOUS PACKAGE — Multer vulnerable to Denial of Service from maliciously crafted requests. Package: multer 1.4.5-lts.2 (npm). Vulnerability: GHSA-4pg4-qvpc-4q3h. |
| osv-scanner | CVE: pillow@9.0.0 (GHSA-8vj2-vxx3-667w) | `extraction-service\requirements.txt` | 1.0 | Arbitrary expression injection in Pillow. Package: pillow 9.0.0 (PyPI). Vulnerability: GHSA-8vj2-vxx3-667w. |
| osv-scanner | CVE: pillow@9.0.0 (GHSA-9j59-75qj-795w) | `extraction-service\requirements.txt` | 1.0 | Path traversal in Pillow. Package: pillow 9.0.0 (PyPI). Vulnerability: GHSA-9j59-75qj-795w. |
| osv-scanner | CVE: pyyaml@5.3.1 (GHSA-8q59-q68h-6hv4) | `extraction-service\requirements.txt` | 1.0 | Improper Input Validation in PyYAML. Package: pyyaml 5.3.1 (PyPI). Vulnerability: GHSA-8q59-q68h-6hv4. |
| trivy | CVE: Pillow@9.0.0 — CVE-2022-22817 | `extraction-service/requirements.txt` | 1.0 | PIL.ImageMath.eval in Pillow before 9.0.0 allows evaluation of arbitrary expressions, such as ones that use the Python exec method. A lambda expression could also be used. Fix available in: 9.0.1. |
| trivy | CVE: Pillow@9.0.0 — CVE-2023-50447 | `extraction-service/requirements.txt` | 1.0 | Pillow through 10.1.0 allows PIL.ImageMath.eval Arbitrary Code Execution via the environment parameter, a different vulnerability than CVE-2022-22817 (which was about the expression parameter). Fix available in: 10.2.0. |
| trivy | CVE: PyYAML@5.3.1 — CVE-2020-14343 | `extraction-service/requirements.txt` | 1.0 | A vulnerability was discovered in the PyYAML library in versions before 5.4, where it is susceptible to arbitrary code execution when it processes untrusted YAML files through the full_load method or with the FullLoader... |
| trivy | IaC misconfig: Secrets passed via `build-args` or envs or copied secret files (DS-0031) | `infra/Dockerfile.legacy-worker` | 0.9 | Passing secrets via `build-args` or envs or copying secret files can leak them out Possible exposure of secret env "AWS_ACCESS_KEY_ID" in ENV Resolution: Use secret mount if secrets are needed during image build. Use vol... |
| trivy | IaC misconfig: Secrets passed via `build-args` or envs or copied secret files (DS-0031) | `infra/Dockerfile.legacy-worker` | 0.9 | Passing secrets via `build-args` or envs or copying secret files can leak them out Possible exposure of secret env "AWS_SECRET_ACCESS_KEY" in ENV Resolution: Use secret mount if secrets are needed during image build. Use... |
| trivy | IaC misconfig: Secrets passed via `build-args` or envs or copied secret files (DS-0031) | `infra/Dockerfile.legacy-worker` | 0.9 | Passing secrets via `build-args` or envs or copying secret files can leak them out Possible exposure of secret env "DB_PASSWORD" in ENV Resolution: Use secret mount if secrets are needed during image build. Use volume mo... |
| trivy | IaC misconfig: A security group rule should not allow unrestricted egress to any IP address. (AWS-01... | `infra/terraform/legacy-analytics.tf` | 0.9 | Opening up ports to connect out to the public internet is generally to be avoided. You should restrict access to IP addresses or ranges that are explicitly required where possible.  Security group rule allows unrestricte... |
| trivy | IaC misconfig: A security group rule should not allow unrestricted egress to any IP address. (AWS-01... | `infra/terraform/main.tf` | 0.9 | Opening up ports to connect out to the public internet is generally to be avoided. You should restrict access to IP addresses or ranges that are explicitly required where possible.  Security group rule allows unrestricte... |

## Remediation notes

See §6 Remediation roadmap in `index.md` for effort/timeline bucketing.
