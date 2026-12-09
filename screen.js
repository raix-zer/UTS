const params = new URLSearchParams(window.location.search);
const pin = params.get('pin') || prompt('Enter Room PIN:');
document.getElementById('pinDisplay').textContent = pin;
const joinBaseUrl = `${window.location.origin}${window.location.pathname.replace(/screen\.html$/, "")}play.html`;
document.getElementById('joinAddress').textContent = joinBaseUrl;
const knownPlayers = new Set();
const playerCards = new Map();
let shownQuestion = null;
let toastTimer = null;

function announceNewPlayer(p) {
  const toast = document.getElementById('joinToast');
  toast.textContent = `${p.avatar || '🦊'} ${p.name.toUpperCase()} STEPPED UP TO THE PODIUM!`;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
}

// Touch the page only when the text is actually different
function setText(el, value) {
  const text = String(value);
  if (el.textContent !== text) el.textContent = text;
}

function makeEl(className, text) {
  const el = document.createElement('div');
  el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function renderBoard(q, questionKey) {
  const grid = document.getElementById('boardGrid');

  // Build empty slots only when the question changes
  if (questionKey !== shownQuestion || grid.children.length !== q.answers.length) {
    grid.replaceChildren(...q.answers.map(() => makeEl('tile')));
    shownQuestion = questionKey;
  }

  q.answers.forEach((a, i) => {
    const tile = grid.children[i];
    const revealed = Boolean(a.revealed);
    const signature = JSON.stringify([revealed, a.text, a.points]);
    if (tile.dataset.signature === signature) return; // unchanged, leave it alone

    const justRevealed = revealed && tile.dataset.revealed === 'false';
    tile.dataset.signature = signature;
    tile.dataset.revealed = String(revealed);
    tile.className = revealed ? 'tile' : 'tile hidden';

    if (revealed) {
      const answer = document.createElement('span');
      answer.textContent = String(a.text).toUpperCase();
      const points = document.createElement('span');
      points.className = 'pts-box';
      points.textContent = a.points;
      tile.replaceChildren(answer, points);
    } else {
      tile.replaceChildren(makeEl('num-oval', i + 1));
    }

    if (justRevealed) tile.classList.add('flip');
  });
}

function createPlayerCard() {
  const card = makeEl('player-card pop');
  const info = makeEl('player-info');
  info.append(makeEl('player-name'), makeEl('player-score'));
  card.append(makeEl('player-avatar'), info);
  // Remove the class afterwards so re-sorting does not replay the bounce
  card.addEventListener('animationend', () => card.classList.remove('pop'));
  return card;
}

function renderPlayers(entries) {
  const list = document.getElementById('leaderboardList');
  setText(document.getElementById('playerCount'), entries.length);

  // Remove players who left
  const currentIds = new Set(entries.map(([id]) => id));
  playerCards.forEach((card, id) => {
    if (!currentIds.has(id)) {
      card.remove();
      playerCards.delete(id);
    }
  });

  const placeholder = list.querySelector('.empty-roster');
  if (entries.length === 0) {
    if (!placeholder) list.replaceChildren(makeEl('empty-roster', 'Waiting for contestants to step up...'));
    return;
  }
  if (placeholder) placeholder.remove();

  [...entries]
    .sort(([, a], [, b]) => b.score - a.score)
    .forEach(([id, p], position) => {
      let card = playerCards.get(id);
      if (!card) {
        card = createPlayerCard();
        playerCards.set(id, card);
      }
      setText(card.querySelector('.player-avatar'), p.avatar || '🦊');
      setText(card.querySelector('.player-name'), p.name);
      setText(card.querySelector('.player-score'), `${p.score} pts · ${p.strikes || 0}/3 strikes`);

      // Move the card only if its rank changed
      if (list.children[position] !== card) {
        list.insertBefore(card, list.children[position] || null);
      }
    });
}

function renderAnswerStatus(room) {
  const status = document.getElementById('answerStatus');
  const players = Object.entries(room.players || {});
  if (players.length === 0) {
    status.className = 'answer-status waiting';
    setText(status, 'Waiting for players to join · 0/0 answered');
    return;
  }

  const submitted = new Set((room.submissions || []).map(s => s.playerId));
  const answeredCount = players.filter(([id]) => submitted.has(id)).length;
  if (answeredCount === players.length) {
    status.className = 'answer-status complete';
    setText(status, `✅ All players answered · ${answeredCount}/${players.length}`);
  } else {
    status.className = 'answer-status waiting';
    setText(status, `⏳ Waiting for answers · ${answeredCount}/${players.length} answered`);
  }
}

function showGameComplete() {
  const overlay = document.getElementById('gameComplete');
  overlay.classList.add('show');
  const confetti = document.getElementById('confetti');
  if (confetti.childElementCount) return;
  const colors = ['#fde047', '#22c55e', '#60a5fa', '#f472b6', '#fb923c', '#c084fc'];
  for (let i = 0; i < 90; i++) {
    const piece = document.createElement('span');
    piece.className = 'confetti-piece';
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.backgroundColor = colors[i % colors.length];
    piece.style.animationDelay = `${Math.random() * 3.8}s`;
    piece.style.animationDuration = `${3 + Math.random() * 2}s`;
    piece.style.setProperty('--drift', `${Math.random() * 180 - 90}px`);
    confetti.appendChild(piece);
  }
}

async function refreshBoard() {
  const res = await fetch(apiUrl(`action=state&pin=${encodeURIComponent(pin)}`), { cache: 'no-store' });
  const data = await res.json();
  if (data.status !== 'ok') return;

  const room = data.room;
  const q = room.questions[room.currentQuestion];
  if (room.completed) showGameComplete();
  else document.getElementById('gameComplete').classList.remove('show');
  const surveyPresentation = document.getElementById('surveyPresentation');
  const reflectionPresentation = document.getElementById('reflectionPresentation');
  if (room.mode === 'reflection') {
    surveyPresentation.hidden = true;
    reflectionPresentation.hidden = false;
    setText(document.getElementById('reflectionCounter'), `Question ${room.currentQuestion + 1} of ${room.questions.length}`);
    setText(document.getElementById('reflectionQuestion'), q.question);
    setText(document.getElementById('reflectionHelper'), q.helper || 'Raise your hand and share your answer aloud.');
    return;
  }
  surveyPresentation.hidden = false;
  reflectionPresentation.hidden = true;
  setText(document.getElementById('questionText'), q.question);

  let pot = 0;
  q.answers.forEach(a => { if (a.revealed) pot += parseInt(a.points) || 0; });
  setText(document.getElementById('boardPot'), pot);

  renderBoard(q, `${room.currentQuestion}|${q.question}`);

  // Detect newly joined players and trigger pop-up banner
  const entries = Object.entries(room.players);
  entries.forEach(([id, p]) => {
    if (!knownPlayers.has(id)) {
      if (knownPlayers.size > 0 || entries.length === 1) {
        announceNewPlayer(p);
      }
      knownPlayers.add(id);
    }
  });

  renderPlayers(entries);
  renderAnswerStatus(room);
}

// Wait for each request to finish before scheduling the next one
async function pollBoard() {
  try {
    await refreshBoard();
  } catch (err) {
    console.error('Board refresh failed:', err);
  } finally {
    setTimeout(pollBoard, 1200);
  }
}

pollBoard();

const qrModal = document.getElementById('qrModal');
document.getElementById('qrOpen').addEventListener('click', () => {
  qrModal.hidden = false;
  document.getElementById('qrClose').focus();
});
document.getElementById('qrClose').addEventListener('click', () => { qrModal.hidden = true; });
qrModal.addEventListener('click', event => {
  if (event.target === qrModal) qrModal.hidden = true;
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') qrModal.hidden = true;
});



