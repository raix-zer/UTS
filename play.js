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
    document.getElementById('playerLabel').textContent = `${selectedAvatar} ${name.toUpperCase()}`;
    document.getElementById('joinCard').style.display = 'none';
    document.getElementById('playCard').style.display = 'block';
    syncPlayer();
    setInterval(syncPlayer, 1500);
  } catch (error) {
    console.error('Room join failed:', error);
    alert('Could not contact the game server. Check the internet connection and try again.');
  }
}

async function submitGuess() {
  const input = document.getElementById('guessInput');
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
      : `❌ "${guess}" is NOT on the board. You are at the 3-strike limit.`;
  }
  syncPlayer();
}

async function syncPlayer() {
  const res = await fetch(apiUrl(`action=state&pin=${pin}`));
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

  const myStrikes = room.players[playerId]?.strikes || 0;
  document.getElementById('playerStrikes').textContent = `Your strikes: ${'❌ '.repeat(myStrikes)}${myStrikes}/3`;
}

const urlParams = new URLSearchParams(window.location.search);
if (urlParams.get('pin')) {
  document.getElementById('pinInput').value = urlParams.get('pin');
}



