# KU 막차 알리미 GitHub Pages 자동 배포 및 전송 스크립트

# 콘솔 인코딩 설정 (한글 깨짐 방지)
$OutputEncoding = [System.Text.Encoding]::UTF8
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

Clear-Host
Write-Host "======================================================" -ForegroundColor DarkRed
Write-Host "      KU 막차 알리미 GitHub Pages 자동 배포 도구" -ForegroundColor Crimson
Write-Host "======================================================" -ForegroundColor DarkRed
Write-Host ""

# 1. Git 설치 유무 판별
$gitCheck = Get-Command git -ErrorAction SilentlyContinue
if (-not $gitCheck) {
    Write-Host "[오류] 컴퓨터에 Git이 설치되어 있지 않거나 PATH 등록이 되어 있지 않습니다." -ForegroundColor Red
    Write-Host "Git을 설치(https://git-scm.com)하신 후 다시 실행해 주세요." -ForegroundColor Yellow
    Write-Host ""
    Read-Host "종료하려면 엔터를 누르세요..."
    Exit
}

# 2. 사용자 정보 수집
Write-Host "배포를 진행하기 전 GitHub에 빈 Public 저장소가 준비되어 있어야 합니다." -ForegroundColor Yellow
Write-Host ""
$username = Read-Host "1. 본인의 GitHub 사용자명(아이디)을 입력하세요"
$reponame = Read-Host "2. 업로드할 GitHub 저장소(Repository) 이름을 입력하세요"

if ([string]::IsNullOrEmpty($username) -or [string]::IsNullOrEmpty($reponame)) {
    Write-Host ""
    Write-Host "[오류] 사용자명과 저장소 이름은 공백일 수 없습니다." -ForegroundColor Red
    Write-Host ""
    Read-Host "종료하려면 엔터를 누르세요..."
    Exit
}

$username = $username.Trim()
$reponame = $reponame.Trim()
$remoteUrl = "https://github.com/$username/$reponame.git"
$pagesUrl = "https://$username.github.io/$reponame/"

Write-Host ""
Write-Host "------------------------------------------------------"
Write-Host "입력 확인 정보:" -ForegroundColor Cyan
Write-Host "• GitHub 원격 주소: $remoteUrl"
Write-Host "• 웹 페이지 주소:   $pagesUrl"
Write-Host "------------------------------------------------------"
Write-Host ""

$confirm = Read-Host "위 정보가 맞습니까? (Y/N)"
if ($confirm -ne "Y" -and $confirm -ne "y" -and $confirm -ne "") {
    Write-Host "취소되었습니다." -ForegroundColor Yellow
    Exit
}

Write-Host ""
Write-Host "[1/4] Git 저장소를 설정하는 중..." -ForegroundColor Cyan

# .git 폴더 없을 시 초기화
if (-not (Test-Path .git)) {
    git init
}

# .gitignore 임시 구성 (node_modules 폴더 배포 차단)
if (-not (Test-Path .gitignore)) {
    New-Item -ItemType File -Name ".gitignore" -Value "node_modules/`n.DS_Store`n.vscode/`n.gemini/`n" -Force | Out-Null
}

Write-Host "[2/4] 모든 파일을 커밋하는 중..." -ForegroundColor Cyan
git add .
git commit -m "Deploy to GitHub Pages" --allow-empty

# 브랜치를 main으로 강제 설정
git branch -M main

Write-Host "[3/4] GitHub 원격 연결 설정 중..." -ForegroundColor Cyan
# 기존 origin 원격지가 존재하면 정리 후 등록
$hasRemote = git remote
if ($hasRemote -contains "origin") {
    git remote remove origin
}
git remote add origin $remoteUrl

Write-Host ""
Write-Host "======================================================" -ForegroundColor Yellow
Write-Host " 잠시 후 GitHub 로그인 요청 창이 뜰 수 있습니다." -ForegroundColor Yellow
Write-Host " 로그인(인증)을 완료하면 전송이 계속 진행됩니다." -ForegroundColor Yellow
Write-Host "======================================================" -ForegroundColor Yellow
Write-Host ""

Write-Host "[4/4] GitHub 서버로 코드 밀어내는 중 (git push)..." -ForegroundColor Cyan
git push -u origin main --force

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "======================================================" -ForegroundColor Green
    Write-Host " 🎉 GitHub 전송이 완료되었습니다!" -ForegroundColor Green
    Write-Host "======================================================" -ForegroundColor Green
    Write-Host "GitHub Pages 서버가 빌드되는 데 약 1~2분이 걸립니다." -ForegroundColor Green
    Write-Host ""
    Write-Host "웹사이트 주소: " -NoNewline
    Write-Host "$pagesUrl" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "※ 배포가 안 될 경우 확인 사항:" -ForegroundColor Yellow
    Write-Host "1. GitHub 저장소의 [Settings] -> [Pages] 탭으로 들어갑니다." -ForegroundColor Yellow
    Write-Host "2. Build and deployment의 Branch가 'main' 및 '/ (root)'로 선택되어 저장되었는지 확인하세요." -ForegroundColor Yellow
    Write-Host ""
} else {
    Write-Host ""
    Write-Host "[오류] 업로드에 실패했습니다. 다음을 확인해 주세요:" -ForegroundColor Red
    Write-Host "1. GitHub에 '$reponame' 이라는 이름의 저장소를 Public 상태로 미리 만들어 두었나요?" -ForegroundColor Yellow
    Write-Host "2. 사용자명($username)이 올바르고 본인의 계정이 맞나요?" -ForegroundColor Yellow
    Write-Host "3. 로그인 인증창에서 로그인 처리를 정상 완료했나요?" -ForegroundColor Yellow
}

Write-Host ""
Read-Host "완료하려면 엔터를 누르세요..."
