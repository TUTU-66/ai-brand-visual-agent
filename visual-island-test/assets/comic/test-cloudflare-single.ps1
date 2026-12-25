[CmdletBinding()]
param(
    [ValidatePattern('^[0-9a-fA-F]{32}$')][string]$AccountId,
    [switch]$OfflineCheck
)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..'))
$evidence = Join-Path $root 'evidence\comic-strip-012\r12-cloudflare-single-test-20261015'
$utf8 = New-Object Text.UTF8Encoding($false)
$model = '@cf/black-forest-labs/flux-1-schnell'
$contract = Get-Content -LiteralPath (Join-Path $root 'assets\comic\style-contracts.json') -Encoding UTF8 -Raw | ConvertFrom-Json
$preset = @($contract.styles | Where-Object { $_.id -eq 'p01' })[0]
$expected = '2597662F9DA2C08279A4CFB24706C615D90198C370AAC08EB9D71EC6FA55A05F'
if ($contract.revision -ne 'r11-approved-r10-20261015' -or $preset.anchorSha256 -ne $expected -or
    (Get-FileHash -LiteralPath (Join-Path $root $preset.anchor) -Algorithm SHA256).Hash -ne $expected) {
    throw 'Style baseline changed. Stop and review before testing.'
}
# Translation/adapter for the approved P01 style; no change to the approved contract.
# The provider model is text-only: the reference image is NOT sent.
$prompt = @'
One single roomy landscape comic illustration, not a comic strip or grid. Clean light editorial cartoon: rounded simplified characters, dot-and-line facial features, clear dark contour lines, large warm-white areas, yellow and blue main accents with tiny pink facial details. Mostly smooth simple color shapes, only very slight tonal variation. No realistic fur, detailed face, grain, dense hatching, ornate furniture, plants or cinematic rendering.
At night a small white rabbit sits on the left at the edge of a simple bed holding a pillow, looking toward a friendly fox on the right standing by an open door and holding a storybook. The stylized fox is cream-white with small yellow ear and tail accents and blue clothes. Show both faces, hands and book clearly. A few bed and door outlines explain the space; warm-white quiet space above, small yellow area near the door. Preserve a spacious illustration instead of a thin horizontal strip. Reserve separate clear upper-left and upper-right areas for later narration and speech, but DO NOT draw any words, letters, numbers, captions, speech balloons, title, logo or watermark in this image. The drawing is a background-only test, not a complete finished comic.
'@
$prompt = $prompt.Trim()
if ($prompt.Length -gt 2048) { throw 'Prompt exceeds documented provider limit.' }
$body = @{prompt=$prompt;steps=4} | ConvertTo-Json -Compress
function Decode-ImageResponse([string]$Json) {
    try { $obj = $Json | ConvertFrom-Json } catch { throw 'INVALID_JSON' }
    if ($obj.success -ne $true -or [string]::IsNullOrWhiteSpace([string]$obj.result.image)) { throw 'API_RESPONSE_FAILED' }
    try { [byte[]]$bytes = [Convert]::FromBase64String([string]$obj.result.image) } catch { throw 'INVALID_IMAGE_BASE64' }
    if ($bytes.Length -lt 8) { throw 'INVALID_IMAGE_BYTES' }
    if ($bytes[0] -eq 255 -and $bytes[1] -eq 216 -and $bytes[2] -eq 255) { $ext = '.jpg' }
    elseif ($bytes[0] -eq 137 -and $bytes[1] -eq 80 -and $bytes[2] -eq 78 -and $bytes[3] -eq 71) { $ext = '.png' }
    else { throw 'UNEXPECTED_IMAGE_TYPE' }
    return @{bytes=$bytes;extension=$ext}
}
if ($OfflineCheck) {
    $fixture = @{success=$true;result=@{image='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl6A6sAAAAASUVORK5CYII='}} | ConvertTo-Json -Depth 4
    $decoded = Decode-ImageResponse $fixture
    if ($decoded.extension -ne '.png') { throw 'Decoder self-check failed' }
    $rejected = $false
    try { $null = Decode-ImageResponse '{"success":false}' } catch { $rejected = $true }
    if (-not $rejected) { throw 'Failure response was not rejected' }
    $checks = @{status='offline-check-passed';networkRequests=0;baselineHash=$expected;promptCharacters=$prompt.Length;pngDecoder=$true;failedResponseRejected=$true;credentialsRequested=$false}
    [IO.Directory]::CreateDirectory($evidence) | Out-Null
    [IO.File]::WriteAllText((Join-Path $evidence 'offline-check.json'),($checks | ConvertTo-Json),$utf8)
    Write-Host 'OFFLINE CHECK PASSED. No credentials requested. No network call made.'
    return
}
if ([string]::IsNullOrEmpty($AccountId)) { throw 'AccountId is required.' }
Write-Host ''
Write-Host 'Cloudflare single-image test: P01 approved style, background only, no comic text.'
Write-Host 'Exactly one generation request; no retry; no website changes.'
Write-Host 'This consumes Workers AI quota. The script cannot verify your billing plan.'
Write-Host 'Check the Cloudflare dashboard first. Do NOT continue on a paid/unknown plan.'
$confirmation = Read-Host 'Type FREE only if you confirmed Workers Free and agree to one test'
if ($confirmation -cne 'FREE') { Write-Host 'CANCELLED. No request sent.'; return }
$secure = $null; $plain = $null; $bstr = [IntPtr]::Zero
$client = $null; $handler = $null; $request = $null; $response = $null; $result = $null
$run = Join-Path $evidence ('runs\' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '-' + [Guid]::NewGuid().ToString('N').Substring(0,8))
$meta = [ordered]@{status='not-started';model=$model;steps=4;styleRevision=$contract.revision;anchorSha256=$expected;referenceImageUploaded=$false;textLayer='not-generated';requestCount=0;automaticRetries=0;httpStatus=$null;errorCodes=@();image=$null}
try {
    $secure = Read-Host 'Paste API Token here (hidden input), then press Enter' -AsSecureString
    if ($secure.Length -eq 0) { Write-Host 'CANCELLED. Empty token.'; return }
    $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    $plain = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr).Trim()
    if ($plain -notmatch '^[A-Za-z0-9_-]+$') { Write-Host 'CANCELLED. Token contains unexpected characters; check the copied value.'; return }
    Add-Type -AssemblyName System.Net.Http
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    $handler = New-Object Net.Http.HttpClientHandler
    $handler.AllowAutoRedirect = $false
    $client = New-Object Net.Http.HttpClient($handler)
    $client.Timeout = [TimeSpan]::FromSeconds(120)
    $uri = 'https://api.cloudflare.com/client/v4/accounts/' + $AccountId + '/ai/run/' + $model
    $request = New-Object Net.Http.HttpRequestMessage([Net.Http.HttpMethod]::Post,$uri)
    $request.Headers.Authorization = New-Object Net.Http.Headers.AuthenticationHeaderValue('Bearer',$plain)
    $request.Content = New-Object Net.Http.StringContent($body,[Text.Encoding]::UTF8,'application/json')
    [IO.Directory]::CreateDirectory($run) | Out-Null
    [IO.File]::WriteAllText((Join-Path $run 'prompt.txt'),$prompt,$utf8)
    Write-Host 'Sending ONE request to api.cloudflare.com. Please wait; do not launch it again.'
    $meta.requestCount = 1
    $response = $client.SendAsync($request).GetAwaiter().GetResult()
    $meta.httpStatus = [int]$response.StatusCode
    $json = $response.Content.ReadAsStringAsync().GetAwaiter().GetResult()
    if (-not $response.IsSuccessStatusCode) {
        $meta.status = 'http-error'
        try {
            $errObj = $json | ConvertFrom-Json
            $meta.errorCodes = @($errObj.errors | ForEach-Object { if ([string]$_.code -match '^\d+$') { [string]$_.code } })
        } catch {}
        Write-Host ('FAILED. HTTP ' + $meta.httpStatus + '; error codes: ' + ($meta.errorCodes -join ','))
        Write-Host 'Stopped. No automatic retry. Share only this status, never the token.'
    } else {
        $result = Decode-ImageResponse $json
        $imageName = 'p01-cloudflare-raw' + $result.extension
        [IO.File]::WriteAllBytes((Join-Path $run $imageName),$result.bytes)
        $meta.status = 'image-received-visual-review-pending'
        $meta.image = $imageName
        $meta['imageSha256'] = (Get-FileHash -LiteralPath (Join-Path $run $imageName) -Algorithm SHA256).Hash
        Write-Host 'IMAGE RECEIVED. This is NOT a style-approval or website-integration result.'
        Write-Host ('Saved image: ' + (Join-Path $run $imageName))
    }
} catch {
    $meta.status = 'request-or-response-failed'
    # Never print exception bodies, request headers or provider raw response.
    Write-Host 'FAILED. Request/response could not complete. Stopped; no retry.'
    Write-Host ('HTTP status, if received: ' + $meta.httpStatus)
} finally {
    if ($run -and (Test-Path -LiteralPath $run)) {
        [IO.File]::WriteAllText((Join-Path $run 'result.json'),($meta | ConvertTo-Json -Depth 5),$utf8)
    }
    if ($request) { $request.Headers.Authorization = $null; $request.Dispose() }
    if ($response) { $response.Dispose() }
    if ($client) { $client.Dispose() }
    if ($handler) { $handler.Dispose() }
    if ($bstr -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr) }
    if ($secure) { $secure.Dispose() }
    $plain = $null; $secure = $null; $json = $null
    # AccountId is a non-secret validated parameter; assigning null triggers ValidatePattern.
    # Leave it to the short-lived child process instead of reassigning it during cleanup.
}
Write-Host 'Done. Credentials were not written to the result files. Close this test process.'
