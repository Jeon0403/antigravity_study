// Domestic variables to manage app state
let savedRoutes = [];
let activeRouteId = null;
let warningBuffer = 20; // Default warning buffer in minutes
let notificationsEnabled = true;
let timerInterval = null;
let lastNotifiedRouteId = null;
let lastNotifiedLevel = null; // 'none', 'notice', 'warning', 'danger', 'missed'

// Constants for time conversions
const SECONDS_IN_MINUTE = 60;

// Initialize when DOM content is loaded
document.addEventListener('DOMContentLoaded', () => {
  initSettings();
  initClock();
  loadRoutes();
  initModal();
  
  // Start the main countdown and dashboard updater loop
  startAppLoop();
});

// 2. Settings (Warning Buffer, Toggle Notifications, Test Alert)
function initSettings() {
  const bufferSelector = document.getElementById('buffer-selector');
  const toggleNotifications = document.getElementById('toggle-notifications');
  const btnTestAlert = document.getElementById('btn-test-alert');

  // Load settings from localStorage
  const savedBuffer = localStorage.getItem('warningBuffer');
  if (savedBuffer) {
    warningBuffer = parseInt(savedBuffer, 10);
    // Highlight correct button
    const buttons = bufferSelector.querySelectorAll('.setting-option-btn');
    buttons.forEach(btn => {
      if (parseInt(btn.dataset.minutes, 10) === warningBuffer) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
  }

  const savedNotif = localStorage.getItem('notificationsEnabled');
  if (savedNotif !== null) {
    notificationsEnabled = savedNotif === 'true';
    toggleNotifications.checked = notificationsEnabled;
  }

  // Buffer button click handlers
  bufferSelector.addEventListener('click', (e) => {
    if (e.target.classList.contains('setting-option-btn')) {
      const buttons = bufferSelector.querySelectorAll('.setting-option-btn');
      buttons.forEach(btn => btn.classList.remove('active'));
      
      e.target.classList.add('active');
      warningBuffer = parseInt(e.target.dataset.minutes, 10);
      localStorage.setItem('warningBuffer', warningBuffer);
      
      // Force update UI immediately
      updateDashboard();
    }
  });

  // Notification toggle
  toggleNotifications.addEventListener('change', (e) => {
    notificationsEnabled = e.target.checked;
    localStorage.setItem('notificationsEnabled', notificationsEnabled);
    
    // Request permission if enabling
    if (notificationsEnabled && typeof Notification !== 'undefined') {
      if (Notification.permission !== 'granted') {
        Notification.requestPermission();
      }
    }
  });

  // Test Notification Button
  btnTestAlert.addEventListener('click', () => {
    showSystemNotification("KU 막차 알리미", "🔔 웹 데스크톱 알림이 정상 작동 중입니다! 막차 시간에 알림을 보내드릴게요.");
  });
}

// 3. Live Clock Widget
function initClock() {
  const liveClock = document.getElementById('live-clock');
  const liveDate = document.getElementById('live-date');
  const weekDays = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];

  function updateClock() {
    const now = new Date();
    
    // Time format
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    liveClock.textContent = `${hours}:${minutes}:${seconds}`;

    // Date format
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const date = String(now.getDate()).padStart(2, '0');
    const day = weekDays[now.getDay()];
    liveDate.textContent = `${year}년 ${month}월 ${date}일 ${day}`;
  }

  updateClock();
  setInterval(updateClock, 1000);
}

// 4. Data Loading and Saving (Saved Routes)
function loadRoutes() {
  const stored = localStorage.getItem('savedRoutes');
  if (stored) {
    try {
      savedRoutes = JSON.parse(stored);
    } catch (e) {
      console.error('Error parsing saved routes', e);
      savedRoutes = [];
    }
  }

  // If empty, load defaults from global transitDatabase (loaded via transit-db.js script tag)
  if (savedRoutes.length === 0 && typeof transitDatabase !== 'undefined') {
    savedRoutes = [...transitDatabase];
    localStorage.setItem('savedRoutes', JSON.stringify(savedRoutes));
  }

  // Load active route ID
  activeRouteId = localStorage.getItem('activeRouteId');
  if (!activeRouteId && savedRoutes.length > 0) {
    activeRouteId = savedRoutes[0].id;
    localStorage.setItem('activeRouteId', activeRouteId);
  }

  renderRoutes();
}

function saveRoutes() {
  localStorage.setItem('savedRoutes', JSON.stringify(savedRoutes));
  renderRoutes();
}

function renderRoutes() {
  const container = document.getElementById('route-list-container');
  container.innerHTML = '';

  if (savedRoutes.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <svg viewBox="0 0 24 24">
          <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
        </svg>
        <div class="empty-state-text">등록된 귀가 경로가 없습니다.</div>
      </div>
    `;
    return;
  }

  const isWeekend = checkIfWeekend();

  savedRoutes.forEach(route => {
    const item = document.createElement('div');
    item.className = `route-item ${route.id === activeRouteId ? 'active' : ''}`;
    item.dataset.id = route.id;

    const lastTime = isWeekend ? route.schedule.weekend : route.schedule.weekday;
    
    // Icon mapping based on transit type
    let typeIcon = '🚇';
    if (route.type === 'bus') typeIcon = '🚌';
    if (route.type === 'mixed') typeIcon = '🚶';

    item.innerHTML = `
      <div class="route-item-title">${escapeHtml(route.name)}</div>
      <div class="route-item-info">
        <span class="route-item-type">${typeIcon} ${escapeHtml(route.from.split(' ')[0])}</span>
        <span class="route-item-time">막차 ${lastTime}</span>
      </div>
      <button class="btn-delete-route" title="삭제">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
      </button>
    `;

    // Click item to set active
    item.addEventListener('click', (e) => {
      // Ignore if clicking the delete button
      if (e.target.closest('.btn-delete-route')) return;

      activeRouteId = route.id;
      localStorage.setItem('activeRouteId', activeRouteId);
      
      // Highlight active in UI
      document.querySelectorAll('.route-item').forEach(el => el.classList.remove('active'));
      item.classList.add('active');

      // Reset notification tracking when switching routes
      lastNotifiedRouteId = null;
      lastNotifiedLevel = null;

      updateDashboard();
    });

    // Delete button click
    const deleteBtn = item.querySelector('.btn-delete-route');
    deleteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (confirm(`'${route.name}' 경로를 삭제하시겠습니까?`)) {
        savedRoutes = savedRoutes.filter(r => r.id !== route.id);
        
        // Handle active route replacement
        if (activeRouteId === route.id) {
          activeRouteId = savedRoutes.length > 0 ? savedRoutes[0].id : null;
          if (activeRouteId) {
            localStorage.setItem('activeRouteId', activeRouteId);
          } else {
            localStorage.removeItem('activeRouteId');
          }
        }
        
        saveRoutes();
        updateDashboard();
      }
    });

    container.appendChild(item);
  });
}

// Helper: Escape HTML string
function escapeHtml(str) {
  return str.replace(/[&<>'"]/g, 
    tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
  );
}

// Helper: Check if today is a weekend or holiday
function checkIfWeekend() {
  const today = new Date();
  const day = today.getDay();
  // 0 is Sunday, 6 is Saturday
  return day === 0 || day === 6;
}

// 5. Main Timer & Dashboard Updates
function startAppLoop() {
  updateDashboard();
  timerInterval = setInterval(updateDashboard, 1000);
}

// Core algorithm to parse and calculate target date times under midnight boundaries
function getTargetDateTime(scheduleTime) {
  const [hours, minutes] = scheduleTime.split(':').map(Number);
  const now = new Date();
  const target = new Date(now);
  target.setHours(hours, minutes, 0, 0);

  // Handle post-midnight transit runs (e.g. 00:30 or 01:10)
  // If scheduled time is early morning (00:00 - 03:59) and current time is late evening (18:00 - 23:59),
  // target is on the next calendar day.
  if (hours < 4 && now.getHours() >= 18) {
    target.setDate(target.getDate() + 1);
  }

  // If scheduled time is late night (18:00 - 23:59) and current time is early morning (00:00 - 05:00),
  // target was yesterday, which means it has already passed.
  if (hours >= 18 && now.getHours() <= 5) {
    target.setDate(target.getDate() - 1);
  }

  return target;
}

function updateDashboard() {
  const activeRoute = savedRoutes.find(r => r.id === activeRouteId);
  
  const activeTitle = document.getElementById('active-route-title');
  const activePathInfo = document.getElementById('active-route-path-info');
  const countdownTimer = document.getElementById('countdown-timer');
  const statusBadge = document.getElementById('active-status-badge');
  const progressBar = document.getElementById('timeline-progress-bar');
  const targetTimeLabel = document.getElementById('active-route-target-time');
  const recommendationBox = document.getElementById('recommendation-box');
  const dashboardCard = document.getElementById('active-countdown-card');

  if (!activeRoute) {
    activeTitle.textContent = "선택된 경로가 없습니다";
    activePathInfo.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline></svg> 왼쪽 목록에서 경로를 선택하거나 새로 추가해 주세요.`;
    countdownTimer.innerHTML = `--<span class="countdown-time-unit">분</span>--<span class="countdown-time-unit">초</span>`;
    statusBadge.textContent = "대기 중";
    statusBadge.className = "status-badge";
    progressBar.style.width = "0%";
    targetTimeLabel.textContent = "막차 시각 --:--";
    recommendationBox.textContent = "경로를 먼저 선택하시면 막차 남은 시간에 맞춰 행동 요령을 추천해 드립니다.";
    dashboardCard.removeAttribute('style');
    return;
  }

  // Determine target last transit time
  const isWeekend = checkIfWeekend();
  const scheduleTime = isWeekend ? activeRoute.schedule.weekend : activeRoute.schedule.weekday;
  
  // Update Header details
  activeTitle.textContent = activeRoute.name;
  activePathInfo.innerHTML = `
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
    노선 정보: ${escapeHtml(activeRoute.path || `${activeRoute.from} ➔ ${activeRoute.to}`)}
  `;
  targetTimeLabel.textContent = `${isWeekend ? '주말/공휴일' : '평일'} 막차 시각 ${scheduleTime}`;

  // Time math
  const now = new Date();
  const targetTime = getTargetDateTime(scheduleTime);
  const diffMs = targetTime - now;
  const diffSec = Math.floor(diffMs / 1000);

  // Buffer variables (in seconds)
  const walkingSec = activeRoute.buffer * SECONDS_IN_MINUTE;
  const warningSec = warningBuffer * SECONDS_IN_MINUTE;
  const noticeSec = (warningBuffer + 15) * SECONDS_IN_MINUTE;

  let currentLevel = 'none';
  let badgeText = '';
  let badgeColor = '';
  let badgeGlow = '';
  let recommendText = '';

  if (diffSec <= 0) {
    // 1. MISSED (막차 끊김)
    currentLevel = 'missed';
    badgeText = '운행 종료';
    badgeColor = 'var(--color-missed)';
    badgeGlow = 'var(--color-missed-glow)';
    
    countdownTimer.innerHTML = `<span style="font-size:32px; font-weight:800; color:var(--color-text-secondary)">오늘의 막차가 끊겼습니다</span>`;
    progressBar.style.width = "100%";
    
    recommendText = `안타깝게도 막차가 종료되었습니다. 무리하게 뛰지 마시고 다음 대안을 권장합니다:<br>
      • <strong>택시 탑승</strong>: 카카오T, UT 앱 등을 실행해 즉시 호출하세요.<br>
      • <strong>대안 심야버스</strong>: 인근을 지나는 서울 심야 올빼미 버스(N버스 등) 노선이 있는지 지도 앱에서 확인해보세요.<br>
      • <strong>안전 대피소</strong>: 안암오거리 인근 24시 카페나 프랜차이즈 매장 등 안전한 장소로 이동하세요.`;
  } else {
    // Render countdown timer HH:MM:SS
    const h = Math.floor(diffSec / 3600);
    const m = Math.floor((diffSec % 3600) / 60);
    const s = diffSec % 60;
    
    let timeHtml = '';
    if (h > 0) {
      timeHtml += `${h}<span class="countdown-time-unit">시간</span>`;
    }
    timeHtml += `${m}<span class="countdown-time-unit">분</span>${s}<span class="countdown-time-unit">초</span>`;
    countdownTimer.innerHTML = timeHtml;

    // Calculate percentage for progress bar
    const maxTrackSec = 120 * SECONDS_IN_MINUTE;
    const progressPercent = Math.min(100, Math.max(0, ((maxTrackSec - diffSec) / maxTrackSec) * 100));
    progressBar.style.width = `${progressPercent}%`;

    // Determine Risk Level & Recommendation
    if (diffSec > noticeSec) {
      // 2. SAFE (안전)
      currentLevel = 'safe';
      badgeText = '안전';
      badgeColor = 'var(--color-safe)';
      badgeGlow = 'var(--color-safe-glow)';
      
      recommendText = `막차 시간까지 아직 <strong>여유가 아주 많습니다.</strong><br>
        • 무리하게 일어나지 않으셔도 되며, 하던 일(공부/이야기)을 차분히 계속하셔도 좋습니다.<br>
        • 도보 이동 시간(약 ${activeRoute.buffer}분)을 고려해, 타이머가 '주의' 단계로 내려가면 짐 정리를 시작해 보세요.`;
    } else if (diffSec > warningSec && diffSec <= noticeSec) {
      // 3. NOTICE (주의)
      currentLevel = 'notice';
      badgeText = '주의';
      badgeColor = 'var(--color-notice)';
      badgeGlow = 'var(--color-notice-glow)';
      
      recommendText = `막차 시간이 다가오고 있습니다. 슬슬 귀가 준비를 인지하세요.<br>
        • <strong>소지품 정리</strong>: 노트북, 책, 핸드폰 충전기 등을 차근차근 챙기세요.<br>
        • <strong>인사 나누기</strong>: 술자리나 약속 중이라면 지인들과 정겨운 마무리 대화를 나누고 귀가를 알리세요.`;
    } else if (diffSec > walkingSec && diffSec <= warningSec) {
      // 4. WARNING (경고)
      currentLevel = 'warning';
      badgeText = '출발 경고';
      badgeColor = 'var(--color-warning)';
      badgeGlow = 'var(--color-warning-glow)';
      
      const timeToLeave = Math.floor((diffSec - walkingSec) / 60);
      recommendText = `<strong>🚨 지금 즉시 출발해야 합니다!</strong><br>
        • 정류장/역까지 걸어서 도착하는 데 ${activeRoute.buffer}분이 걸립니다.<br>
        • <strong>${timeToLeave > 0 ? `${timeToLeave}분 이내` : '지금 바로'}</strong> 나가지 않으면 도보로 플랫폼 진입이 촉박할 수 있습니다.<br>
        • 소지품을 대충 챙겨 가방에 쓸어 담고 즉시 역/정류장으로 걸어가세요.`;
    } else {
      // 5. DANGER (대피 / 뛰어가기)
      currentLevel = 'danger';
      badgeText = '대피 및 달리기';
      badgeColor = 'var(--color-danger)';
      badgeGlow = 'var(--color-danger-glow)';
      
      recommendText = `<strong>🏃‍♂️ 달리기 및 우회 경로 권장 (초비상)!</strong><br>
        • 일반적인 걸음으로는 승강장 진입 전 막차가 출발할 확률이 95% 이상입니다.<br>
        • <strong>뛰어가거나</strong>, 주변에 배치된 <strong>서울시 따릉이</strong> 또는 전동 킥보드를 이용하세요.<br>
        • <strong>한 정거장 전략</strong>: 지하철의 경우 다음 정차역(예: 보문역/동묘앞역 등) 방향으로 이동해 환승 시간을 보완할 수도 있습니다.`;
    }
  }

  // Update Badge CSS & Text
  statusBadge.textContent = badgeText;
  statusBadge.style.backgroundColor = badgeColor;
  statusBadge.style.borderColor = badgeColor;
  statusBadge.style.boxShadow = `0 0 12px ${badgeGlow}`;
  
  if (currentLevel === 'danger') {
    statusBadge.classList.add('danger');
  } else {
    statusBadge.classList.remove('danger');
  }

  // Set card status colors dynamically using CSS variables
  dashboardCard.style.setProperty('--status-color-text', badgeColor);
  dashboardCard.style.setProperty('--status-color-glow', badgeGlow);

  // Update recommendations text
  recommendationBox.innerHTML = recommendText;

  // 6. Push Notifications Logic
  handleAlertTrigger(activeRoute, currentLevel, Math.floor(diffSec / 60));
}

// Triggers system desktop notifications at transitions of risk levels
function handleAlertTrigger(route, level, minutesRemaining) {
  // Only alert if notifications are enabled and route is set
  if (!notificationsEnabled || !route) return;

  // Prevent multiple notifications for the same state on the same route
  if (lastNotifiedRouteId === route.id && lastNotifiedLevel === level) return;

  // Let's only fire notifications for states: notice, warning, danger, missed
  if (level === 'none' || level === 'safe') return;

  let title = `[KU 막차 알리미] ${route.name}`;
  let body = '';

  if (level === 'notice') {
    body = `⏰ 막차 탑승 30분 전 주의 단계입니다! 슬슬 짐을 정리할 준비를 하세요.`;
  } else if (level === 'warning') {
    body = `🚨 경고! 막차 출발이 약 ${minutesRemaining}분 남았습니다. 도보 이동 버퍼 시간에 진입했으니 지금 즉시 출발하세요!`;
  } else if (level === 'danger') {
    body = `🏃‍♂️ 대피 및 달리기! 막차 탑승까지 단 ${minutesRemaining}분 남았습니다. 전속력으로 달리거나 대체 수단을 찾으세요!`;
  } else if (level === 'missed') {
    body = `😢 막차가 이미 끊겼습니다. 귀가 전략을 수정하시어 안전하게 복귀하세요.`;
  }

  showSystemNotification(title, body);

  // Track notified state
  lastNotifiedRouteId = route.id;
  lastNotifiedLevel = level;
}

// Wrapper for Notification API
function showSystemNotification(title, body) {
  if (typeof Notification === 'undefined') return;

  if (Notification.permission === 'granted') {
    new Notification(title, { body, icon: 'assets/icon.png' });
  } else if (Notification.permission !== 'denied') {
    Notification.requestPermission().then(permission => {
      if (permission === 'granted') {
        new Notification(title, { body, icon: 'assets/icon.png' });
      }
    });
  }
}

// Request notification permission early
if (typeof Notification !== 'undefined') {
  if (Notification.permission !== 'granted' && Notification.permission !== 'denied') {
    Notification.requestPermission();
  }
}

// 7. Modal Control and Presets populator
function initModal() {
  const modal = document.getElementById('modal-overlay');
  const btnOpen = document.getElementById('btn-open-modal');
  const btnClose = document.getElementById('btn-close-modal');
  const btnCancel = document.getElementById('btn-cancel-modal');
  const btnSave = document.getElementById('btn-save-route');
  
  const presetSelect = document.getElementById('form-select-preset');

  // Input Fields
  const inputName = document.getElementById('form-route-name');
  const inputFrom = document.getElementById('form-route-from');
  const inputTo = document.getElementById('form-route-to');
  const inputType = document.getElementById('form-route-type');
  const inputDuration = document.getElementById('form-route-duration');
  const inputBuffer = document.getElementById('form-route-buffer');
  const inputWeekday = document.getElementById('form-route-weekday');
  const inputWeekend = document.getElementById('form-route-weekend');
  const inputRecommend = document.getElementById('form-route-recommendation');

  // Populate presets inside modal dropdown
  if (typeof transitDatabase !== 'undefined') {
    transitDatabase.forEach(preset => {
      const opt = document.createElement('option');
      opt.value = preset.id;
      opt.textContent = preset.name;
      presetSelect.appendChild(opt);
    });
  }

  // Preset Auto Fill handler
  presetSelect.addEventListener('change', () => {
    const selectedId = presetSelect.value;
    if (selectedId === 'custom') {
      // Clear or set default
      inputName.value = '';
      inputFrom.value = '';
      inputTo.value = '';
      inputType.value = 'subway';
      inputDuration.value = 40;
      inputBuffer.value = 8;
      inputWeekday.value = '23:30';
      inputWeekend.value = '22:30';
      inputRecommend.value = '';
      return;
    }

    const preset = transitDatabase.find(p => p.id === selectedId);
    if (preset) {
      inputName.value = preset.name.replace(' ➔ ', '➔');
      inputFrom.value = preset.from;
      inputTo.value = preset.to;
      inputType.value = preset.type;
      inputDuration.value = preset.duration;
      inputBuffer.value = preset.buffer;
      inputWeekday.value = preset.schedule.weekday;
      inputWeekend.value = preset.schedule.weekend;
      inputRecommend.value = preset.recommendation || '';
    }
  });

  // Modal Open/Close triggers
  btnOpen.addEventListener('click', () => {
    modal.classList.add('active');
    presetSelect.value = 'custom';
    presetSelect.dispatchEvent(new Event('change'));
  });

  const closeModal = () => {
    modal.classList.remove('active');
  };

  btnClose.addEventListener('click', closeModal);
  btnCancel.addEventListener('click', closeModal);

  // Form Save
  btnSave.addEventListener('click', () => {
    // Validate inputs
    const name = inputName.value.trim();
    const from = inputFrom.value.trim();
    const to = inputTo.value.trim();
    const type = inputType.value;
    const duration = parseInt(inputDuration.value, 10) || 40;
    const buffer = parseInt(inputBuffer.value, 10) || 8;
    const weekday = inputWeekday.value;
    const weekend = inputWeekend.value;
    const recommendation = inputRecommend.value.trim();

    if (!name || !from || !to || !weekday || !weekend) {
      alert('필수 입력 항목을 채워주세요. (경로 이름, 출발지, 도착지, 막차 시간)');
      return;
    }

    const newRoute = {
      id: 'custom-' + Date.now(),
      name,
      from,
      to,
      type,
      duration,
      buffer,
      path: `${from} ➔ ${to}`,
      schedule: {
        weekday,
        weekend
      },
      recommendation
    };

    savedRoutes.push(newRoute);
    activeRouteId = newRoute.id;
    localStorage.setItem('activeRouteId', activeRouteId);
    
    saveRoutes();
    closeModal();
    updateDashboard();
  });
}
