let pin = '';

function addQuestionBlock(qText = '', answers = [['', 40], ['', 30], ['', 20], ['', 10]], focusNewBlock = false) {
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
  if (focusNewBlock) {
    div.scrollIntoView({ behavior: 'smooth', block: 'center' });
    div.querySelector('.q-text').focus({ preventScroll: true });
  }
}

addQuestionBlock('Name something students forget to bring to class', [
  ['Pen / Pencil', 40],
  ['Notebook / Paper', 25],
  ['Homework', 20],
  ['Charger / Laptop', 15]
]);

addQuestionBlock('Name something people eat during breakfast', [
  ['Eggs and Waffles', 40],
  ['Rice and Eggs, 25'],
  ['Cereal', 20],
  ['Coffee and Bread', 15]
]);

addQuestionBlock('Name something a IT students need', [
  ['Laptop / Computer', 40],
  ['1T Storage', 25],
  ['Internet Connection', 20],
  ['Siya', 15]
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

  try {
    const res = await fetch(apiUrl('action=create'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ questions })
    });
    if (!res.ok) throw new Error(`Server returned ${res.status}`);
    const data = await res.json();
    if (data.status !== 'ok') throw new Error(data.message || 'Room could not be created');

    pin = data.pin;
    document.getElementById('setup').style.display = 'none';
    document.getElementById('controls').style.display = 'block';
    document.getElementById('roomPin').textContent = pin;
    document.getElementById('screenLink').href = `screen.html?pin=${pin}`;
    pollHost();
    setInterval(pollHost, 1500);
  } catch (error) {
    console.error('Room launch failed:', error);
    alert('Could not connect to the game server. Check your internet connection and try again.');
  }
}

async function hostCmd(cmd, extra = {}) {
  const fd = new URLSearchParams();
  fd.append('pin', pin);
  fd.append('cmd', cmd);
  for (const k in extra) fd.append(k, extra[k]);
  await fetch(apiUrl('action=host_action'), { method: 'POST', body: fd });
  pollHost();
}

async function pollHost() {
  const res = await fetch(apiUrl(`action=state&pin=${pin}`));
  const data = await res.json();
  if (data.status !== 'ok') return;

  const room = data.room;
  const q = room.questions[room.currentQuestion];
  document.getElementById('activeQuestionTitle').textContent = `Q${room.currentQuestion + 1} of ${room.questions.length}: ${q.question}`;

  document.getElementById('answerToggles').innerHTML = q.answers.map((a, idx) => `
    <button type="button" class="answer-toggle-btn ${a.revealed ? 'btn-green' : 'btn-blue'}" onclick="hostCmd('reveal', {index: ${idx}})">
      <span>#${idx + 1} ${a.text.toUpperCase()}</span>
      <span>${a.revealed ? '✅ REVEALED' : '👁️ CLICK TO REVEAL'} (${a.points} PTS)</span>
    </button>
  `).join('');
    document.getElementById('submissionsList').innerHTML = room.submissions.slice().reverse().map(function(s) {
    const ptsTag = s.points > 0 ? '<span style="color:#4ade80;font-weight:800;">(+' + s.points + ' pts)</span>' : '';
    const playerStrikeCount = Number(s.strikes ?? room.players[s.playerId]?.strikes) || 0;
    const strikeTag = '<span class="submission-strikes">' + '❌'.repeat(playerStrikeCount) + ' ' + playerStrikeCount + '/3 strikes</span>';
    const reviewActions = s.points === 0
      ? '<div class="submission-actions">' +
        '<button type="button" class="btn-gold" onclick="hostCmd(\'award_manual\', {playerId:\'' + s.playerId + '\', points: 20})">Award +20</button>' +
        '</div>'
      : '';
    return '<div class="submission">' +
      '<span><strong style="color:#fde047;">' + s.name + '</strong> guessed: "' + s.guess + '" ' + ptsTag + ' ' + strikeTag + '</span>' +
      reviewActions +
    '</div>';
  }).join('') || '<div style="color:#64748b;font-size:14px;">No guesses submitted for this question yet.</div>';
}




