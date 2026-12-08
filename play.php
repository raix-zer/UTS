<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Play Classroom Feud</title>
<style>
  body {
    font-family: system-ui, sans-serif;
    background: radial-gradient(circle at top, #1e3a8a 0%, #090d16 80%);
    color: #fff;
    text-align: center;
    padding: 18px 12px;
    margin: 0;
    min-height: 100vh;
  }
  .logo-badge {
    display: inline-block;
    background: radial-gradient(ellipse at center, #1d4ed8, #0f172a);
    border: 3px solid #fbbf24;
    border-radius: 50%;
    padding: 8px 26px;
    margin-bottom: 12px;
    box-shadow: 0 0 18px rgba(251, 191, 36, 0.5);
    font-family: 'Arial Black', sans-serif;
    color: #fde047;
    font-size: 20px;
    letter-spacing: 1px;
  }
  .box {
    background: linear-gradient(180deg, #1e293b, #0f172a);
    border: 3px solid #fbbf24;
    color: #fff;
    max-width: 440px;
    margin: 10px auto;
    padding: 20px;
    border-radius: 18px;
    box-shadow: 0 12px 30px rgba(0,0,0,0.6);
  }
  input, button {
    width: 100%;
    padding: 14px;
    margin: 8px 0;
    border-radius: 10px;
    font-size: 17px;
    box-sizing: border-box;
  }
  input {
    background: #0f172a;
    color: #fff;
    border: 2px solid #60a5fa;
    text-align: center;
    font-weight: bold;
  }
  input::placeholder { color: #94a3b8; }
  button.primary-btn {
    background: linear-gradient(180deg, #fde047, #f59e0b);
    color: #090d16;
    border: none;
    font-weight: 900;
    cursor: pointer;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    box-shadow: 0 4px 0 #b45309;
  }
  button.primary-btn:active { transform: translateY(2px); box-shadow: 0 2px 0 #b45309; }

  /* Kahoot-style Avatar Picker Grid */
  .avatar-grid {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: 8px;
    margin: 10px 0 14px;
  }
  .avatar-opt {
    background: #0f172a;
    border: 2px solid #334155;
    border-radius: 12px;
    font-size: 26px;
    padding: 6px 0;
    cursor: pointer;
    transition: transform 0.15s, border-color 0.15s;
  }
  .avatar-opt.selected {
    border-color: #fde047;
    background: #1e3a8a;
    transform: scale(1.12);
    box-shadow: 0 0 12px rgba(253, 224, 71, 0.6);
  }

  #feedback { font-weight: 800; margin: 10px 0; font-size: 16px; padding: 10px; border-radius: 10px; display: none; }
  .fb-success { display: block !important; background: #14532d; color: #86efac; border: 2px solid #22c55e; }
  .fb-wrong { display: block !important; background: #7f1d1d; color: #fecaca; border: 2px solid #ef4444; animation: shake 0.35s; }
  .fb-taken { display: block !important; background: #78350f; color: #fde68a; border: 2px solid #f59e0b; }
  @keyframes shake {
    0%, 100% { transform: translateX(0); }
    25% { transform: translateX(-6px); }
    75% { transform: translateX(6px); }
  }

  .mini-board { margin-top: 12px; display: flex; flex-direction: column; gap: 8px; }
  .mini-tile {
    background: linear-gradient(180deg, #2563eb, #1e3a8a);
    color: #fff;
    border: 2px solid #93c5fd;
    border-radius: 10px;
    padding: 10px 14px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-weight: 800;
    font-size: 15px;
  }
  .mini-tile.hidden { justify-content: center; background: #172554; border-color: #3b82f6; }
  .mini-num {
    background: #fde047;
    color: #000;
    width: 30px;
    height: 24px;
    border-radius: 50%;
    border: 2px solid #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 13px;
    font-weight: 900;
  }
  .mini-pts {
    background: #0f172a;
    border: 1px solid #fde047;
    color: #fde047;
    padding: 2px 8px;
    border-radius: 6px;
    font-size: 14px;
  }
  .strikes-bar { color: #ef4444; font-weight: 900; font-size: 22px; letter-spacing: 6px; margin-top: 8px; min-height: 26px; }
</style>
</head>
<body>

<div class="logo-badge">CLASSROOM FEUD</div>

<div id="joinCard" class="box">
  <h3 style="color:#fde047;margin:0 0 10px;">CONTESTANT SIGN-IN</h3>
  <input type="text" id="pinInput" placeholder="6-Digit Room PIN" maxlength="6">
  <input type="text" id="nameInput" placeholder="Your Nickname" maxlength="16">

  <div style="font-size:12px;color:#cbd5e1;font-weight:700;margin-top:8px;text-transform:uppercase;">Pick Your Character</div>
  <div class="avatar-grid" id="avatarGrid"></div>

  <button class="primary-btn" onclick="joinRoom()">Step Up to the Podium</button>
</div>

<div id="playCard" class="box" style="display:none;">
  <div style="display:flex;justify-content:space-between;align-items:center;font-weight:bold;color:#cbd5e1;font-size:15px;">
    <span id="playerLabel" style="color:#fde047;"></span>
    <span>Score: <span id="myScore" style="color:#4ade80;font-size:18px;">0</span></span>
  </div>

  <h3 id="promptText" style="margin:14px 0 10px;color:#fff;"></h3>

  <input type="text" id="guessInput" placeholder="Type your survey guess..." autocomplete="off" onkeydown="if(event.key==='Enter') submitGuess()">
  <button class="primary-btn" onclick="submitGuess()">Survey Says!</button>
  <div id="feedback"></div>

  <div style="border-top: 1px solid #334155; margin-top: 14px; padding-top: 10px;">
    <div style="font-size: 12px; font-weight: 800; color: #fde047; text-transform: uppercase; letter-spacing: 1px;">Live Survey Board</div>
    <div id="playerBoard" class="mini-board"></div>
    <div id="playerStrikes" class="strikes-bar"></div>
  </div>
</div>

<script>
let pin = '', playerId = '';
const avatars = ['🦊', '🐼', '🦁', '🐸', '🐯', '🐨', '🦄', '🐙', '🦖', '🐧', '🦉', '🤖'];
let selectedAvatar = avatars[0];

// Build selectable character grid
const grid = document.getElementById('avatarGrid');
avatars.forEach((av, i) => {
  const div = document.createElement('div');
  div.className = 'avatar-opt' + (i === 0 ? ' selected' : '');
  div.textContent = av;
  div.onclick = () => {
    document.querySelectorAll('.avatar-opt').forEach(el => el.classList.remove('selected'));
    div.classList.add('selected');
    selectedAvatar = av;
  };
  grid.appendChild(div);
});

async function joinRoom() {
  pin = document.getElementById('pinInput').value.trim();
  const name = document.getElementById('nameInput').value.trim();
  if (!pin || !name) return alert('Enter both PIN and Nickname');

  const fd = new FormData();
  fd.append('pin', pin);
  fd.append('name', name);
  fd.append('avatar', selectedAvatar);

  const res = await fetch('api.php?action=join', { method: 'POST', body: fd });
  const data = await res.json();
  if (data.status === 'ok') {
    playerId = data.playerId;
    document.getElementById('playerLabel').textContent = `${selectedAvatar} ${name.toUpperCase()}`;
    document.getElementById('joinCard').style.display = 'none';
    document.getElementById('playCard').style.display = 'block';
    syncPlayer();
    setInterval(syncPlayer, 1500);
  } else {
    alert('Invalid Room PIN');
  }
}

async function submitGuess() {
  const input = document.getElementById('guessInput');
  const guess = input.value.trim();
  if (!guess) return;

  const fd = new FormData();
  fd.append('pin', pin);
  fd.append('playerId', playerId);
  fd.append('guess', guess);

  input.value = '';
  const res = await fetch('api.php?action=submit', { method: 'POST', body: fd });
  const data = await res.json();

  const fb = document.getElementById('feedback');
  fb.className = '';
  void fb.offsetWidth;

  if (data.points > 0) {
    fb.className = 'fb-success';
    fb.textContent = `✅ SURVEY SAYS YES! +${data.points} PTS!`;
  } else if (data.alreadyRevealed) {
    fb.className = 'fb-taken';
    fb.textContent = `⚠️ "${guess}" is already on the board!`;
  } else {
    fb.className = 'fb-wrong';
    fb.textContent = `❌ "${guess}" is NOT on the board!`;
  }
  syncPlayer();
}

async function syncPlayer() {
  const res = await fetch(`api.php?action=state&pin=${pin}`);
  const data = await res.json();
  if (data.status !== 'ok') return;

  const room = data.room;
  const q = room.questions[room.currentQuestion];

  document.getElementById('promptText').textContent = q.question;
  if (room.players[playerId]) {
    document.getElementById('myScore').textContent = room.players[playerId].score;
  }

  document.getElementById('playerBoard').innerHTML = q.answers.map((a, i) => {
    if (a.revealed) {
      return `<div class="mini-tile"><span>#${i + 1} ${a.text.toUpperCase()}</span><span class="mini-pts">${a.points}</span></div>`;
    }
    return `<div class="mini-tile hidden"><div class="mini-num">${i + 1}</div></div>`;
  }).join('');

  document.getElementById('playerStrikes').textContent = '❌ '.repeat(room.strikes);
}

const urlParams = new URLSearchParams(window.location.search);
if (urlParams.get('pin')) {
  document.getElementById('pinInput').value = urlParams.get('pin');
}
</script>
</body>
</html>
