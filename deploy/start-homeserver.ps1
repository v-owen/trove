$ErrorActionPreference = 'Stop'

$project = '/mnt/c/Users/owen/trove'
$compose = @('compose', '--project-directory', $project, '-f', "$project/compose.yaml", '-f', "$project/compose.homeserver.yaml")

try {
    wsl.exe -d Ubuntu -u root -- sh "$project/deploy/mount-homeserver-storage.sh"
    if ($LASTEXITCODE -ne 0) { throw 'Trove could not mount its SSD filesystem.' }

    for ($attempt = 0; $attempt -lt 30; $attempt++) {
        wsl.exe -d Ubuntu -- sh -c 'docker info >/dev/null 2>&1'
        if ($LASTEXITCODE -eq 0) { break }
        Start-Sleep -Seconds 5
    }
    if ($LASTEXITCODE -ne 0) { throw 'Docker Desktop could not start Trove.' }

    wsl.exe -d Ubuntu -- docker @compose up -d --wait --wait-timeout 90
    if ($LASTEXITCODE -ne 0) { throw 'Trove did not become healthy.' }

    # Keep the distro that owns the mounted filesystem running after startup.
    wsl.exe -d Ubuntu -- sleep infinity
} catch {
    Add-Content -Path (Join-Path $PSScriptRoot 'startup-error.log') -Value "$(Get-Date -Format o) $_"
    exit 1
}
