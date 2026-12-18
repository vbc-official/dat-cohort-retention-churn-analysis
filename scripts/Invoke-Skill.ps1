<#
.SYNOPSIS
PowerShell runner for standalone skill repository dat-cohort-retention-churn-analysis.
#>
[CmdletBinding()]
param(
    [ValidateSet('Info', 'Checklist', 'Template', 'Validate', 'InstallLocal')]
    [string]$Mode = 'Info',
    [string]$Path = '',
    [string]$TargetDir = '.agents/skills/dat-cohort-retention-churn-analysis'
)

$ErrorActionPreference = 'Stop'
$SkillId = '204'
$SkillSlug = 'dat-cohort-retention-churn-analysis'
$RepoUrl = 'https://github.com/vbc-official/dat-cohort-retention-churn-analysis.git'

$RequiredInputs = @(
    @{ Field = 'Activity or Billing Log'; Detail = 'Table with user_id/account_id, activity_date (or invoice_date), and optional revenue amount.' },
    @{ Field = 'Cohort Definition'; Detail = 'Event defining cohort entry (signup, first paid invoice, activation) and granularity (week/month).' },
    @{ Field = 'Retention Metric'; Detail = 'Active user count (logo retention) or recurring revenue (GRR/NRR).' },
    @{ Field = 'Observation Cutoff'; Detail = 'As-of date to trim incomplete trailing periods.' }
)
$Checklist = @(
    'Cohort retention matrix (rows = cohort_period, columns = period_number 0..N) with cohort sizes.',
    'Weighted average retention curve excluding incomplete trailing periods.',
    'Comparison summary of M1/M3/M6 (or W1/W4/W12) retention across early vs recent cohorts.',
    'Clear definition note distinguishing active-return retention vs continuous subscription retention.'
)

switch ($Mode) {
    'Info' {
        [PSCustomObject]@{
            Id = $SkillId
            Slug = $SkillSlug
            Title = 'Building Monthly and Weekly Cohort Retention and Churn Curves'
            Category = 'Data Analytics & Spreadsheets'
            RequiredInputs = $RequiredInputs.Count
            ChecklistItems = $Checklist.Count
            CloneCommand = "git clone $RepoUrl $TargetDir"
        } | Format-List
    }
    'Checklist' {
        for ($i = 0; $i -lt $Checklist.Count; $i++) {
            Write-Output ("{0}. [ ] {1}" -f ($i + 1), $Checklist[$i])
        }
    }
    'Template' {
        $outPath = if ($Path) { $Path } else { "$SkillSlug-input.json" }
        $tpl = [ordered]@{}
        foreach ($item in $RequiredInputs) { $tpl[$item.Field] = '' }
        $tpl | ConvertTo-Json -Depth 4 | Set-Content -Path $outPath -Encoding UTF8
        Write-Output "Created template at $outPath"
    }
    'Validate' {
        if (-not $Path -or -not (Test-Path $Path)) { throw "Provide an existing JSON file via -Path." }
        $payload = Get-Content -Path $Path -Raw -Encoding UTF8 | ConvertFrom-Json
        $missing = @()
        $present = @()
        foreach ($item in $RequiredInputs) {
            $f = $item.Field
            $val = $payload.$f
            if ($null -eq $val -or [string]::IsNullOrWhiteSpace([string]$val)) { $missing += $f } else { $present += $f }
        }
        [PSCustomObject]@{ Skill = $SkillSlug; Ready = ($missing.Count -eq 0); Present = $present; Missing = $missing } | ConvertTo-Json -Depth 4
        if ($missing.Count -gt 0) { exit 2 }
    }
    'InstallLocal' {
        git clone $RepoUrl $TargetDir
    }
}
