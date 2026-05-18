param(
  [Parameter(Mandatory = $true)]
  [ValidateSet('solo', 'team')]
  [string]$Mode,

  [string]$Repository = 'liminal-loop/whatsgate',
  [string]$Branch = 'main'
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$policyFile = if ($Mode -eq 'team') {
  '.github/policies/branch-protection.team.json'
} else {
  '.github/policies/branch-protection.solo.json'
}

if (-not (Test-Path -Path $policyFile)) {
  throw "Policy file not found: $policyFile"
}

Write-Host "Applying branch protection mode '$Mode' to ${Repository}:${Branch} using $policyFile"

Get-Content -Path $policyFile -Raw |
  gh api --method PUT "repos/$Repository/branches/$Branch/protection" --input - | Out-Null

Write-Host 'Branch protection updated successfully.'
