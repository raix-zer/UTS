<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Host - Classroom Feud Studio</title>
<style>
  * { box-sizing: border-box; }
  body {
    font-family: system-ui, sans-serif;
    background: radial-gradient(circle at top, #1e3a8a 0%, #090d16 75%, #03050a 100%);
    color: #fff;
    max-width: 920px;
    margin: 0 auto;
    padding: 20px 16px 40px;
    min-height: 100vh;
  }

  .header-wrap {
    text-align: center;
    margin-bottom: 18px;
  }
  .logo-badge {
    display: inline-block;
    background: radial-gradient(ellipse at center, #1d4ed8, #0f172a);
    border: 4px solid #fbbf24;
    border-radius: 50%;
    padding: 10px 34px;
    box-shadow: 0 0 22px rgba(251, 191, 36, 0.55), inset 0 0 12px rgba(251, 191, 36, 0.35);
    font-family: 'Arial Black', sans-serif;
    color: #fde047;
    font-size: 24px;
    letter-spacing: 1.5px;
    text-shadow: 2px 2px 0 #b45309;
  }
  .sub-badge {
    font-size: 13px;
    font-weight: 800;
    color: #93c5fd;
    text-transform: uppercase;
    letter-spacing: 2px;
    margin-top: 6px;
  }

  .card {
    background: linear-gradient(180deg, #1e293b, #0f172a);
    border: 3px solid #fbbf24;
    padding: 22px;
    border-radius: 18px;
    margin-bottom: 20px;
    box-shadow: 0 12px 30px rgba(0,0,0,0.65);
  }
  .q-block {
    background: linear-gradient(180deg, #172554, #090d16);
    border: 2px solid #60a5fa;
    padding: 16px;
    border-radius: 14px;
    margin-bottom: 16px;
  }

  h2, h3 {
    color: #fde047;
    margin-top: 0;
    letter-spacing: 0.5px;
  }

  input {
    background: #090d16;
    color: #fff;
    border: 2px solid #60a5fa;
    padding: 11px 14px;
    border-radius: 10px;
    font-size: 15px;
    font-weight: 700;
    margin: 4px 0;
  }
  input:focus {
    outline: none;
    border-color: #fde047;
    box-shadow: 0 0 10px rgba(253, 224, 71, 0.4);
  }
  input::placeholder { color: #64748b; }

  button {
    padding: 12px 18px;
    border-radius: 10px;
    border: none;
    font-size: 15px;
    font-weight: 900;
    cursor: pointer;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    margin: 4px 8px 4px 0;
    transition: transform 0.1s;
  }
  button:active { transform: translateY(2px); }

  .btn-gold {
    background: linear-gradient(180deg, #fde047, #f59e0b);
    color: #090d16;
    box-shadow: 0 4px 0 #b45309;
  }
  .btn-blue {
    background: linear-gradient(180deg, #3b82f6, #1d4ed8);
    color: #fff;
    border: 1px solid #93c5fd;
    box-shadow: 0 4px 0 #1e3a8a;
  }
  .btn-danger {
    background: linear-gradient(180deg, #ef4444, #b91c1c);
    color: #fff;
    box-shadow: 0 4px 0 #7f1d1d;
  }
  .btn-green {
    background: linear-gradient(180deg, #22c55e, #15803d);
    color: #fff;
    box-shadow: 0 4px 0 #14532d;
  }

  .row { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }

  .pin-banner {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px;
    background: #090d16;
    border: 2px solid #fbbf24;
    padding: 14px 18px;
    border-radius: 14px;
    margin-bottom: 18px;
  }
  .pin-pill {
    background: linear-gradient(180deg, #fde047, #f59e0b);
    color: #090d16;
    padding: 4px 14px;
    border-radius: 8px;
    font-size: 28px;
    font-weight: 900;
    box-shadow: 0 3px 0 #92400e;
  }
  .screen-btn {
    display: inline-block;
    background: linear-gradient(180deg, #3b82f6, #1d4ed8);
    color: #fff;
    text-decoration: none;
    padding: 10px 16px;
    border-radius: 10px;
    font-weight: 800;
    border: 2px solid #93c5fd;
  }

  .answer-toggle-btn {
    width: 100%;
    text-align: left;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 16px;
    border-radius: 10px;
    margin: 6px 0;
    font-size: 16px;
  }

  .submission {
    background: #090d16;
    border: 1px solid #334155;
    padding: 10px 14px;
    border-radius: 10px;
    margin: 8px 0;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
  }
</style>
</head>
<body>

<div class="header-wrap">
  <div class="logo-badge">CLASSROOM FEUD</div>
  <div class="sub-badge">Host Control Podium</div>
</div>

<div id="setup" class="card">
  <h2>1. Customize Survey Questions & Answers</h2>
  <div id="questionBuilder"></div>
  <div style="margin-top: 12px;">
    <button type="button" class="btn-blue" onclick="addQuestionBlock()">+ Add Another Question</button>
    <button type="button" class="btn-gold" onclick="launchGame()">Launch Live Studio Room</button>
  </div>
</div>

<div id="controls" class="card" style="display:none;">
  <div class="pin-banner">
    <div>
      <div style="font-size:12px;color:#94a3b8;font-weight:800;text-transform:uppercase;">Active Room PIN</div>
      <div class="pin-pill" id="roomPin"></div>
    </div>
    <div>
      <a id="screenLink" target="_blank" class="screen-btn">📺 Open Projector Board (screen.php)</a>
    </div>
  </div>

  <div class="row" style="margin-bottom: 18px;">
    <button type="button" class="btn-danger" onclick="hostCmd('strike')">❌ Add Strike (X)</button>
    <button type="button" class="btn-blue" onclick="hostCmd('clear_strikes')">Clear Strikes</button>
    <button type="button" class="btn-gold" onclick="hostCmd('next')">Next Question →</button>
  </div>

  <h3 id="activeQuestionTitle" style="color:#fff;background:#172554;padding:12px 16px;border-radius:10px;border:2px solid #60a5fa;"></h3>
  <div id="answerToggles" style="margin-bottom: 20px;"></div>

  <h3>Live Contestant Submissions</h3>
  <p style="font-size:13px;color:#94a3b8;margin-top:-6px;">Matching answers auto-score. Click "Award +20" for close synonyms.</p>
  <div id="submissionsList"></div>
</div>

<script>
let pin = '';

function addQuestionBlock(qText = '', answers = [['', 40], ['', 30], ['', 20], ['', 10]]) {
  const container = document.getElementById('questionBuilder');
  const qNum = container.children.length + 1;
  const div = document.createElement('div');
  div.className = 'q-block';
  let ansInputs = answers.map((a, idx) => `
    <div class="row">
      <span style="color:#fde047;font-weight:900;width:24px;">#${idx + 1}</span>
      <input type="text" class="a-text" placeholder="Answer text (use / for synonyms)" value="${a[0]}" style="flex:2;">
      <input type="number" class="a-pts" placeholder="Pts" value="${a[1]}" style="width:85px;text-align:center;">
    </div>`).join('');
  div.innerHTML = `
    <div style="font-size:12px;font-weight:800;color:#fde047;margin-bottom:4px;text-transform:uppercase;">Question ${qNum}</div>
    <input type="text" class="q-text" placeholder="Survey Question (e.g. Name something students forget to bring to class)" value="${qText}" style="width:100%;margin-bottom:8px;">
    ${ansInputs}
  `;
  container.appendChild(div);
}

addQuestionBlock('Name something students forget to bring to class', [
  ['Pen / Pencil', 40],
  ['Notebook / Paper', 25],
  ['Homework', 20],
  ['Charger / Laptop', 15]
]);

async function launchGame() {
  const blocks = document.querySelectorAll('.q-block');
  const questions = [];
  blocks.forEach(b => {
    const qText = b.querySelector('.q-text').value.trim();
    const texts = b.querySelectorAll('.a-text');
    const pts = b.querySelectorAll('.a-pts');
    const answers = [];
    texts.forEach((t, i) => {
      if (t.value.trim()) answers.push({ text: t.value.trim(), points: parseInt(pts[i].value) || 10 });
    });
    if (qText && answers.length) questions.push({ question: qText, answers });
  });

  if (!questions.length) {
    alert('Please enter at least 1 question and 1 answer.');
    return;
  }

  const res = await fetch('api.php?action=create', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ questions })
  });
  const data = await res.json();
  if (data.status === 'ok') {
    pin = data.pin;
    document.getElementById('setup').style.display = 'none';
    document.getElementById('controls').style.display = 'block';
    document.getElementById('roomPin').textContent = pin;
    document.getElementById('screenLink').href = `screen.php?pin=${pin}`;
    pollHost();
    setInterval(pollHost, 1500);
  } else {
    alert('Error creating room');
  }
}

async function hostCmd(cmd, extra = {}) {
  const fd = new FormData();
  fd.append('pin', pin);
  fd.append('cmd', cmd);
  for (const k in extra) fd.append(k, extra[k]);
  await fetch('api.php?action=host_action', { method: 'POST', body: fd });
  pollHost();
}

async function pollHost() {
  const res = await fetch(`api.php?action=state&pin=${pin}`);
  const data = await res.json();
  if (data.status !== 'ok') return;

  const room = data.room;
  const q = room.questions[room.currentQuestion];
  document.getElementById('activeQuestionTitle').textContent = `Q${room.currentQuestion + 1} of ${room.questions.length}: ${q.question}  |  Strikes: ${'❌'.repeat(room.strikes) || 'None'}`;

  document.getElementById('answerToggles').innerHTML = q.answers.map((a, idx) => `
    <button type="button" class="answer-toggle-btn ${a.revealed ? 'btn-green' : 'btn-blue'}" onclick="hostCmd('reveal', {index: ${idx}})">
      <span>#${idx + 1} ${a.text.toUpperCase()}</span>
      <span>${a.revealed ? '✅ REVEALED' : '👁️ CLICK TO REVEAL'} (${a.points} PTS)</span>
    </button>
  `).join('');
    document.getElementById('submissionsList').innerHTML = room.submissions.slice().reverse().map(function(s) {
    const ptsTag = s.points > 0 ? '<span style="color:#4ade80;font-weight:800;">(+' + s.points + ' pts)</span>' : '';
    const awardBtn = s.points === 0
      ? '<button type="button" class="btn-gold" style="padding:6px 12px;font-size:12px;margin:0;" onclick="hostCmd(\'award_manual\', {playerId:\'' + s.playerId + '\', points: 20})">Award +20</button>'
      : '';
    return '<div class="submission">' +
      '<span><strong style="color:#fde047;">' + s.name + '</strong> guessed: "' + s.guess + '" ' + ptsTag + '</span>' +
      awardBtn +
    '</div>';
  }).join('') || '<div style="color:#64748b;font-size:14px;">No guesses submitted for this question yet.</div>';
}
</script>
</body>
</html>
