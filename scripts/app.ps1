# 켜기, 끄기, 로그인 시 자동 실행. 더블클릭용 .bat 파일이 이 스크립트를 부른다.
param([Parameter(Mandatory)][ValidateSet('start', 'stop', 'autostart-on', 'autostart-off')][string]$Action)

$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
Set-Location $root
$python = Join-Path $root '.venv\Scripts\python.exe'
$pythonw = Join-Path $root '.venv\Scripts\pythonw.exe'
$pidFile = Join-Path $root 'data\server.pid'
$shortcut = Join-Path ([Environment]::GetFolderPath('Startup')) 'Seoul59.lnk'
$appKey = 'HKCU:\Software\Classes\AppUserModelId\SeoulApt59.Monitor'

function Install-Environment {
    if (Test-Path $pythonw) { return }
    Write-Host '실행 환경을 만듭니다 (처음 한 번)...'
    py -3.11 -m venv .venv
    if ($LASTEXITCODE) { throw 'Python 3.11 이 필요합니다. python.org 에서 설치해 주세요.' }
    & $python -m pip install --disable-pip-version-check -q -r requirements.txt
    if ($LASTEXITCODE) { throw '필요한 패키지를 설치하지 못했습니다. 인터넷 연결을 확인해 주세요.' }
}

switch ($Action) {
    'start' {
        Install-Environment
        # 처음에는 과거 기록을 채우는 과정이 보이도록 창을 띄운 채 실행한다
        if (Test-Path 'data\app.db') { Start-Process $pythonw 'run.py' -WorkingDirectory $root }
        else { & $python run.py }
    }
    'stop' {
        $id = if (Test-Path $pidFile) { [int](Get-Content $pidFile) } else { 0 }
        $process = Get-CimInstance Win32_Process -Filter "ProcessId = $id"
        # 번호가 다른 프로그램에 다시 쓰였을 수 있으니 우리 서버인지 확인하고 끈다
        if ($id -and $process.CommandLine -like '*run.py*') {
            Stop-Process -Id $id
            Write-Host '껐습니다.'
        } else {
            Write-Host '실행 중이 아닙니다.'
        }
        if (Test-Path $pidFile) { Remove-Item $pidFile }
    }
    'autostart-on' {
        Install-Environment
        $link = (New-Object -ComObject WScript.Shell).CreateShortcut($shortcut)
        $link.TargetPath = $pythonw
        $link.Arguments = 'run.py --no-browser'
        $link.WorkingDirectory = $root
        $link.Save()
        # 윈도우 알림에 "Windows PowerShell" 대신 이 앱의 이름과 아이콘이 보이게 한다
        New-Item -Path $appKey -Force | Out-Null
        Set-ItemProperty -Path $appKey -Name DisplayName -Value '서울 59㎡ 호가'
        Set-ItemProperty -Path $appKey -Name IconUri -Value (Join-Path $root 'web\assets\icon.png')
        Write-Host '이제 윈도우에 로그인하면 자동으로 켜집니다.'
    }
    'autostart-off' {
        if (Test-Path $shortcut) { Remove-Item $shortcut }
        if (Test-Path $appKey) { Remove-Item $appKey -Recurse }
        Write-Host '자동 실행을 껐습니다.'
    }
}
