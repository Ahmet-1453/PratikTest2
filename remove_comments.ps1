$content = Get-Content -Path 'src/main/resources/static/Js/scenario.js' -Raw -Encoding UTF8
$content = $content -replace '(?s)/\*.*?\*/',''
$lines = $content -split "
|
"
$newLines = @()
foreach ($line in $lines) {
    $trimmed = $line.Trim()
    if ($trimmed.StartsWith('//')) {
        if ($trimmed -match '====|BÖLÜM|---|AFT|^\/\/\s*\d+\.\s+[A-Z]') {
            $newLines += $line
        }
    } else {
        $idx = $line.IndexOf('//')
        if ($idx -ge 0 -and $line -notmatch 'https?://') {
            $newLines += $line.Substring(0, $idx)
        } else {
            $newLines += $line
        }
    }
}
$newLines | Where-Object { $_.Trim() -ne '' } | Set-Content -Path 'src/main/resources/static/Js/scenario.js' -Encoding UTF8
