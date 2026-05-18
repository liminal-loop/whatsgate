# Security Policy

## Supported Versions

Security fixes are applied to the latest `main` branch and the latest released `v1` tag line.

## Reporting a Vulnerability

Please use GitHub Private Vulnerability Reporting for this repository.

If private reporting is not available, open a confidential report by creating a private security advisory in GitHub and include:

- A clear description of the issue and impact
- Reproduction steps or proof of concept
- Affected endpoints/components and version/commit
- Suggested remediation (if available)

## Response Targets

- Initial triage response: within 3 business days
- Confirmation and impact assessment: within 7 business days
- Remediation timeline: based on severity and exploitability

## Disclosure Guidelines

- Do not disclose the issue publicly before a fix is available.
- After remediation, coordinated disclosure and release notes will be published.

## Maintainer Protection Modes

For repositories that transition from single-maintainer to team-maintainer, branch protection profiles are versioned in this repository:

- Solo profile: .github/policies/branch-protection.solo.json
- Team profile: .github/policies/branch-protection.team.json

Use the helper script to apply one of the profiles:

- PowerShell: ./tools/github/apply-branch-protection.ps1 -Mode solo
- PowerShell: ./tools/github/apply-branch-protection.ps1 -Mode team

Both profiles keep required CI checks and conversation resolution enabled. The team profile additionally enforces code-owner reviews and approval from someone other than the last pusher.