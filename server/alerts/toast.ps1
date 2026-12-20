# Shows one Windows toast. Every text arrives as JSON on stdin and becomes a DOM text node, so none
# of them is ever read as script or XML.
# Keep this file ASCII: Windows PowerShell 5.1 reads it in the local code page.
param([switch]$DryRun)  # print the XML instead of showing it

$ErrorActionPreference = 'Stop'
$data = [Console]::In.ReadToEnd() | ConvertFrom-Json

$null = [Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom.XmlDocument, ContentType = WindowsRuntime]
$null = [Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime]
$null = [Windows.UI.Notifications.ToastNotification, Windows.UI.Notifications, ContentType = WindowsRuntime]
$null = [Windows.UI.Notifications.NotificationSetting, Windows.UI.Notifications, ContentType = WindowsRuntime]

$xml = [Windows.Data.Xml.Dom.XmlDocument]::new()
$xml.LoadXml('<toast activationType="protocol"><visual><binding template="ToastGeneric"/></visual></toast>')
$xml.DocumentElement.SetAttribute('launch', $data.url)
$binding = $xml.SelectSingleNode('//binding')
foreach ($part in 'title', 'body', 'place') {
    if (-not $data.$part) { continue }
    $text = $xml.CreateElement('text')
    if ($part -eq 'place') { $text.SetAttribute('placement', 'attribution') }  # small print at the bottom
    $null = $text.AppendChild($xml.CreateTextNode($data.$part))
    $null = $binding.AppendChild($text)
}
$toast = [Windows.UI.Notifications.ToastNotification]::new($xml)

# Windows drops toasts of an ID it does not know, so use PowerShell's own until ours is registered.
$app = 'SeoulApt59.Monitor'
if (-not (Test-Path "HKCU:\Software\Classes\AppUserModelId\$app")) {
    $app = '{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\WindowsPowerShell\v1.0\powershell.exe'
}
$notifier = [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier($app)

if ($DryRun) {
    [Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
    $app
    $xml.GetXml()
    exit 0
}

# Show() says nothing when notifications are switched off. Empty = this ID has not shown a toast yet.
$setting = "$($notifier.Setting)"
if ($setting -notin '', 'Enabled') {
    $setting
    exit 3
}
$notifier.Show($toast)
