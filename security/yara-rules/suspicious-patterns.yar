/*
 * Baseline signature rules for the SnapCT file-scanning test pass.
 * Not exhaustive — covers a few well-known, safe-to-test patterns.
 */

rule EICAR_Test_File
{
    meta:
        description = "Industry-standard antivirus test string (not real malware)"
        reference = "https://www.eicar.org/download-anti-malware-testfile/"
    strings:
        $eicar = "X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*"
    condition:
        $eicar
    }

rule Suspicious_PowerShell_Download_Cradle
{
    meta:
        description = "Base64-encoded IEX download-and-execute pattern"
    strings:
        $iex1 = "IEX(New-Object Net.WebClient).DownloadString" nocase
        $iex2 = "-EncodedCommand" nocase
        $iex3 = "FromBase64String" nocase
        $hidden = "-WindowStyle Hidden" nocase
    condition:
        2 of them
}

rule Suspicious_PHP_Webshell
{
    meta:
        description = "Common PHP webshell pattern: eval() over request input"
    strings:
        $a = "eval($_POST" nocase
        $b = "eval($_GET" nocase
        $c = "eval($_REQUEST" nocase
        $d = "base64_decode($_POST" nocase
    condition:
        any of them
}

rule Hardcoded_PEM_Private_Key
{
    meta:
        description = "Embedded PEM private key material"
    strings:
        $header = "-----BEGIN PRIVATE KEY-----"
        $header_rsa = "-----BEGIN RSA PRIVATE KEY-----"
    condition:
        any of them
}
