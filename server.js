const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = __dirname;
const roomsDir = path.join(root, 'rooms');
const port = Number(process.env.PORT) || 8000;
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png' };
fs.mkdirSync(roomsDir, { recursive: true });

function readRoom(pin) {
  if (!/^\d{6}$/.test(pin)) return null;
  try { return JSON.parse(fs.readFileSync(path.join(roomsDir, `${pin}.json`), 'utf8')); }
  catch { return null; }
}
function saveRoom(room) {
  fs.writeFileSync(path.join(roomsDir, `${room.pin}.json`), JSON.stringify(room, null, 2));
}
function json(res, value) {
  res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(value));
}
async function bodyParams(req) {
  let body = '';
  for await (const chunk of req) body += chunk;
  return new URLSearchParams(body);
}
function clean(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/[-’']/g, ' ')
    .replace(/[^a-z0-9\s]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const phraseSynonyms = [
  ['all nighter', 'all nighters', 'pull all nighters', 'pulling all nighters', 'pilling all nighters', 'pull an all nighter', 'pulling an all nighter', 'stay up late', 'staying up late', 'stayed up late', 'stay up all night', 'staying up all night', 'up all night', 'stay awake all night', 'staying awake all night', 'awake all night', 'working all night', 'work through the night', 'studying all night', 'studying through the night', 'not sleeping all night', 'no sleep all night', 'cramming major requirements', 'cramming for deadlines'],
  ['taking notes in class', 'writing notes during class', 'writing down lecture notes', 'making class notes', 'note taking during a lecture', 'recording important points from class'],
  ['joining a campus club', 'joining a student organization', 'joining a college club', 'participating in a campus organization', 'taking part in a student club', 'getting involved in campus activities'],
  ['eating lunch with blockmates', 'having lunch with classmates', 'sharing lunch with classmates', 'eating with school friends', 'having a meal with blockmates', 'sharing a meal with classmates'],
  ['integrity self discipline', 'integrity and self discipline', 'honesty and self discipline', 'personal integrity', 'being honest and disciplined', 'staying true to your values', 'doing the right thing even under pressure'],
  ['following the crowd', 'going along with the crowd', 'doing what everyone else does', 'copying what friends do', 'giving in to peer pressure', 'conforming to peer pressure'],
  ['looking cool on social media', 'trying to look cool online', 'seeking social media approval', 'seeking online validation', 'trying to impress people online', 'caring about online image'],
  ['avoiding hard subjects', 'avoiding difficult subjects', 'avoiding tough courses', 'avoiding challenging classes', 'steering clear of hard subjects', 'choosing not to take difficult courses'],
  ['asking trusted mentors teachers or friends for honest feedback', 'asking trusted people for honest feedback', 'seeking honest advice from mentors', 'getting candid feedback from teachers', 'asking friends about your strengths and weaknesses', 'consulting people you trust about your abilities', 'getting feedback about your strengths and blind spots'],
  ['just picking whatever your best friend picks', 'choosing whatever your best friend chooses', 'following your best friends choice', 'copying your friends course choice', 'picking the same course as your friend', 'letting a friend choose your course'],
  ['guessing blindly without reflecting', 'making a choice without reflection', 'choosing without thinking it through', 'making a random guess', 'picking randomly without self reflection', 'deciding without considering your strengths'],
  ['ignoring your weaknesses until graduation', 'ignoring weaknesses until graduation', 'neglecting your weaknesses', 'refusing to work on your weaknesses', 'leaving your blind spots unaddressed', 'waiting until graduation to fix weaknesses'],
  ['spending 5 minutes every night for 14 days reviewing your task and triggers', 'reviewing your tasks and triggers for 5 minutes each night', 'doing a nightly five minute review for two weeks', 'spending five minutes a night tracking tasks and triggers', 'reviewing your daily task and habit triggers for fourteen days', 'tracking your routine for five minutes every night'],
  ['saying i hope this semester goes well', 'hoping the semester goes well without a plan', 'making a vague wish instead of a goal', 'wishing for success without planning', 'setting no specific process goal'],
  ['waiting until exam week to open your notes', 'waiting until exams to study', 'procrastinating until exam week', 'cramming at the last minute', 'putting off studying until exams', 'opening your notes only right before an exam'],
  ['scrolling tiktok until 2 00 am', 'scrolling tiktok until 2 am', 'staying up late scrolling tiktok', 'watching tiktok late into the night', 'scrolling social media until 2 am', 'spending late nights watching short videos'],
  ['homework', 'schoolwork', 'school work', 'assignment', 'assignments', 'doing homework', 'completing assignments'],
  ['computer', 'computers', 'laptop', 'laptops', 'pc', 'desktop computer'],
  ['phone', 'phones', 'mobile phone', 'cell phone', 'cellphone', 'smartphone'],
  ['teacher', 'teachers', 'instructor', 'instructors'],
  ['test', 'tests', 'exam', 'exams'],
  ['car', 'cars', 'automobile', 'automobiles'],
  ['bike', 'bikes', 'bicycle', 'bicycles'],
  ['movie', 'movies', 'film', 'films'],
  ['television', 'tv'],
  ['trash', 'garbage', 'rubbish'],
  ['backpack', 'rucksack', 'school bag']
];
const phraseCanonical = new Map();
const wordCanonical = new Map();
for (const group of phraseSynonyms) {
  const canonical = group[0];
  for (const phrase of group) {
    const normalizedPhrase = clean(phrase);
    phraseCanonical.set(normalizedPhrase, canonical);
    if (!normalizedPhrase.includes(' ')) wordCanonical.set(normalizedPhrase, canonical);
  }
}

function canonicalize(value) {
  const phrase = clean(value);
  if (phraseCanonical.has(phrase)) return phraseCanonical.get(phrase);
  return phrase.split(' ').map(word => {
    let normalized = word;
    if (normalized.length > 4 && normalized.endsWith('ies')) normalized = normalized.slice(0, -3) + 'y';
    else if (normalized.length > 3 && normalized.endsWith('s') && !normalized.endsWith('ss')) normalized = normalized.slice(0, -1);
    return wordCanonical.get(normalized) || normalized;
  }).join(' ');
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (url.pathname === '/api') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
    const action = url.searchParams.get('action') || '';
    if (action === 'create') {
      let raw = '';
      for await (const chunk of req) raw += chunk;
      let input;
      try { input = JSON.parse(raw); } catch { return json(res, { status: 'error' }); }
      const pin = String(Math.floor(100000 + Math.random() * 900000));
      const questions = (input.questions || []).map(q => ({ question: String(q.question || ''), helper: String(q.helper || ''), answers: (q.answers || []).map(a => ({ text: String(a.text || ''), points: Number(a.points) || 10, revealed: false })) }));
      const mode = input.mode === 'reflection' ? 'reflection' : 'survey';
      const room = { pin, mode, currentQuestion: 0, completed: false, strikes: 0, questions, players: {}, submissions: [] };
      saveRoom(room);
      return json(res, { status: 'ok', pin });
    }

    const params = req.method === 'GET' ? url.searchParams : await bodyParams(req);
    let pin = (params.get('pin') || url.searchParams.get('pin') || '').replace(/\D/g, '');

    const room = readRoom(pin);
    if (!room) return json(res, { status: 'error', message: 'Room not found' });
    if (action === 'state') return json(res, { status: 'ok', room });
    if (action === 'join') {
      const name = (params.get('name') || 'Student').trim().slice(0, 80);
      const avatar = (params.get('avatar') || '🦊').trim().slice(0, 16);
      const playerId = `p_${Date.now().toString(16)}${Math.random().toString(16).slice(2, 9)}`;
      room.players[playerId] = { name, avatar, score: 0, strikes: 0 };
      saveRoom(room);
      return json(res, { status: 'ok', playerId });
    }
    if (action === 'leave') {
      const playerId = params.get('playerId') || '';
      if (!room.players[playerId]) return json(res, { status: 'error', message: 'Player not found' });
      delete room.players[playerId];
      saveRoom(room);
      return json(res, { status: 'ok' });
    }
    if (action === 'submit') {
      const playerId = params.get('playerId') || '';
      const guess = (params.get('guess') || '').trim();
      if (!room.players[playerId] || !guess) return json(res, { status: 'error' });
      if ((Number(room.players[playerId].strikes) || 0) >= 3) {
        return json(res, { status: 'error', message: 'strike_limit' });
      }
      const q = room.questions[room.currentQuestion];
      let points = 0, alreadyRevealed = false;
      let matchedAnswer = false;
      for (const answer of q.answers) {
        const options = answer.text.split(/\s*[\/,]\s*|\s+or\s+/i);
        const matches = options.some(option => {
          const target = canonicalize(option), candidate = canonicalize(guess);
          return target && (candidate === target || (candidate.length >= 4 && levenshtein(candidate, target) <= 1));
        }) || canonicalize(guess) === canonicalize(answer.text);
        if (!matches) continue;
        matchedAnswer = true;
        if (answer.revealed) alreadyRevealed = true;
        else { answer.revealed = true; points = Number(answer.points) || 0; room.players[playerId].score += points; }
        break;
      }
      const strikeRequested = !matchedAnswer || alreadyRevealed;
      const player = room.players[playerId];
      player.strikes = Number(player.strikes) || 0;
      const strikeAdded = strikeRequested && player.strikes < 3;
      if (strikeAdded) player.strikes++;
      room.submissions.push({ playerId, name: room.players[playerId].name, guess, points, strikes: player.strikes, time: new Date().toLocaleTimeString('en-GB', { hour12: false }) });
      saveRoom(room);
      return json(res, { status: 'ok', points, alreadyRevealed, strikeAdded, strikes: player.strikes });
    }
    if (action === 'host_action') {
      const cmd = params.get('cmd') || '', qIdx = room.currentQuestion;
      if (cmd === 'reveal') {
        const answer = room.questions[qIdx]?.answers[Number(params.get('index'))];
        if (answer) answer.revealed = !answer.revealed;
      } else if (cmd === 'reveal_all') {
        room.questions[qIdx]?.answers.forEach(answer => { answer.revealed = true; });
      } else if (cmd === 'strike') {
        const player = room.players[params.get('playerId')];
        if (player) player.strikes = Math.min(3, (Number(player.strikes) || 0) + 1);
      } else if (cmd === 'clear_strikes') {
        room.strikes = 0;
        Object.values(room.players).forEach(player => { player.strikes = 0; });
      }
      else if (cmd === 'start_reflection' && room.mode !== 'reflection' && room.completed) {
        let questions = [];
        try { questions = JSON.parse(params.get('questions') || '[]'); } catch { questions = []; }
        if (Array.isArray(questions) && questions.length) {
          room.mode = 'reflection';
          room.questions = questions.map(q => ({ question: String(q.question || ''), helper: String(q.helper || ''), answers: [] }));
          room.currentQuestion = 0;
          room.completed = false;
          room.strikes = 0;
          room.submissions = [];
          Object.values(room.players).forEach(player => { player.strikes = 0; });
        }
      }
      else if (cmd === 'next') {
        if (qIdx + 1 < room.questions.length) {
          room.currentQuestion++;
          room.strikes = 0;
          room.submissions = [];
          Object.values(room.players).forEach(player => { player.strikes = 0; });
        } else {
          room.completed = true;
        }
      }
      else if (cmd === 'award_manual') {
        const player = room.players[params.get('playerId')];
        if (player) player.score += Number.parseInt(params.get('points'), 10) || 0;
      }
      saveRoom(room);
      return json(res, { status: 'ok', room });
    }
    return json(res, { status: 'error', message: 'Unknown action' });
  }

  const requested = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
  const file = path.resolve(root, `.${requested}`);
  if (!file.startsWith(root + path.sep) && file !== path.join(root, 'index.html')) { res.writeHead(403); return res.end('Forbidden'); }
  fs.readFile(file, (error, data) => {
    if (error) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
});

function levenshtein(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diagonal = row[0]; row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const above = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1));
      diagonal = above;
    }
  }
  return row[b.length];
}

server.listen(port, '0.0.0.0', () => console.log(`Classroom Feud running at http://localhost:${port}`));
