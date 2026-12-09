let pin = '';

const reflectionQuestions = [
  { question: 'What is one blind spot or habit you have right now in Grade 11/12 that you know you need to fix before entering college?' },
  { question: 'Name one major Energy Drainer you expect to face in college (like commuting, thesis, or budgeting), and one Energy Giver you will use to recharge.' },
  { question: 'Give one Core Value you refuse to compromise when you enter a new college barkada or campus organization.' },
  {
    question: 'Turn this vague college wish into a 14-Day SMART Process Goal: “I want to stop cramming my schoolwork.”',
    helper: 'Sample winning answer: “For the next 14 days, I will spend 5 minutes every night at 8:00 PM listing tomorrow’s top priority task and putting my phone away.”'
  },
  { question: 'What exact 5-minute daily habit are you starting tonight for the next 14 days to prepare yourself for college?' }
];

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

addQuestionBlock('Name the #1 everyday habit in college that completely drains a student\'s energy and triggers academic burnout.', [
  ['Pulling all-nighters / Cramming major requirements', 40],
  ['Taking notes in class', 25],
  ['Joining a campus club', 20],
  ['Eating lunch with blockmates', 15]
]);

addQuestionBlock('When blockmates invite you to skip class or copy an assignment, what is the #1 Core Value that keeps you on track toward graduation?', [
  ['Integrity $ Self-Discipline', 40],
  ['Following the crowd', 25],
  ['Looking cool on social media', 20],
  ['Avoiding hard subjects', 15]
]);

addQuestionBlock('When choosing a college course, thesis role, or student org, what is the #1 way to uncover your true strengths and blind spots?', [
  ['Asking trusted mentors, teachers, or friends for honest feedback', 40],
  ['Just picking whatever your best friend picks', 25],
  ['Guessing blindly without reflecting', 20],
  ['Ignoring your weaknesses until graduation', 15]
]);

addQuestionBlock('What is the #1 5-minute daily habit that turns a vague wish into a SMART Process Goal?', [
  ['Spending 5 minutes every night for 14 days reviewing your task and triggers', 40],
  ['Saying I hope this semester goes well', 25],
  ['Waiting until exam week to open your notes', 20],
  ['Scrolling Tiktok until 2:00 AM', 15]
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
      body: JSON.stringify({ questions, mode: 'survey' })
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

function startReflectionRound() {
  const questions = JSON.stringify(reflectionQuestions.map(item => ({ ...item, answers: [] })));
  hostCmd('start_reflection', { questions });
}

async function pollHost() {
  const res = await fetch(apiUrl(`action=state&pin=${pin}`));
  const data = await res.json();
  if (data.status !== 'ok') return;

  const room = data.room;
  const q = room.questions[room.currentQuestion];
  const isReflection = room.mode === 'reflection';
  document.getElementById('surveyHostControls').style.display = isReflection ? 'none' : 'block';
  document.getElementById('reflectionHostControls').style.display = isReflection ? 'block' : 'none';
  document.getElementById('startReflectionButton').disabled = isReflection || !room.completed;
  if (isReflection) {
    document.getElementById('reflectionHostCounter').textContent = room.completed
      ? 'Reflection Round Complete'
      : `Reflection Question ${room.currentQuestion + 1} of ${room.questions.length}`;
    document.getElementById('reflectionHostQuestion').textContent = q.question;
    document.getElementById('reflectionHostHelper').textContent = q.helper || 'Players answer aloud. Press next when the discussion is complete.';
    const nextButton = document.getElementById('nextReflectionButton');
    nextButton.disabled = room.completed;
    nextButton.textContent = room.completed ? 'Reflection Round Complete' : 'Next Reflection Question →';
  }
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




