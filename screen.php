<?php
// If phones still pick up the wrong address, type your computer's Wi-Fi IPv4 here, e.g. '192.168.1.5'
$manualIp = '192.168.1.108';

// True only for addresses on a home, school or hotspot network
function isLanIp($ip) {
    return preg_match('/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/', (string)$ip) === 1;
}

function detectLanIp() {
    // Ask the system which network card it uses to reach the outside (no data is sent)
    $socket = @stream_socket_client('udp://8.8.8.8:53', $errno, $errstr, 1);
    if ($socket) {
        $ip = explode(':', (string)stream_socket_get_name($socket, false))[0];
        fclose($socket);
        if (isLanIp($ip)) return $ip;
    }
    // Offline fallback: check this computer's addresses
    $ips = gethostbynamel(gethostname()) ?: [];
    $ips[] = $_SERVER['SERVER_ADDR'] ?? '';
    $ips = array_values(array_filter($ips, 'isLanIp'));
    // 192.168.56.x is usually a VirtualBox adapter, so try it last
    usort($ips, function ($a, $b) {
        return (strpos($a, '192.168.56.') === 0) <=> (strpos($b, '192.168.56.') === 0);
    });
    return $ips[0] ?? null;
}

$scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
$port = (int)($_SERVER['SERVER_PORT'] ?? 8000);
$portPart = in_array($port, [80, 443], true) ? '' : ":{$port}";

// The address typed in the browser to open this board, without the port
$visited = preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'] ?? '');
$validHost = preg_match('/^[A-Za-z0-9.-]+$/', $visited) === 1;
// These names only work on this computer, so phones cannot use them
$localOnly = !$validHost || strpos($visited, '.') === false || strpos($visited, '127.') === 0
    || $visited === '0.0.0.0' || preg_match('/\.(local|localhost|test)$/i', $visited) === 1;

$host = $manualIp ?: ($localOnly ? detectLanIp() : $visited);

// Keep the folder name, e.g. /classroomfeud/play.php
$folder = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/')), '/');
$folder = implode('/', array_map('rawurlencode', explode('/', $folder)));
$baseUrl = $host
    ? "{$scheme}://{$host}{$portPart}{$folder}/play.php"
    : 'No network address found. Connect to Wi-Fi and refresh.';
?>
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>Classroom Feud - Studio Board</title>
<style>
  * { box-sizing: border-box; }
  body {
    font-family: 'Arial Black', 'Impact', system-ui, sans-serif;
    background: radial-gradient(circle at top, #1e3a8a 0%, #090d16 65%, #03050a 100%);
    color: #fff;
    margin: 0;
    padding: 18px;
    min-height: 100vh;
    overflow-x: hidden;
  }

  /* Kahoot-style Center Pop-Up Spotlight when a player joins */
  #joinToast {
    position: fixed;
    top: 24px;
    left: 50%;
    transform: translateX(-50%) scale(0.5);
    background: linear-gradient(180deg, #fde047, #f59e0b);
    color: #090d16;
    border: 4px solid #fff;
    border-radius: 20px;
    padding: 14px 32px;
    font-size: 26px;
    box-shadow: 0 15px 40px rgba(0,0,0,0.85), 0 0 30px rgba(253, 224, 71, 0.8);
    z-index: 999;
    opacity: 0;
    pointer-events: none;
    transition: all 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
  }
  #joinToast.show {
    opacity: 1;
    transform: translateX(-50%) scale(1);
  }

  .studio-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    max-width: 1150px;
    margin: 0 auto 18px;
    gap: 20px;
  }
  .show-logo {
    background: radial-gradient(ellipse at center, #1d4ed8 0%, #0f172a 100%);
    border: 5px solid #fbbf24;
    box-shadow: 0 0 25px rgba(251, 191, 36, 0.6), inset 0 0 15px rgba(251, 191, 36, 0.4);
    border-radius: 50%;
    padding: 14px 36px;
    text-align: center;
    transform: rotate(-2deg);
  }
  .show-logo span {
    display: block;
    font-size: 32px;
    letter-spacing: 2px;
    color: #fde047;
    text-shadow: 3px 3px 0 #b45309, 0 0 12px rgba(253, 224, 71, 0.8);
    line-height: 1.05;
  }

  .join-box {
    display: flex;
    align-items: center;
    gap: 14px;
    background: linear-gradient(180deg, #1e293b, #0f172a);
    border: 3px solid #fbbf24;
    box-shadow: 0 0 18px rgba(251, 191, 36, 0.35);
    padding: 10px 18px;
    border-radius: 16px;
    font-family: system-ui, sans-serif;
  }
  .qr-img { background: #fff; padding: 6px; border-radius: 8px; width: 100px; height: 100px; }
  .pin-number {
    background: linear-gradient(180deg, #fde047, #f59e0b);
    color: #000;
    padding: 4px 14px;
    border-radius: 8px;
    font-weight: 900;
    font-size: 28px;
    display: inline-block;
    margin-top: 4px;
    box-shadow: 0 3px 0 #92400e;
  }

  .pot-bar {
    background: linear-gradient(180deg, #0f172a, #1e293b);
    border: 4px solid #fbbf24;
    border-radius: 16px;
    width: 150px;
    margin: 0 auto 14px;
    padding: 6px 0;
    font-size: 38px;
    color: #fde047;
    text-shadow: 0 0 12px rgba(253, 224, 71, 0.7);
    box-shadow: 0 0 20px rgba(251, 191, 36, 0.4);
  }
  .question-box {
    background: linear-gradient(180deg, #172554, #0f172a);
    border: 3px solid #60a5fa;
    border-radius: 14px;
    padding: 16px 24px;
    max-width: 1050px;
    margin: 0 auto 22px;
    font-family: system-ui, sans-serif;
    font-size: 26px;
    font-weight: 800;
    box-shadow: 0 8px 25px rgba(0,0,0,0.6);
  }

  .board-frame {
    background: linear-gradient(180deg, #f59e0b, #b45309);
    padding: 12px;
    border-radius: 22px;
    max-width: 1050px;
    margin: 0 auto;
    box-shadow: 0 0 40px rgba(245, 158, 11, 0.35), 0 15px 35px rgba(0,0,0,0.8);
  }
  .board {
    background: #050811;
    border-radius: 14px;
    padding: 16px;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px;
  }
  .tile {
    background: linear-gradient(180deg, #3b82f6 0%, #1d4ed8 50%, #1e3a8a 100%);
    border: 3px solid #93c5fd;
    border-radius: 10px;
    height: 76px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0 20px;
    font-size: 23px;
    letter-spacing: 0.5px;
    box-shadow: inset 0 2px 6px rgba(255,255,255,0.4), 0 4px 10px rgba(0,0,0,0.6);
  }
  /* Plays only at the moment an answer is revealed */
  .tile.flip { animation: flipIn 0.4s ease; }
  .tile.hidden {
    justify-content: center;
    background: linear-gradient(180deg, #1e40af 0%, #172554 100%);
    border-color: #3b82f6;
  }
  .num-oval {
    background: radial-gradient(circle, #fde047, #eab308);
    color: #090d16;
    width: 58px;
    height: 44px;
    border-radius: 50%;
    border: 3px solid #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 26px;
    box-shadow: 0 3px 6px rgba(0,0,0,0.5);
  }
  .pts-box {
    background: linear-gradient(180deg, #1e3a8a, #0f172a);
    border: 2px solid #fde047;
    color: #fde047;
    padding: 6px 14px;
    border-radius: 8px;
    font-size: 26px;
    min-width: 64px;
    text-align: center;
  }
  @keyframes flipIn {
    0% { transform: rotateX(90deg); opacity: 0.4; }
    100% { transform: rotateX(0deg); opacity: 1; }
  }

  .strikes {
    font-size: 54px;
    color: #ef4444;
    letter-spacing: 14px;
    margin: 14px 0 6px;
    min-height: 60px;
    text-shadow: 0 0 20px rgba(239, 68, 68, 0.8);
  }

  /* Kahoot-style Contestant Stage Roster */
  .leaderboard {
    max-width: 1050px;
    margin: 10px auto;
    background: linear-gradient(180deg, rgba(30, 41, 59, 0.9), rgba(15, 23, 42, 0.95));
    border: 2px solid #fbbf24;
    padding: 14px 20px;
    border-radius: 16px;
    font-family: system-ui, sans-serif;
  }
  .leaderboard h3 { margin: 0 0 12px; color: #fde047; text-transform: uppercase; letter-spacing: 1px; }
  .contestant-grid {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 12px;
  }
  .player-card {
    background: linear-gradient(180deg, #1d4ed8, #1e3a8a);
    border: 2px solid #fbbf24;
    padding: 8px 16px;
    border-radius: 14px;
    display: flex;
    align-items: center;
    gap: 10px;
    font-weight: 800;
    font-size: 16px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.4);
  }
  /* Plays only once, when a player first appears */
  .player-card.pop { animation: popBounce 0.45s cubic-bezier(0.34, 1.56, 0.64, 1); }
  .player-info { text-align: left; }
  .player-score { color: #fde047; font-size: 14px; }
  .empty-roster { color: #94a3b8; }
  .player-avatar {
    font-size: 30px;
    background: #0f172a;
    border: 2px solid #fde047;
    border-radius: 50%;
    width: 44px;
    height: 44px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  @keyframes popBounce {
    0% { transform: scale(0.2); opacity: 0; }
    100% { transform: scale(1); opacity: 1; }
  }
</style>
</head>
<body>

<div id="joinToast"></div>

<div class="studio-top">
  <div class="show-logo">
    <span>CLASSROOM</span>
    <span style="font-size:38px;color:#fff;">FEUD</span>
  </div>

  <div class="pot-bar" id="boardPot">0</div>

  <div class="join-box">
    <img id="qrCode" class="qr-img" alt="Scan to Join">
    <div>
      <div style="font-size:13px; color:#cbd5e1;">Scan QR or visit:<br><strong style="color:#fff;"><?= htmlspecialchars($baseUrl) ?></strong></div>
      <div class="pin-number">PIN: <span id="pinDisplay"></span></div>
    </div>
  </div>
</div>

<div class="question-box" id="questionText">Waiting for host to start...</div>

<div class="board-frame">
  <div class="board" id="boardGrid"></div>
</div>

<div class="strikes" id="strikesBox"></div>

<div class="leaderboard">
  <h3>Contestants at the Podium (<span id="playerCount">0</span>)</h3>
  <div id="leaderboardList" class="contestant-grid"></div>
</div>

<script>
const params = new URLSearchParams(window.location.search);
const pin = params.get('pin') || prompt('Enter Room PIN:');
document.getElementById('pinDisplay').textContent = pin;

const joinUrl = `<?= $baseUrl ?>?pin=${encodeURIComponent(pin)}`;
document.getElementById('qrCode').src =
  `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(joinUrl)}`;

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
      setText(card.querySelector('.player-score'), `${p.score} pts`);

      // Move the card only if its rank changed
      if (list.children[position] !== card) {
        list.insertBefore(card, list.children[position] || null);
      }
    });
}

async function refreshBoard() {
  const res = await fetch(`api.php?action=state&pin=${encodeURIComponent(pin)}`, { cache: 'no-store' });
  const data = await res.json();
  if (data.status !== 'ok') return;

  const room = data.room;
  const q = room.questions[room.currentQuestion];
  setText(document.getElementById('questionText'), q.question);

  let pot = 0;
  q.answers.forEach(a => { if (a.revealed) pot += parseInt(a.points) || 0; });
  setText(document.getElementById('boardPot'), pot);

  renderBoard(q, `${room.currentQuestion}|${q.question}`);

  setText(document.getElementById('strikesBox'), '❌ '.repeat(room.strikes));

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
</script>
</body>
</html>