const clockEl = document.getElementById('clock');
const alarmTimeInput = document.getElementById('alarm-time');
const alarmLabelInput = document.getElementById('alarm-label');
const addBtn = document.getElementById('add-btn');
const alarmListEl = document.getElementById('alarm-list');
const emptyMsg = document.getElementById('empty-msg');
const overlay = document.getElementById('overlay');
const ringLabel = document.getElementById('ring-label');
const ringTime = document.getElementById('ring-time');
const stopBtn = document.getElementById('stop-btn');
const beepAudio = document.getElementById('beep');

let alarms = JSON.parse(localStorage.getItem('alarms') || '[]');
let ringingId = null;

function pad(n) { return String(n).padStart(2, '0'); }

function nowHHMM() {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function nowHHMMSS() {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function updateClock() {
  clockEl.textContent = nowHHMMSS();
}

function saveAlarms() {
  localStorage.setItem('alarms', JSON.stringify(alarms));
}

function renderAlarms() {
  alarmListEl.querySelectorAll('.alarm-item').forEach(el => el.remove());
  emptyMsg.style.display = alarms.length ? 'none' : 'block';

  alarms.forEach(alarm => {
    const item = document.createElement('div');
    item.className = 'alarm-item' + (alarm.on ? '' : ' off');
    item.dataset.id = alarm.id;

    item.innerHTML = `
      <div class="alarm-info">
        <span class="alarm-time-text">${alarm.time}</span>
        <span class="alarm-label-text">${alarm.label || ''}</span>
      </div>
      <div class="alarm-controls">
        <label class="toggle">
          <input type="checkbox" ${alarm.on ? 'checked' : ''} />
          <span class="toggle-slider"></span>
        </label>
        <button class="delete-btn" title="削除">✕</button>
      </div>
    `;

    item.querySelector('input[type="checkbox"]').addEventListener('change', e => {
      alarm.on = e.target.checked;
      item.classList.toggle('off', !alarm.on);
      saveAlarms();
    });

    item.querySelector('.delete-btn').addEventListener('click', () => {
      alarms = alarms.filter(a => a.id !== alarm.id);
      saveAlarms();
      renderAlarms();
    });

    alarmListEl.appendChild(item);
  });
}

function playBeep() {
  // Web Audio API fallback beep if no audio file
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    function beep() {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.4, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.4);
    }
    beep();
    return setInterval(beep, 900);
  } catch {
    return null;
  }
}

let beepInterval = null;

function ringAlarm(alarm) {
  ringingId = alarm.id;
  ringLabel.textContent = alarm.label || '';
  ringTime.textContent = alarm.time;
  overlay.classList.remove('hidden');
  beepInterval = playBeep();
}

function stopAlarm() {
  overlay.classList.add('hidden');
  if (beepInterval) { clearInterval(beepInterval); beepInterval = null; }
  ringingId = null;
}

stopBtn.addEventListener('click', stopAlarm);

addBtn.addEventListener('click', () => {
  const time = alarmTimeInput.value;
  if (!time) { alarmTimeInput.focus(); return; }
  const alarm = {
    id: Date.now(),
    time,
    label: alarmLabelInput.value.trim(),
    on: true,
    firedDate: null,
  };
  alarms.push(alarm);
  saveAlarms();
  renderAlarms();
  alarmTimeInput.value = '';
  alarmLabelInput.value = '';
});

function checkAlarms() {
  if (ringingId !== null) return;
  const now = nowHHMM();
  const today = new Date().toDateString();
  alarms.forEach(alarm => {
    if (alarm.on && alarm.time === now && alarm.firedDate !== today) {
      alarm.firedDate = today;
      saveAlarms();
      ringAlarm(alarm);
    }
  });
}

setInterval(updateClock, 500);
setInterval(checkAlarms, 5000);
checkAlarms();
updateClock();
renderAlarms();
