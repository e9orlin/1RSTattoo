@echo off
chcp 65001 >nul
powershell -NoProfile -ExecutionPolicy Bypass -Command "$files = Get-ChildItem -Path 'works' -File | Where-Object { $_.Extension -match '^\.(jpg|jpeg|png|webp)$' } | Sort-Object Name; $lines = ($files | ForEach-Object { '  \"' + $_.Name + '\"' }) -join \",`n\"; $out = \"window.WORKS_LIST = [`n$lines`n];`n\"; Set-Content -Path 'works\list.js' -Value $out -Encoding UTF8; Write-Host ('Готово! В works/list.js записано работ: ' + $files.Count)"
pause
