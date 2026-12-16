# 在临时副本中模拟发布步骤。任何失败后都不应再执行下一条命令。
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$temp = New-Item -ItemType Directory -Path (Join-Path ([IO.Path]::GetTempPath()) ([guid]::NewGuid()))
$commands = [Collections.Generic.List[string]]::new()
function Invoke-TestStep([string] $step) {
    $commands.Add($step)
    $global:LASTEXITCODE = if ($step -eq $failAt) { 13 } else { 0 }
}
function yarn { Invoke-TestStep 'version' }
function git { Invoke-TestStep $args[0] }
function cargo {
    Invoke-TestStep $args[0]
    if ($args[0] -eq 'metadata') { '{"packages":[{"name":"sample","version":"1.0.0"}]}' }
}
try {
    Copy-Item -LiteralPath (Join-Path $root 'publish.ps1') -Destination $temp
    Set-Content -LiteralPath "$temp/package.json" -Value '{"version":"1.0.0"}'
    Set-Content -LiteralPath "$temp/Cargo.toml" -Value 'version = "0.0.0"'
    New-Item -ItemType Directory -Path "$temp/packages/sample" | Out-Null
    Set-Content -LiteralPath "$temp/packages/sample/package.json" -Value '{"version":"0.0.0"}'
    foreach ($failAt in 'version', 'add', 'metadata', 'update', 'commit', 'tag', 'none') {
        $commands.Clear()
        $failure = $null
        try {
            & "$temp/publish.ps1"
        } catch {
            $failure = $_
        }
        if ($failAt -eq 'none') {
            if ($failure) { throw $failure }
            if ($commands[-1] -ne 'tag') { throw "成功路径未打标签：$commands" }
        } elseif (!$failure -or $commands[-1] -ne $failAt -or $commands.IndexOf($failAt) -ne $commands.Count - 1) {
            throw "未在 $failAt 失败时停止：$commands"
        }
    }
} finally {
    if ($PWD.Path -eq $temp.FullName) { Pop-Location }
    Remove-Item -LiteralPath $temp.FullName -Recurse -Force
}
