# DeskMii Windows-Fenster-Watcher (127.0.0.1:47821)
# Liest das aktuell aktive Windows-Fenster per Win32-API aus und sendet den Status lokal an DeskMii.
# Starten auf Windows: Rechtsklick -> "Mit PowerShell ausführen"

Add-Type @"
using System;
using System.Runtime.InteropServices;
using System.Text;
public class DeskMiiWin32 {
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int count);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint processId);
}
"@

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://127.0.0.1:47821/")
$listener.Start()
Write-Host "DeskMii Windows-Watcher aktiv auf http://127.0.0.1:47821/state (Strg+C zum Beenden)"

try {
  while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    $res = $ctx.Response
    $res.Headers.Add("Access-Control-Allow-Origin", "*")
    $res.ContentType = "application/json; charset=utf-8"

    $hwnd = [DeskMiiWin32]::GetForegroundWindow()
    $sb = New-Object System.Text.StringBuilder 512
    [void][DeskMiiWin32]::GetWindowText($hwnd, $sb, $sb.Capacity)
    $title = $sb.ToString()
    $pidOut = 0
    [void][DeskMiiWin32]::GetWindowThreadProcessId($hwnd, [ref]$pidOut)
    $procName = ""
    try { $procName = (Get-Process -Id $pidOut -ErrorAction Stop).ProcessName } catch {}

    $low = ($title + " " + $procName).ToLower()
    $activity = "none"
    if ($low -match "youtube|netflix|twitch|vlc|media player|prime video") { $activity = "video" }
    elseif ($low -match "spotify|itunes|music|soundcloud|deezer") { $activity = "music" }
    elseif ($low -match "outlook|thunderbird|mail|gmail|postfach") { $activity = "mail" }
    elseif ($low -match "word|winword|notepad|code|docs|notion|obsidian|libreoffice") { $activity = "doc" }

    $payload = @{ title = $title; process = $procName; activity = $activity } | ConvertTo-Json -Compress
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($payload)
    $res.OutputStream.Write($bytes, 0, $bytes.Length)
    $res.Close()
  }
} finally {
  $listener.Stop()
}
