let pin = '', playerId = '';
const avatars = ['🦊', '🐼', '🦁', '🐸', '🐯', '🐨', '🦄', '🐙', '🦖', '🐧', '🦉', '🤖'];
const PLAYER_SESSION_KEY = 'classroomFeudPlayerSession';
let syncTimer = null, playerName = '';
let selectedAvatar = avatars[0];

let bellAudioContext = null, activeQuestionIndex = null;
function unlockBellSound() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  if (!bellAudioContext) bellAudioContext = new AudioContextClass();
  if (bellAudioContext.state === 'suspended') bellAudioContext.resume().catch(() => {});
}

function playBellSound() {
  if (!bellAudioContext || bellAudioContext.state !== 'running') return;
  const now = bellAudioContext.currentTime;
  [880, 1320].forEach((frequency, index) => {
    const oscillator = bellAudioContext.createOscillator();
    const volume = bellAudioContext.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    volume.gain.setValueAtTime(0.16 / (index + 1), now);
    volume.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
    oscillator.connect(volume);
    volume.connect(bellAudioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + 1.1);
  });
}

document.addEventListener('pointerdown', unlockBellSound, { once: true });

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
  unlockBellSound();
  pin = document.getElementById('pinInput').value.trim();
  const name = document.getElementById('nameInput').value.trim();
  if (!pin || !name) return alert('Enter both PIN and Nickname');

  const fd = new URLSearchParams();
  fd.append('pin', pin);
  fd.append('name', name);
  fd.append('avatar', selectedAvatar);

  try {
    const res = await fetch(apiUrl('action=join'), { method: 'POST', body: fd });
    const data = await res.json();
    if (data.status !== 'ok') {
      alert(data.message === 'Room not found' ? 'Room not found. Check the PIN and make sure the host is still in the room.' : (data.message || 'Could not join the room.'));
      return;
    }
    playerId = data.playerId;
    playerName = name;
    localStorage.setItem(PLAYER_SESSION_KEY, JSON.stringify({ pin, playerId, name, avatar: selectedAvatar }));
    setPlayerUrl();
    showPlayerCard();
  } catch (error) {
    console.error('Room join failed:', error);
    alert('Could not contact the game server. Check the internet connection and try again.');
  }
}

function setPlayerUrl() {
  const currentUrl = new URL(window.location.href);
  currentUrl.searchParams.set('pin', pin);
  currentUrl.searchParams.set('playerId', playerId);
  history.replaceState(null, '', `${currentUrl.pathname}${currentUrl.search}${currentUrl.hash}`);
}

function showPlayerCard() {
  document.getElementById('playerLabel').textContent = `${selectedAvatar} ${playerName.toUpperCase()}`;
  document.getElementById('joinCard').style.display = 'none';
  document.getElementById('playCard').style.display = 'block';
  syncPlayer();
  if (syncTimer) clearInterval(syncTimer);
  syncTimer = setInterval(syncPlayer, 1500);
}

function clearPlayerSession(showSignIn = true) {
  if (syncTimer) clearInterval(syncTimer);
  syncTimer = null;
  localStorage.removeItem(PLAYER_SESSION_KEY);
  const currentUrl = new URL(window.location.href);
  currentUrl.searchParams.delete('pin');
  currentUrl.searchParams.delete('playerId');
  history.replaceState(null, '', `${currentUrl.pathname}${currentUrl.search}${currentUrl.hash}`);
  pin = '';
  playerId = '';
  if (showSignIn) {
    document.getElementById('playCard').style.display = 'none';
    document.getElementById('joinCard').style.display = 'block';
  }
}

async function leaveRoom() {
  const fd = new URLSearchParams({ pin, playerId });
  try {
    await fetch(apiUrl('action=leave'), { method: 'POST', body: fd });
  } catch (error) {
    console.error('Could not notify the server that the player left:', error);
  }
  clearPlayerSession();
  document.getElementById('feedback').textContent = '';
  document.getElementById('pinInput').value = '';
  document.getElementById('nameInput').value = '';
}

async function submitGuess() {
  const input = document.getElementById('guessInput');
  if (input.disabled) return;
  const guess = input.value.trim();
  if (!guess) return;

  const fd = new URLSearchParams();
  fd.append('pin', pin);
  fd.append('playerId', playerId);
  fd.append('guess', guess);

  input.value = '';
  const res = await fetch(apiUrl('action=submit'), { method: 'POST', body: fd });
  const data = await res.json();

  const fb = document.getElementById('feedback');
  if (data.message === 'strike_limit') {
    syncPlayer();
    return;
  }
  fb.className = '';
  void fb.offsetWidth;

  if (data.points > 0) {
    fb.className = 'fb-success';
    fb.textContent = `✅ SURVEY SAYS YES! +${data.points} PTS!`;
  } else if (data.alreadyRevealed) {
    fb.className = 'fb-taken';
    fb.textContent = data.strikeAdded
      ? `⚠️ "${guess}" is already on the board. Strike added (${data.strikes}/3).`
      : `⚠️ "${guess}" is already on the board. You are at the 3-strike limit.`;
  } else {
    fb.className = 'fb-wrong';
    fb.textContent = data.strikeAdded
      ? `❌ "${guess}" is NOT on the board. Strike added (${data.strikes}/3).`
      : `❌ "You are at the 3-strike limit.`;
  }
  syncPlayer();
}

async function syncPlayer() {
  const res = await fetch(apiUrl(`action=state&pin=${pin}`));
  const data = await res.json();
  if (data.status !== 'ok') {
    if (data.message === 'Room not found') clearPlayerSession();
    return;
  }

  const room = data.room;
  if (!room.players[playerId]) {
    clearPlayerSession();
    return;
  }
  const player = room.players[playerId];
  if (activeQuestionIndex !== null && activeQuestionIndex !== room.currentQuestion) playBellSound();
  activeQuestionIndex = room.currentQuestion;
  playerName = player.name || playerName;
  selectedAvatar = player.avatar || selectedAvatar;
  document.getElementById('playerLabel').textContent = `${selectedAvatar} ${playerName.toUpperCase()}`;
  localStorage.setItem(PLAYER_SESSION_KEY, JSON.stringify({ pin, playerId, name: playerName, avatar: selectedAvatar }));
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

  const myStrikes = room.players[playerId]?.strikes || 0;
  document.getElementById('playerStrikes').textContent = `Your strikes: ${'❌ '.repeat(myStrikes)}${myStrikes}/3`;
  const lockedOut = myStrikes >= 3;
  document.getElementById('guessInput').disabled = lockedOut;
  document.getElementById('submitGuessButton').disabled = lockedOut;
  const feedback = document.getElementById('feedback');
  if (lockedOut) {
    feedback.className = 'fb-taken';
    feedback.textContent = 'You have 3 strikes. Wait for the next question to answer again.';
    feedback.dataset.strikeLock = 'true';
  } else if (feedback.dataset.strikeLock === 'true') {
    feedback.className = '';
    feedback.textContent = '';
    delete feedback.dataset.strikeLock;
  }
}

const urlParams = new URLSearchParams(window.location.search);
const urlPin = urlParams.get('pin') || '';
const urlPlayerId = urlParams.get('playerId') || '';
let savedSession = null;
try { savedSession = JSON.parse(localStorage.getItem(PLAYER_SESSION_KEY) || 'null'); }
catch { localStorage.removeItem(PLAYER_SESSION_KEY); }

if (urlPin) document.getElementById('pinInput').value = urlPin;
if (savedSession && savedSession.pin && savedSession.playerId && (!urlPin || urlPin === savedSession.pin) && (!urlPlayerId || urlPlayerId === savedSession.playerId)) {
  pin = savedSession.pin;
  playerId = savedSession.playerId;
  playerName = savedSession.name || 'Player';
  selectedAvatar = savedSession.avatar || avatars[0];
  showPlayerCard();
} else if (urlPin && urlPlayerId) {
  pin = urlPin;
  playerId = urlPlayerId;
  playerName = 'Player';
  showPlayerCard();
}



