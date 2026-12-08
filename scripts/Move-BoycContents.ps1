param(
  [switch]$DryRun
)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$source = Join-Path $root 'boyc'
$completed = [System.Collections.Generic.List[string]]::new()
$pending = [System.Collections.Generic.List[string]]::new()

function Write-Operation {
  param([string]$Message)
  Write-Output "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] $Message"
}

$requiredRootItems = @('package.json', 'src', 'public')
$missingRootItems = @(
  $requiredRootItems | Where-Object {
    -not (Test-Path -LiteralPath (Join-Path $root $_))
  }
)

if (Test-Path -LiteralPath $source) {
  if (-not (Test-Path -LiteralPath $source -PathType Container)) {
    throw "Nested application path '$source' exists but is not a directory. No files were moved."
  }
} else {
  if ($missingRootItems.Count -eq 0) {
    Write-Operation 'No nested boyc folder found; application files are already at the repository root.'
    Write-Operation "Root README exists: $(Test-Path -LiteralPath (Join-Path $root 'README.md'))"
    Write-Operation "Repository README exists: $(Test-Path -LiteralPath (Join-Path $root 'REPOSITORY_README.md'))"
    return
  }
  throw "Nested application folder not found at '$source', and required root items are missing: $($missingRootItems -join ', ')."
}

$items = @(Get-ChildItem -LiteralPath $source -Force)
$sourceReadmeExists = Test-Path -LiteralPath (Join-Path $source 'README.md')
$rootReadme = Join-Path $root 'README.md'
$repositoryReadme = Join-Path $root 'REPOSITORY_README.md'
$renameRootReadme = Test-Path -LiteralPath $rootReadme

if (@($items | Where-Object { $_.Name -eq '.git' }).Count -gt 0) {
  throw "The nested folder contains its own .git entry. Refusing to move repository metadata; preserve or reconcile Git history manually."
}

if ($renameRootReadme -and (Test-Path -LiteralPath $repositoryReadme)) {
  throw "Cannot preserve '$rootReadme': '$repositoryReadme' already exists. No files were moved."
}

$moveItems = @($items | Where-Object { $_.Name -ne 'node_modules' })
$collisions = @(
  $moveItems | Where-Object {
    $target = Join-Path $root $_.Name
    (Test-Path -LiteralPath $target) -and
      -not ($_.Name -eq 'README.md' -and $renameRootReadme)
  }
)
if ($collisions.Count -gt 0) {
  $names = ($collisions | ForEach-Object { $_.Name }) -join ', '
  throw "Destination collisions detected: $names. No files were moved."
}

$pending.AddRange([string[]]@($moveItems | ForEach-Object { "Move '$($_.Name)' to repository root" }))
if ($renameRootReadme) {
  $pending.Insert(0, "Rename root README.md to REPOSITORY_README.md")
}
if (@($items | Where-Object { $_.Name -eq 'node_modules' }).Count -gt 0) {
  Write-Operation 'Nested node_modules detected; it will be left in place. Install dependencies from the root package manifest after review.'
  $pending.Add('Review or reinstall dependencies in the root; nested node_modules remains untouched')
}
Write-Operation "Nested README exists: $sourceReadmeExists"
Write-Operation "Root README exists: $renameRootReadme"
Write-Operation "REPOSITORY_README.md exists: $(Test-Path -LiteralPath $repositoryReadme)"

if ($DryRun) {
  foreach ($operation in $pending) {
    Write-Operation "DRY RUN: $operation"
  }
  Write-Operation 'Dry run complete; no files or directories were changed.'
  return
}

try {
  if ($renameRootReadme) {
    if ((Test-Path -LiteralPath $repositoryReadme) -or
        -not (Test-Path -LiteralPath $rootReadme -PathType Leaf)) {
      throw 'README preservation preconditions changed; stopping before the rename.'
    }
    Move-Item -LiteralPath $rootReadme -Destination $repositoryReadme
    $operation = "Renamed root README.md to REPOSITORY_README.md"
    $completed.Add($operation)
    $pending.RemoveAt(0)
    Write-Operation $operation
  }

  foreach ($item in $moveItems) {
    $target = Join-Path $root $item.Name
    if (Test-Path -LiteralPath $target) {
      throw "Destination '$target' appeared during the operation; stopping without overwriting it."
    }
    if ($item.Name -eq 'README.md' -and
        -not (Test-Path -LiteralPath (Join-Path $source 'README.md') -PathType Leaf)) {
      throw 'Nested README.md disappeared before it could be moved.'
    }

    Move-Item -LiteralPath $item.FullName -Destination $root
    $operation = "Moved '$($item.Name)' to repository root"
    $completed.Add($operation)
    $pending.Remove("Move '$($item.Name)' to repository root")
    Write-Operation $operation
  }

  $expectedItems = @(
    $items | Where-Object {
      $_.Name -in @('package.json', 'package-lock.json', 'src', 'public', 'README.md')
    }
  )
  $missingItems = @(
    $expectedItems | Where-Object {
      -not (Test-Path -LiteralPath (Join-Path $root $_.Name))
    }
  )
  if ($missingItems.Count -gt 0) {
    throw "Verification failed; required application items are missing from the root: $(($missingItems | ForEach-Object Name) -join ', ')."
  }
  $missingRootItems = @(
    $requiredRootItems | Where-Object {
      -not (Test-Path -LiteralPath (Join-Path $root $_))
    }
  )
  if ($missingRootItems.Count -gt 0) {
    throw "Final structure verification failed; required root items are missing: $($missingRootItems -join ', ')."
  }

  $remaining = @(Get-ChildItem -LiteralPath $source -Force)
  if ($remaining.Count -gt 0) {
    throw "Application files were moved and verified, but the nested folder is not empty. Preserved remaining items: $(($remaining | ForEach-Object Name) -join ', ')."
  }

  Remove-Item -LiteralPath $source
  $completed.Add('Removed the verified empty nested folder')
  Write-Operation 'Removed the verified empty nested folder.'
  Write-Operation 'Final verification passed: package manifest and application directories are present at the repository root.'
}
catch {
  Write-Operation "ERROR: $($_.Exception.Message)"
  Write-Operation "Completed operations: $(if ($completed.Count) { $completed -join '; ' } else { 'none' })"
  Write-Operation "Operations not completed: $(if ($pending.Count) { $pending -join '; ' } else { 'none reported' })"
  if (Test-Path -LiteralPath $source -PathType Container) {
    $remainingNames = @(Get-ChildItem -LiteralPath $source -Force | ForEach-Object { $_.Name })
    Write-Operation "Items still in nested folder: $(if ($remainingNames.Count) { $remainingNames -join ', ' } else { 'none' })"
  }
  throw
}
