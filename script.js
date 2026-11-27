// =========================================================
// ESPECIFICAÇÕES DAS PORTAS LÓGICAS
// =========================================================
const GATE_SPECS = {
  AND: {
    inputs: 2,
    color: '#38bdf8',
    rule: 'AND (A·B) só envia sinal 1 se AS DUAS entradas forem 1.'
  },
  OR: {
    inputs: 2,
    color: '#a855f7',
    rule: 'OR (A+B) envia sinal 1 se PELO MENOS UMA entrada for 1.'
  },
  NOT: {
    inputs: 1,
    color: '#f97316',
    rule: 'NOT (¬A) inverte o sinal: 0 vira 1, e 1 vira 0.'
  },
  XOR: {
    inputs: 2,
    color: '#eab308',
    rule: 'XOR (A⊕B) envia sinal 1 apenas quando as duas entradas são DIFERENTES.'
  }
};

// =========================================================
// ÁUDIO ARCADE SINTETIZADO (WEB AUDIO API)
// =========================================================
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
let soundEnabled = true;
let wakaToggle = false;

function playTone(freq, type = 'sine', duration = 0.1, delay = 0, gainVal = 0.09) {
  if (!soundEnabled) return;
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, audioCtx.currentTime + delay);
  gain.gain.setValueAtTime(gainVal, audioCtx.currentTime + delay);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + delay + duration);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(audioCtx.currentTime + delay);
  osc.stop(audioCtx.currentTime + delay + duration);
}

const sfx = {
  waka: () => {
    wakaToggle = !wakaToggle;
    playTone(wakaToggle ? 290 : 390, 'triangle', 0.055, 0, 0.06);
  },
  powerPellet: () => {
    playTone(520, 'square', 0.08, 0, 0.07);
    playTone(780, 'square', 0.12, 0.07, 0.07);
  },
  eatGhost: () => {
    playTone(300, 'sawtooth', 0.08, 0, 0.09);
    playTone(620, 'triangle', 0.14, 0.07, 0.09);
  },
  toggle: () => playTone(480, 'sine', 0.07, 0, 0.09),
  pickup: () => {
    playTone(440, 'triangle', 0.07, 0, 0.08);
    playTone(660, 'triangle', 0.09, 0.06, 0.08);
  },
  drop: () => {
    playTone(540, 'triangle', 0.08, 0, 0.09);
    playTone(810, 'triangle', 0.12, 0.07, 0.09);
  },
  invalid: () => playTone(165, 'sawtooth', 0.2, 0, 0.1),
  winLevel: () => {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    notes.forEach((n, i) => playTone(n, 'square', 0.11, i * 0.09, 0.07));
  },
  loseLife: () => {
    const notes = [440, 392, 349, 293, 246, 196];
    notes.forEach((n, i) => playTone(n, 'sawtooth', 0.09, i * 0.07, 0.08));
  }
};

// =========================================================
// CONTROLES DE TEMA E ÁUDIO
// =========================================================
const themeBtn = document.getElementById('btn-theme-toggle');
const soundBtn = document.getElementById('btn-sound-toggle');
const htmlEl = document.documentElement;

function applyTheme(theme) {
  htmlEl.setAttribute('data-theme', theme);
  localStorage.setItem('pacgate-theme', theme);
  themeBtn.textContent = theme === 'dark' ? '☀️ Tema Claro' : '🌙 Tema Escuro';
}

applyTheme(localStorage.getItem('pacgate-theme') || 'dark');
themeBtn.addEventListener('click', () => {
  applyTheme(htmlEl.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
});

soundBtn.addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  soundBtn.textContent = soundEnabled ? '🔊 Som: ON' : '🔇 Som: OFF';
});

// =========================================================
// MAPA BASE DO LABIRINTO PAC-MAN (30 COLUNAS x 12 LINHAS = 960x384px)
// =========================================================
const TILE_SIZE = 32;
const COLS = 30;
const ROWS = 12;

const BASE_MAZE = [
  '##############################',
  '#o....#.......##.......#....o#',
  '#.###.#.####.####.####.#.###.#',
  '#............................#',
  '#.###.##.###..##..###.##.###.#',
  '#.....##.....####.....##.....#',
  '#.###.##.###......###.##.###.#',
  '#............................#',
  '#.###.#.####.####.####.#.###.#',
  '#o....#.......##.......#....o#',
  '#............................#',
  '##############################'
];

// =========================================================
// 4 FASES PROGRESSIVAS E CLARAS (COM FIOS E PORTAS VISÍVEIS NO MAPA)
// =========================================================
const LEVELS = [
  // FASE 1: 1 Slot Simples (Inversor NOT) - Introduz a mecânica sem sobrecarga
  {
    title: 'Fase 1: O Inversor (Porta NOT)',
    desc: 'Objetivo: A entra em S1 (1 fio) e se junta com B na porta AND fixa. Pegue a porta NOT e encaixe em S1!',
    formula: 'OUT = (¬A) · B',
    time: 60,
    pacSpawn: { col: 14, row: 7 },
    portal: { col: 27, row: 6, label: 'OUT' },
    ghosts: [
      { name: 'Blinky', color: '#ff0000', col: 13, row: 3 }
    ],
    pickups: [
      { id: 'p1', gate: 'NOT', col: 9, row: 1 },
      { id: 'p2', gate: 'AND', col: 20, row: 1 }
    ],
    inputIds: ['in1', 'in2'],
    outputIds: ['out1'],
    truthSpec: (inp) => ({
      out1: (!inp.in1 && inp.in2) ? 1 : 0
    }),
    verificationQuestion: {
      prompt: 'Como A=0 e B=1 na bancada, por que OUT ficou igual a 1?',
      options: [
        { text: 'Porque a porta NOT inverteu A=0 para 1, permitindo que a AND recebesse (1 e 1).', correct: true },
        { text: 'Porque a porta AND sempre ignora a entrada A.', correct: false }
      ]
    },
    nodes: [
      { id: 'in1', type: 'input', label: 'A', defaultVal: 0, col: 3, row: 3 },
      { id: 'in2', type: 'input', label: 'B', defaultVal: 1, col: 3, row: 8 },

      { id: 's1', type: 'slot', inputs: ['in1'], label: 'S1', expectedGate: 'NOT', col: 12, row: 6 },
      { id: 'g1', type: 'fixed', gate: 'AND', inputs: ['s1', 'in2'], col: 19, row: 6 },

      { id: 'out1', type: 'output', label: 'OUT', inputs: ['g1'], col: 27, row: 6 }
    ]
  },

  // FASE 2: 2 Slots Sequenciais (Trava de Segurança: ¬A · B)
  {
    title: 'Fase 2: Trava de Segurança (NOT + AND)',
    desc: 'Objetivo: A saída OUT deve ligar APENAS quando A=0 (desligado) e B=1 (ligado). Preencha S1 e S2.',
    formula: 'OUT = ¬A · B',
    time: 60,
    pacSpawn: { col: 14, row: 7 },
    portal: { col: 27, row: 6, label: 'OUT' },
    ghosts: [
      { name: 'Blinky', color: '#ff0000', col: 12, row: 3 },
      { name: 'Pinky', color: '#ffb8ff', col: 17, row: 3 }
    ],
    pickups: [
      { id: 'p1', gate: 'NOT', col: 8, row: 1 },
      { id: 'p2', gate: 'AND', col: 21, row: 1 },
      { id: 'p3', gate: 'OR', col: 8, row: 9 }
    ],
    inputIds: ['in1', 'in2'],
    outputIds: ['out1'],
    truthSpec: (inp) => ({
      out1: (!inp.in1 && inp.in2) ? 1 : 0
    }),
    verificationQuestion: {
      prompt: 'Se alguém ativar o alarme A=1 enquanto B=1, o que acontece com OUT?',
      options: [
        { text: 'OUT vai para 0, pois ¬A vira 0 e bloqueia a porta AND em S2.', correct: true },
        { text: 'OUT continua 1 porque B ainda está ligado.', correct: false }
      ]
    },
    nodes: [
      { id: 'in1', type: 'input', label: 'A', defaultVal: 0, col: 3, row: 3 },
      { id: 'in2', type: 'input', label: 'B', defaultVal: 1, col: 3, row: 8 },

      { id: 's1', type: 'slot', inputs: ['in1'], label: 'S1', expectedGate: 'NOT', col: 12, row: 6 },
      { id: 's2', type: 'slot', inputs: ['s1', 'in2'], label: 'S2', expectedGate: 'AND', col: 17, row: 6 },

      { id: 'out1', type: 'output', label: 'OUT', inputs: ['s2'], col: 27, row: 6 }
    ]
  },

  // FASE 3: OR vs XOR (Detector de Sinais Diferentes)
  {
    title: 'Fase 3: Detector de Diferença (XOR + NOT)',
    desc: 'Objetivo: OUT acende apenas quando A e B forem DIFERENTES (A⊕B) e a trava C estiver desligada (¬C).',
    formula: 'OUT = (A ⊕ B) · ¬C',
    time: 75,
    pacSpawn: { col: 14, row: 7 },
    portal: { col: 27, row: 6, label: 'OUT' },
    ghosts: [
      { name: 'Blinky', color: '#ff0000', col: 11, row: 3 },
      { name: 'Pinky', color: '#ffb8ff', col: 18, row: 3 },
      { name: 'Inky', color: '#00ffff', col: 14, row: 10 }
    ],
    pickups: [
      { id: 'p1', gate: 'XOR', col: 8, row: 1 },
      { id: 'p2', gate: 'OR', col: 21, row: 1 },
      { id: 'p3', gate: 'NOT', col: 8, row: 9 },
      { id: 'p4', gate: 'AND', col: 21, row: 9 }
    ],
    inputIds: ['in1', 'in2', 'in3'],
    outputIds: ['out1'],
    truthSpec: (inp) => ({
      out1: ((inp.in1 ^ inp.in2) && !inp.in3) ? 1 : 0
    }),
    verificationQuestion: {
      prompt: 'Por que a porta OR não serve no slot S1 quando A=1, B=1 e C=0?',
      options: [
        { text: 'Porque OR retorna 1 para entradas iguais (1 e 1), mas XOR (A⊕B) exige 0.', correct: true },
        { text: 'Porque a porta OR possui apenas 1 entrada.', correct: false }
      ]
    },
    nodes: [
      { id: 'in1', type: 'input', label: 'A', defaultVal: 1, col: 3, row: 2 },
      { id: 'in2', type: 'input', label: 'B', defaultVal: 1, col: 3, row: 6 },
      { id: 'in3', type: 'input', label: 'C', defaultVal: 0, col: 3, row: 10 },

      { id: 's1', type: 'slot', inputs: ['in1', 'in2'], label: 'S1', expectedGate: 'XOR', col: 12, row: 6 },
      { id: 's2', type: 'slot', inputs: ['in3'], label: 'S2', expectedGate: 'NOT', col: 17, row: 6 },
      { id: 'g1', type: 'fixed', gate: 'AND', inputs: ['s1', 's2'], col: 22, row: 6 },

      { id: 'out1', type: 'output', label: 'OUT', inputs: ['g1'], col: 27, row: 6 }
    ]
  },

  // FASE 4: Meio-Somador Binário (Half-Adder)
  {
    title: 'Fase 4: Meio-Somador Binário (Half-Adder)',
    desc: 'Objetivo: Construa um somador de 1 bit! S1 calcula a SOMA (A⊕B) e S2 calcula o VAI-UM / CARRY (A·B).',
    formula: 'SOMA = A ⊕ B  |  CARRY = A · B',
    time: 90,
    pacSpawn: { col: 14, row: 7 },
    portal: { col: 27, row: 6, label: 'OUT' },
    ghosts: [
      { name: 'Blinky', color: '#ff0000', col: 10, row: 3 },
      { name: 'Pinky', color: '#ffb8ff', col: 19, row: 3 },
      { name: 'Inky', color: '#00ffff', col: 10, row: 10 },
      { name: 'Clyde', color: '#ffb852', col: 19, row: 10 }
    ],
    pickups: [
      { id: 'p1', gate: 'XOR', col: 8, row: 1 },
      { id: 'p2', gate: 'AND', col: 21, row: 1 },
      { id: 'p3', gate: 'OR', col: 8, row: 9 },
      { id: 'p4', gate: 'NOT', col: 21, row: 9 }
    ],
    inputIds: ['in1', 'in2'],
    outputIds: ['out1', 'out2'],
    truthSpec: (inp) => ({
      out1: inp.in1 ^ inp.in2,
      out2: (inp.in1 && inp.in2) ? 1 : 0
    }),
    verificationQuestion: {
      prompt: 'Na soma binária 1 + 1 (A=1, B=1), quais valores o Meio-Somador produz?',
      options: [
        { text: 'SOMA = 0 e CARRY = 1 (representando 10 em binário).', correct: true },
        { text: 'SOMA = 1 e CARRY = 1.', correct: false }
      ]
    },
    nodes: [
      { id: 'in1', type: 'input', label: 'A', defaultVal: 1, col: 3, row: 3 },
      { id: 'in2', type: 'input', label: 'B', defaultVal: 1, col: 3, row: 8 },

      { id: 's1', type: 'slot', inputs: ['in1', 'in2'], label: 'S1 (SOMA)', expectedGate: 'XOR', col: 13, row: 6 },
      { id: 's2', type: 'slot', inputs: ['in1', 'in2'], label: 'S2 (CARRY)', expectedGate: 'AND', col: 17, row: 6 },

      { id: 'out1', type: 'output', label: 'SOMA', inputs: ['s1'], col: 24, row: 3 },
      { id: 'out2', type: 'output', label: 'CARRY', inputs: ['s2'], col: 24, row: 8 }
    ]
  }
];

// =========================================================
// ESTADO GLOBAL DO ARCADE
// =========================================================
const canvas = document.getElementById('pacman-canvas');
const ctx = canvas.getContext('2d');

let state = {
  mode: 'learning',
  levelIdx: 0,
  lives: 3,
  score: 0,
  timeLeft: 60,
  timerInterval: null,
  animFrameId: null,
  lastTimestamp: 0,
  levelLocked: false,
  frightenedTimer: 0,
  liveInputs: {},
  slotAssignments: {},
  carryingGate: null,
  pickups: [],
  dots: [],
  pac: {
    x: 0,
    y: 0,
    dir: 'NONE',
    nextDir: 'NONE',
    lastTileKey: '',
    mouthPhase: 0
  },
  ghosts: []
};

const DIR_VECTORS = {
  NONE:  { dx: 0, dy: 0 },
  LEFT:  { dx: -1, dy: 0 },
  RIGHT: { dx: 1, dy: 0 },
  UP:    { dx: 0, dy: -1 },
  DOWN:  { dx: 0, dy: 1 }
};

// =========================================================
// NAVEGAÇÃO E MODAIS
// =========================================================
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

document.getElementById('btn-start').addEventListener('click', startNewGame);
document.getElementById('btn-instructions').addEventListener('click', () => showScreen('screen-instructions'));
document.getElementById('btn-back-start').addEventListener('click', () => showScreen('screen-start'));
document.getElementById('btn-restart').addEventListener('click', startNewGame);
document.getElementById('btn-quit-menu').addEventListener('click', () => {
  stopLoops();
  showScreen('screen-start');
});

document.getElementById('btn-quick-ref').addEventListener('click', () => {
  document.getElementById('quick-ref-modal').classList.add('active');
});
document.getElementById('btn-close-ref').addEventListener('click', () => {
  document.getElementById('quick-ref-modal').classList.remove('active');
});

document.getElementById('btn-clear-slots').addEventListener('click', () => {
  if (state.levelLocked) return;
  const lvl = LEVELS[state.levelIdx];
  state.slotAssignments = {};
  state.carryingGate = null;
  state.pickups = lvl.pickups.map(p => ({ ...p, collected: false }));
  sfx.toggle();
  setFeedback('Portas devolvidas aos corredores do labirinto.', '');
  updateHUD();
  renderSchematicStrip();
});

document.getElementById('btn-verify-circuit').addEventListener('click', () => {
  if (!state.levelLocked) runTruthTableVerification(true);
});

window.addEventListener('keydown', e => {
  if (!document.getElementById('screen-game').classList.contains('active')) return;
  const keyMap = {
    ArrowLeft: 'LEFT', a: 'LEFT', A: 'LEFT',
    ArrowRight: 'RIGHT', d: 'RIGHT', D: 'RIGHT',
    ArrowUp: 'UP', w: 'UP', W: 'UP',
    ArrowDown: 'DOWN', s: 'DOWN', S: 'DOWN'
  };
  if (keyMap[e.key]) {
    e.preventDefault();
    state.pac.nextDir = keyMap[e.key];
  }
});

document.querySelectorAll('.dpad-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    state.pac.nextDir = btn.getAttribute('data-dir');
  });
});

function stopLoops() {
  clearInterval(state.timerInterval);
  if (state.animFrameId) cancelAnimationFrame(state.animFrameId);
}

function startNewGame() {
  state.mode = document.querySelector('input[name="game-mode"]:checked').value;
  state.levelIdx = 0;
  state.lives = 3;
  state.score = 0;
  showScreen('screen-game');
  loadLevel(0);
}

// =========================================================
// CARREGAMENTO DE FASE
// =========================================================
function loadLevel(idx) {
  stopLoops();
  const lvl = LEVELS[idx];
  state.levelIdx = idx;
  state.timeLeft = lvl.time;
  state.slotAssignments = {};
  state.carryingGate = null;
  state.levelLocked = false;
  state.frightenedTimer = 0;
  state.liveInputs = {};

  lvl.nodes.forEach(n => {
    if (n.type === 'input') state.liveInputs[n.id] = n.defaultVal;
  });

  state.pickups = lvl.pickups.map(p => ({ ...p, collected: false }));

  state.dots = Array.from({ length: ROWS }, (_, r) =>
    Array.from({ length: COLS }, (_, c) => {
      const ch = BASE_MAZE[r][c];
      if (ch === 'o') return 2;
      if (ch === '.') return 1;
      return 0;
    })
  );

  state.dots[lvl.pacSpawn.row][lvl.pacSpawn.col] = 0;
  state.dots[lvl.portal.row][lvl.portal.col] = 0;

  resetPositions(lvl);

  document.getElementById('level-title').textContent = lvl.title;
  document.getElementById('level-desc').textContent = lvl.desc;
  document.getElementById('level-formula').textContent = lvl.formula;
  setFeedback('Siga os fios tracejados: pegue uma porta colorida no corredor e leve até o slot vazio.', '');

  updateHUD();
  renderSchematicStrip();

  if (state.mode === 'challenge') startTimer();
  state.lastTimestamp = performance.now();
  state.animFrameId = requestAnimationFrame(gameLoop);
}

function resetPositions(lvl) {
  state.pac = {
    x: (lvl.pacSpawn.col + 0.5) * TILE_SIZE,
    y: (lvl.pacSpawn.row + 0.5) * TILE_SIZE,
    dir: 'NONE',
    nextDir: 'NONE',
    lastTileKey: `${lvl.pacSpawn.col},${lvl.pacSpawn.row}`,
    mouthPhase: 0
  };

  state.ghosts = lvl.ghosts.map((g, i) => ({
    name: g.name,
    color: g.color,
    spawnCol: g.col,
    spawnRow: g.row,
    x: (g.col + 0.5) * TILE_SIZE,
    y: (g.row + 0.5) * TILE_SIZE,
    dir: i % 2 === 0 ? 'LEFT' : 'RIGHT'
  }));
}

function startTimer() {
  clearInterval(state.timerInterval);
  updateTimerDisplay();
  state.timerInterval = setInterval(() => {
    if (state.levelLocked) return;
    state.timeLeft--;
    updateTimerDisplay();
    if (state.timeLeft <= 0) {
      clearInterval(state.timerInterval);
      state.lives--;
      updateHUD();
      if (state.lives <= 0) {
        endGame(false);
      } else {
        sfx.loseLife();
        setFeedback('TEMPO ESGOTADO! Você perdeu 1 vida Pac-Man e o cronômetro reiniciou.', 'error');
        state.timeLeft = LEVELS[state.levelIdx].time;
        startTimer();
      }
    }
  }, 1000);
}

function updateHUD() {
  document.getElementById('hud-level').textContent = `${state.levelIdx + 1} / ${LEVELS.length}`;
  document.getElementById('hud-score').textContent = String(state.score).padStart(4, '0');
  document.getElementById('hud-carrying').textContent = state.carryingGate
    ? `${state.carryingGate.gate} (${GATE_SPECS[state.carryingGate.gate].inputs} fio${GATE_SPECS[state.carryingGate.gate].inputs > 1 ? 's' : ''})`
    : 'NENHUMA';

  if (state.mode === 'learning') {
    document.getElementById('hud-lives').textContent = '∞ (Livre)';
    document.getElementById('hud-timer').textContent = 'Sem limite';
    document.getElementById('hud-timer').classList.remove('warning');
  } else {
    document.getElementById('hud-lives').textContent = 'ᗧ '.repeat(Math.max(0, state.lives)).trim() || '0';
    updateTimerDisplay();
  }
}

function updateTimerDisplay() {
  if (state.mode === 'learning') return;
  const timerEl = document.getElementById('hud-timer');
  const mins = String(Math.floor(state.timeLeft / 60)).padStart(2, '0');
  const secs = String(state.timeLeft % 60).padStart(2, '0');
  timerEl.textContent = `${mins}:${secs}`;
  timerEl.classList.toggle('warning', state.timeLeft <= 12);
}

function setFeedback(msg, type = '') {
  const box = document.getElementById('feedback-box');
  box.className = `feedback-box ${type}`;
  document.getElementById('feedback-text').textContent = msg;
}

// =========================================================
// MOTOR BOOLEANO E VALIDAÇÃO EXAUSTIVA
// =========================================================
function evalGate(gate, vals) {
  if (vals.some(v => v === null || v === undefined)) return null;
  switch (gate) {
    case 'AND': return vals.every(v => v === 1) ? 1 : 0;
    case 'OR':  return vals.some(v => v === 1) ? 1 : 0;
    case 'NOT': return vals[0] === 1 ? 0 : 1;
    case 'XOR': return vals.reduce((acc, v) => acc ^ v, 0);
    default: return null;
  }
}

function evaluateCircuitForInputs(lvl, customInputs) {
  const nodeMap = {};
  lvl.nodes.forEach(n => (nodeMap[n.id] = n));
  const values = {};

  function resolve(id) {
    if (id in values) return values[id];
    const node = nodeMap[id];

    if (node.type === 'input') {
      values[id] = customInputs[id];
      return values[id];
    }

    const inVals = node.inputs.map(inId => resolve(inId));

    if (node.type === 'fixed') {
      values[id] = evalGate(node.gate, inVals);
      return values[id];
    }

    if (node.type === 'slot') {
      const assigned = state.slotAssignments[id];
      values[id] = assigned ? evalGate(assigned.gate, inVals) : null;
      return values[id];
    }

    if (node.type === 'output') {
      values[id] = inVals[0];
      return values[id];
    }
  }

  lvl.nodes.forEach(n => resolve(n.id));
  return values;
}

function isTruthTableCompletelyValid() {
  const lvl = LEVELS[state.levelIdx];
  const slots = lvl.nodes.filter(n => n.type === 'slot');
  if (!slots.every(s => Boolean(state.slotAssignments[s.id]))) {
    return { valid: false, reason: 'incomplete' };
  }

  const n = lvl.inputIds.length;
  const totalRows = 1 << n;
  const nodeMap = {};
  lvl.nodes.forEach(node => (nodeMap[node.id] = node));

  for (let mask = 0; mask < totalRows; mask++) {
    const testInputs = {};
    lvl.inputIds.forEach((id, bitIdx) => {
      testInputs[id] = (mask >> (n - 1 - bitIdx)) & 1;
    });

    const actualValues = evaluateCircuitForInputs(lvl, testInputs);
    const expectedOutputs = lvl.truthSpec(testInputs);

    for (const outId of lvl.outputIds) {
      if (actualValues[outId] !== expectedOutputs[outId]) {
        const inputSummary = lvl.inputIds
          .map(id => `${nodeMap[id].label}=${testInputs[id]}`)
          .join(', ');
        const outLabel = nodeMap[outId].label;
        return {
          valid: false,
          reason: 'counterexample',
          message: `Falhou quando [${inputSummary}]: seu circuito gerou ${outLabel}=${actualValues[outId]}, mas a fórmula pede ${outLabel}=${expectedOutputs[outId]}.`
        };
      }
    }
  }

  return { valid: true, totalRows };
}

function runTruthTableVerification(fromManualButton = false) {
  const check = isTruthTableCompletelyValid();

  if (!check.valid) {
    if (check.reason === 'incomplete') {
      if (fromManualButton) {
        sfx.invalid();
        setFeedback('Ainda há slots vazios! Pegue as portas nos corredores e preencha todos os slots.', 'error');
      }
      return;
    }
    sfx.invalid();
    setFeedback(check.message, 'error');
    return;
  }

  state.levelLocked = true;
  clearInterval(state.timerInterval);

  const timeBonus = state.mode === 'challenge' ? state.timeLeft * 10 : 0;
  state.score += 300 + timeBonus;
  updateHUD();
  sfx.winLevel();

  showLevelReport(LEVELS[state.levelIdx], check.totalRows);
}

// =========================================================
// BARRAMENTO DE SINAIS EM TEMPO REAL
// =========================================================
function renderSchematicStrip() {
  const lvl = LEVELS[state.levelIdx];
  const values = evaluateCircuitForInputs(lvl, state.liveInputs);
  const strip = document.getElementById('schematic-strip');
  strip.innerHTML = '';

  const inGroup = document.createElement('div');
  inGroup.className = 'strip-group';
  inGroup.innerHTML = '<span class="strip-title">ENTRADAS (clique para testar):</span>';

  lvl.nodes.filter(n => n.type === 'input').forEach(node => {
    const val = values[node.id];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `bit-pill ${val === 1 ? 'on' : ''}`;
    btn.textContent = `${node.label} = ${val}`;
    btn.addEventListener('click', () => {
      if (state.levelLocked) return;
      state.liveInputs[node.id] = state.liveInputs[node.id] === 1 ? 0 : 1;
      sfx.toggle();
      renderSchematicStrip();
    });
    inGroup.appendChild(btn);
  });

  const slotGroup = document.createElement('div');
  slotGroup.className = 'strip-group';
  slotGroup.innerHTML = '<span class="strip-title">SLOTS:</span>';

  lvl.nodes.filter(n => n.type === 'slot').forEach(node => {
    const assigned = state.slotAssignments[node.id];
    const val = values[node.id];
    const badge = document.createElement('span');
    badge.className = `slot-pill ${assigned ? 'filled' : ''}`;
    badge.textContent = assigned
      ? `${node.label}: ${assigned.gate} (saída ${val})`
      : `${node.label}: [Vazio • ${node.inputs.length} fio${node.inputs.length > 1 ? 's' : ''}]`;
    slotGroup.appendChild(badge);
  });

  const outGroup = document.createElement('div');
  outGroup.className = 'strip-group';
  outGroup.innerHTML = '<span class="strip-title">SAÍDAS:</span>';

  lvl.nodes.filter(n => n.type === 'output').forEach(node => {
    const val = values[node.id];
    const out = document.createElement('span');
    out.className = `out-pill ${val === 1 ? 'on' : ''}`;
    out.textContent = `${node.label} = ${val ?? '?'}`;
    outGroup.appendChild(out);
  });

  strip.appendChild(inGroup);
  strip.appendChild(slotGroup);
  strip.appendChild(outGroup);
}

// =========================================================
// MOVIMENTAÇÃO E INTERAÇÕES NO LABIRINTO
// =========================================================
function isWalkable(col, row) {
  if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return false;
  return BASE_MAZE[row][col] !== '#';
}

function canMoveFrom(x, y, dir) {
  const v = DIR_VECTORS[dir];
  if (!v || dir === 'NONE') return false;
  const col = Math.floor(x / TILE_SIZE);
  const row = Math.floor(y / TILE_SIZE);
  const centerX = (col + 0.5) * TILE_SIZE;
  const centerY = (row + 0.5) * TILE_SIZE;

  const targetCol = col + v.dx;
  const targetRow = row + v.dy;
  if (!isWalkable(targetCol, targetRow)) {
    if (v.dx > 0 && x < centerX) return true;
    if (v.dx < 0 && x > centerX) return true;
    if (v.dy > 0 && y < centerY) return true;
    if (v.dy < 0 && y > centerY) return true;
    return false;
  }
  return true;
}

function updatePacMan(dt) {
  const pac = state.pac;
  const speed = 155;
  const col = Math.floor(pac.x / TILE_SIZE);
  const row = Math.floor(pac.y / TILE_SIZE);
  const centerX = (col + 0.5) * TILE_SIZE;
  const centerY = (row + 0.5) * TILE_SIZE;

  if (pac.nextDir !== 'NONE' && pac.nextDir !== pac.dir) {
    const nv = DIR_VECTORS[pac.nextDir];
    const alignTol = 7;
    if (nv.dx !== 0 && Math.abs(pac.y - centerY) <= alignTol && isWalkable(col + nv.dx, row)) {
      pac.y = centerY;
      pac.dir = pac.nextDir;
    } else if (nv.dy !== 0 && Math.abs(pac.x - centerX) <= alignTol && isWalkable(col, row + nv.dy)) {
      pac.x = centerX;
      pac.dir = pac.nextDir;
    }
  }

  if (canMoveFrom(pac.x, pac.y, pac.dir)) {
    const v = DIR_VECTORS[pac.dir];
    pac.x += v.dx * speed * dt;
    pac.y += v.dy * speed * dt;

    const nCol = Math.floor(pac.x / TILE_SIZE);
    const nRow = Math.floor(pac.y / TILE_SIZE);
    const cX = (nCol + 0.5) * TILE_SIZE;
    const cY = (nRow + 0.5) * TILE_SIZE;
    if (!isWalkable(nCol + v.dx, nRow + v.dy)) {
      if (v.dx > 0 && pac.x > cX) pac.x = cX;
      if (v.dx < 0 && pac.x < cX) pac.x = cX;
      if (v.dy > 0 && pac.y > cY) pac.y = cY;
      if (v.dy < 0 && pac.y < cY) pac.y = cY;
    }

    pac.mouthPhase += dt * 14;
  }

  const curCol = Math.floor(pac.x / TILE_SIZE);
  const curRow = Math.floor(pac.y / TILE_SIZE);
  const tileKey = `${curCol},${curRow}`;

  if (tileKey !== pac.lastTileKey) {
    pac.lastTileKey = tileKey;
    handleTileEnter(curCol, curRow);
  }
}

function handleTileEnter(col, row) {
  const lvl = LEVELS[state.levelIdx];

  // 1. Pac-Dot ou Pílula de Clock
  const dotType = state.dots[row]?.[col] || 0;
  if (dotType === 1) {
    state.dots[row][col] = 0;
    state.score += 10;
    sfx.waka();
    updateHUD();
  } else if (dotType === 2) {
    state.dots[row][col] = 0;
    state.score += 50;
    state.frightenedTimer = 8.0;
    sfx.powerPellet();
    setFeedback('PÍLULA DE CLOCK! Fantasmas azuis por 8 segundos (+200 pts ao capturar)!', 'success');
    updateHUD();
  }

  // 2. Alternar Entrada (A, B, C...)
  const inputNode = lvl.nodes.find(n => n.type === 'input' && n.col === col && n.row === row);
  if (inputNode) {
    state.liveInputs[inputNode.id] = state.liveInputs[inputNode.id] === 1 ? 0 : 1;
    sfx.toggle();
    setFeedback(`Chave ${inputNode.label} alternada para ${state.liveInputs[inputNode.id]}. Observe a cor dos fios mudando!`, '');
    renderSchematicStrip();
  }

  // 3. Coletar Porta Lógica no Corredor
  const pickup = state.pickups.find(p => !p.collected && p.col === col && p.row === row);
  if (pickup) {
    if (state.carryingGate) {
      const prev = state.carryingGate;
      const oldPickup = state.pickups.find(p => p.id === prev.pickupId);
      if (oldPickup) {
        oldPickup.col = col;
        oldPickup.row = row;
        oldPickup.collected = false;
      }
    }
    pickup.collected = true;
    state.carryingGate = { gate: pickup.gate, pickupId: pickup.id };
    sfx.pickup();
    setFeedback(`Você pegou a porta ${pickup.gate}! Leve até um slot que receba ${GATE_SPECS[pickup.gate].inputs} fio(s).`, '');
    updateHUD();
  }

  // 4. Encaixar Porta no Slot com Feedback Didático Imediato
  const slotNode = lvl.nodes.find(n => n.type === 'slot' && n.col === col && n.row === row);
  if (slotNode) {
    if (state.carryingGate) {
      const gate = state.carryingGate.gate;
      const expectedIn = GATE_SPECS[gate].inputs;

      if (expectedIn !== slotNode.inputs.length) {
        sfx.invalid();
        setFeedback(
          `Não encaixa! A porta ${gate} precisa de ${expectedIn} fio(s), mas ${slotNode.label} tem ${slotNode.inputs.length} fio(s) conectado(s).`,
          'error'
        );
      } else {
        const existing = state.slotAssignments[slotNode.id];
        if (existing) {
          const returned = state.pickups.find(p => p.id === existing.pickupId);
          if (returned) returned.collected = false;
        }
        state.slotAssignments[slotNode.id] = {
          gate,
          pickupId: state.carryingGate.pickupId
        };
        state.carryingGate = null;
        sfx.drop();
        updateHUD();
        renderSchematicStrip();

        // Verifica imediatamente se a porta escolhida está correta para aquele slot
        const isRightGateForSlot = !slotNode.expectedGate || slotNode.expectedGate === gate;
        const check = isTruthTableCompletelyValid();

        if (check.valid) {
          setFeedback('PERFEITO! Todos os slots estão corretos e o Portal OUT ficou VERDE! Entre nele para avançar!', 'success');
        } else if (!isRightGateForSlot) {
          setFeedback(
            `Porta ${gate} encaixada em ${slotNode.label}, mas atenção: ${GATE_SPECS[gate].rule} Teste outra porta se o Portal continuar vermelho.`,
            'error'
          );
        } else {
          setFeedback(
            `Ótima escolha! ${gate} está correta em ${slotNode.label} (${GATE_SPECS[gate].rule}). Agora preencha o próximo slot!`,
            'success'
          );
        }
      }
    } else if (state.slotAssignments[slotNode.id]) {
      const removed = state.slotAssignments[slotNode.id];
      delete state.slotAssignments[slotNode.id];
      state.carryingGate = { gate: removed.gate, pickupId: removed.pickupId };
      sfx.pickup();
      setFeedback(`Porta ${removed.gate} retirada de ${slotNode.label}.`, '');
      updateHUD();
      renderSchematicStrip();
    }
  }

  // 5. Entrar no Portal de Saída
  if (col === lvl.portal.col && row === lvl.portal.row) {
    runTruthTableVerification(true);
  }
}

function updateGhosts(dt) {
  const lvl = LEVELS[state.levelIdx];
  if (state.frightenedTimer > 0) {
    state.frightenedTimer = Math.max(0, state.frightenedTimer - dt);
  }

  const baseSpeed = state.mode === 'learning' ? 72 : 115;
  const speed = state.frightenedTimer > 0 ? 58 : baseSpeed;

  state.ghosts.forEach(g => {
    const col = Math.floor(g.x / TILE_SIZE);
    const row = Math.floor(g.y / TILE_SIZE);
    const centerX = (col + 0.5) * TILE_SIZE;
    const centerY = (row + 0.5) * TILE_SIZE;

    const distToCenter = Math.hypot(g.x - centerX, g.y - centerY);
    const v = DIR_VECTORS[g.dir];

    if (distToCenter < 2.2 || !isWalkable(col + v.dx, row + v.dy)) {
      const opp = { LEFT: 'RIGHT', RIGHT: 'LEFT', UP: 'DOWN', DOWN: 'UP' }[g.dir];
      const candidates = ['LEFT', 'RIGHT', 'UP', 'DOWN'].filter(d => {
        const dv = DIR_VECTORS[d];
        return isWalkable(col + dv.dx, row + dv.dy);
      });

      const nonReverse = candidates.filter(d => d !== opp);
      const pool = nonReverse.length > 0 ? nonReverse : candidates;

      if (pool.length > 0) {
        if (Math.random() < 0.6) {
          pool.sort((a, b) => {
            const va = DIR_VECTORS[a];
            const vb = DIR_VECTORS[b];
            const da = Math.hypot((col + va.dx + 0.5) * TILE_SIZE - state.pac.x, (row + va.dy + 0.5) * TILE_SIZE - state.pac.y);
            const db = Math.hypot((col + vb.dx + 0.5) * TILE_SIZE - state.pac.x, (row + vb.dy + 0.5) * TILE_SIZE - state.pac.y);
            return state.frightenedTimer > 0 ? db - da : da - db;
          });
          g.dir = pool[0];
        } else {
          g.dir = pool[Math.floor(Math.random() * pool.length)];
        }
      }
    }

    const mv = DIR_VECTORS[g.dir];
    if (isWalkable(col + mv.dx, row + mv.dy) || distToCenter > 2) {
      g.x += mv.dx * speed * dt;
      g.y += mv.dy * speed * dt;
    }

    const distPac = Math.hypot(g.x - state.pac.x, g.y - state.pac.y);
    if (distPac < TILE_SIZE * 0.65) {
      if (state.frightenedTimer > 0) {
        sfx.eatGhost();
        state.score += 200;
        g.x = (g.spawnCol + 0.5) * TILE_SIZE;
        g.y = (g.spawnRow + 0.5) * TILE_SIZE;
        setFeedback(`${g.name} capturado! +200 pontos!`, 'success');
        updateHUD();
      } else {
        sfx.loseLife();
        if (state.mode === 'challenge') {
          state.lives--;
          updateHUD();
          if (state.lives <= 0) {
            endGame(false);
            return;
          }
          setFeedback(`Colisão com ${g.name}! Você perdeu 1 vida Pac-Man.`, 'error');
        } else {
          setFeedback(`Colisão com ${g.name}! Modo Aprendizagem: Pac-Man reposicionado sem perder vidas.`, 'error');
        }
        resetPositions(lvl);
      }
    }
  });
}

// =========================================================
// RENDERIZAÇÃO DO LABIRINTO + FIOS DO CIRCUITO NO CANVAS
// =========================================================
function getNodePixelCenter(node) {
  return {
    x: (node.col + 0.5) * TILE_SIZE,
    y: (node.row + 0.5) * TILE_SIZE
  };
}

function drawMaze() {
  const lvl = LEVELS[state.levelIdx];
  const values = evaluateCircuitForInputs(lvl, state.liveInputs);
  const circuitValid = isTruthTableCompletelyValid().valid;
  const nodeMap = {};
  lvl.nodes.forEach(n => (nodeMap[n.id] = n));

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // 1. Paredes Neon e Pac-Dots
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const x = c * TILE_SIZE;
      const y = r * TILE_SIZE;

      if (BASE_MAZE[r][c] === '#') {
        ctx.fillStyle = '#081036';
        ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
        ctx.strokeStyle = '#2121ff';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 3, y + 3, TILE_SIZE - 6, TILE_SIZE - 6);
      } else {
        const dot = state.dots[r][c];
        if (dot === 1) {
          ctx.fillStyle = '#ffb8ae';
          ctx.beginPath();
          ctx.arc(x + TILE_SIZE / 2, y + TILE_SIZE / 2, 2.8, 0, Math.PI * 2);
          ctx.fill();
        } else if (dot === 2) {
          const pulse = 6 + Math.sin(performance.now() / 140) * 2;
          ctx.fillStyle = '#ffff00';
          ctx.beginPath();
          ctx.arc(x + TILE_SIZE / 2, y + TILE_SIZE / 2, pulse, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  // 2. FIOS LÓGICOS CONECTANDO OS BLOCOS DO CIRCUITO (DEIXA O FLUXO VISÍVEL!)
  lvl.nodes.forEach(target => {
    if (!target.inputs || target.col === undefined) return;
    const dst = getNodePixelCenter(target);

    target.inputs.forEach((srcId, idx) => {
      const srcNode = nodeMap[srcId];
      if (!srcNode || srcNode.col === undefined) return;
      const src = getNodePixelCenter(srcNode);
      const isSignalOn = values[srcId] === 1;
      const offsetY = target.inputs.length === 2 ? (idx === 0 ? -6 : 6) : 0;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(src.x, src.y);
      const midX = (src.x + dst.x) / 2;
      ctx.bezierCurveTo(midX, src.y, midX, dst.y + offsetY, dst.x, dst.y + offsetY);

      if (isSignalOn) {
        ctx.strokeStyle = 'rgba(0, 255, 102, 0.72)';
        ctx.lineWidth = 3;
        ctx.setLineDash([]);
      } else {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
      }
      ctx.stroke();
      ctx.restore();
    });
  });

  // 3. Entradas (A, B, C...)
  lvl.nodes.filter(n => n.type === 'input').forEach(node => {
    const x = node.col * TILE_SIZE;
    const y = node.row * TILE_SIZE;
    const isOn = values[node.id] === 1;

    ctx.fillStyle = isOn ? '#064e3b' : '#1e293b';
    ctx.strokeStyle = isOn ? '#00ff66' : '#94a3b8';
    ctx.lineWidth = 2.5;
    ctx.fillRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
    ctx.strokeRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);

    ctx.fillStyle = isOn ? '#00ff66' : '#f8fafc';
    ctx.font = 'bold 11px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${node.label}=${values[node.id]}`, x + TILE_SIZE / 2, y + TILE_SIZE / 2);
  });

  // 4. Portas Fixas já instaladas no Circuito
  lvl.nodes.filter(n => n.type === 'fixed').forEach(node => {
    const x = node.col * TILE_SIZE;
    const y = node.row * TILE_SIZE;
    const isOn = values[node.id] === 1;

    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = isOn ? '#00ff66' : '#64748b';
    ctx.lineWidth = 2.5;
    ctx.fillRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
    ctx.strokeRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);

    ctx.fillStyle = isOn ? '#00ff66' : '#cbd5e1';
    ctx.font = 'bold 10px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(node.gate, x + TILE_SIZE / 2, y + TILE_SIZE / 2 - 4);
    ctx.font = '9px Consolas, monospace';
    ctx.fillText(`→${values[node.id]}`, x + TILE_SIZE / 2, y + TILE_SIZE / 2 + 7);
  });

  // 5. Slots Vazios / Preenchidos (S1, S2...)
  lvl.nodes.filter(n => n.type === 'slot').forEach(slot => {
    const x = slot.col * TILE_SIZE;
    const y = slot.row * TILE_SIZE;
    const assigned = state.slotAssignments[slot.id];

    ctx.fillStyle = assigned ? '#272706' : '#082f49';
    ctx.strokeStyle = assigned ? '#ffff00' : '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.setLineDash(assigned ? [] : [4, 3]);
    ctx.fillRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
    ctx.strokeRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
    ctx.setLineDash([]);

    ctx.fillStyle = assigned ? '#ffff00' : '#38bdf8';
    ctx.font = 'bold 10px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (assigned) {
      ctx.fillText(assigned.gate, x + TILE_SIZE / 2, y + TILE_SIZE / 2 - 4);
      ctx.font = '9px Consolas, monospace';
      ctx.fillText(`→${values[slot.id]}`, x + TILE_SIZE / 2, y + TILE_SIZE / 2 + 7);
    } else {
      ctx.fillText(slot.label.split(' ')[0], x + TILE_SIZE / 2, y + TILE_SIZE / 2 - 4);
      ctx.font = '9px Consolas, monospace';
      ctx.fillText(`${slot.inputs.length}fio`, x + TILE_SIZE / 2, y + TILE_SIZE / 2 + 7);
    }
  });

  // 6. Saídas Intermediárias (quando houver mais de uma, ex: SOMA e CARRY)
  lvl.nodes.filter(n => n.type === 'output' && (n.col !== lvl.portal.col || n.row !== lvl.portal.row)).forEach(out => {
    const x = out.col * TILE_SIZE;
    const y = out.row * TILE_SIZE;
    const isOn = values[out.id] === 1;

    ctx.fillStyle = isOn ? '#064e3b' : '#1e293b';
    ctx.strokeStyle = isOn ? '#00ff66' : '#94a3b8';
    ctx.lineWidth = 2;
    ctx.fillRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
    ctx.strokeRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);

    ctx.fillStyle = isOn ? '#00ff66' : '#f8fafc';
    ctx.font = 'bold 9px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(out.label, x + TILE_SIZE / 2, y + TILE_SIZE / 2 - 4);
    ctx.fillText(`=${values[out.id] ?? '?'}`, x + TILE_SIZE / 2, y + TILE_SIZE / 2 + 6);
  });

  // 7. Chips Coletáveis de Portas Lógicas nos Corredores
  state.pickups.filter(p => !p.collected).forEach(p => {
    const x = p.col * TILE_SIZE + TILE_SIZE / 2;
    const y = p.row * TILE_SIZE + TILE_SIZE / 2;
    const color = GATE_SPECS[p.gate].color;

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x - 14, y - 11, 28, 22, 5);
    ctx.fill();

    ctx.fillStyle = '#03050c';
    ctx.font = 'bold 10px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.gate, x, y + 0.5);
  });

  // 8. Portal de Saída Principal (OUT)
  const px = lvl.portal.col * TILE_SIZE;
  const py = lvl.portal.row * TILE_SIZE;
  ctx.fillStyle = circuitValid ? '#065f46' : '#450a0a';
  ctx.strokeStyle = circuitValid ? '#00ff66' : '#ff3b3b';
  ctx.lineWidth = 3;
  ctx.fillRect(px + 1, py + 1, TILE_SIZE - 2, TILE_SIZE - 2);
  ctx.strokeRect(px + 1, py + 1, TILE_SIZE - 2, TILE_SIZE - 2);

  ctx.fillStyle = circuitValid ? '#00ff66' : '#fca5a5';
  ctx.font = 'bold 10px Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(lvl.portal.label, px + TILE_SIZE / 2, py + TILE_SIZE / 2);

  // 9. Fantasmas
  state.ghosts.forEach(g => {
    const frightened = state.frightenedTimer > 0;
    const bodyColor = frightened
      ? (state.frightenedTimer < 2 && Math.floor(performance.now() / 150) % 2 === 0 ? '#ffffff' : '#1d4ed8')
      : g.color;

    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.arc(g.x, g.y - 2, 11, Math.PI, 0, false);
    ctx.lineTo(g.x + 11, g.y + 10);
    ctx.lineTo(g.x + 5, g.y + 6);
    ctx.lineTo(g.x, g.y + 10);
    ctx.lineTo(g.x - 5, g.y + 6);
    ctx.lineTo(g.x - 11, g.y + 10);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(g.x - 4, g.y - 3, 3, 0, Math.PI * 2);
    ctx.arc(g.x + 4, g.y - 3, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = frightened ? '#ffb8ae' : '#0f172a';
    ctx.beginPath();
    ctx.arc(g.x - 3.5, g.y - 3, 1.5, 0, Math.PI * 2);
    ctx.arc(g.x + 4.5, g.y - 3, 1.5, 0, Math.PI * 2);
    ctx.fill();
  });

  // 10. Pac-Man
  const pac = state.pac;
  const dirAngle = { RIGHT: 0, DOWN: Math.PI / 2, LEFT: Math.PI, UP: -Math.PI / 2, NONE: 0 }[pac.dir];
  const mouth = 0.08 + Math.abs(Math.sin(pac.mouthPhase)) * 0.34;

  ctx.fillStyle = '#ffff00';
  ctx.beginPath();
  ctx.moveTo(pac.x, pac.y);
  ctx.arc(pac.x, pac.y, 12, dirAngle + mouth, dirAngle + Math.PI * 2 - mouth);
  ctx.closePath();
  ctx.fill();

  if (state.carryingGate) {
    ctx.fillStyle = '#ffff00';
    ctx.font = 'bold 10px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(state.carryingGate.gate, pac.x, pac.y - 16);
  }
}

function gameLoop(timestamp) {
  const dt = Math.min((timestamp - state.lastTimestamp) / 1000, 0.05);
  state.lastTimestamp = timestamp;

  if (!state.levelLocked && document.getElementById('screen-game').classList.contains('active')) {
    updatePacMan(dt);
    updateGhosts(dt);
    drawMaze();
  }

  state.animFrameId = requestAnimationFrame(gameLoop);
}

// =========================================================
// RELATÓRIO PÓS-FASE
// =========================================================
function showLevelReport(lvl, totalRows) {
  const modal = document.getElementById('level-report-modal');
  const nextBtn = document.getElementById('btn-next-level');
  nextBtn.disabled = true;

  document.getElementById('report-title').textContent = `${lvl.title} — Validada (${totalRows}/${totalRows} combinações)`;

  const stepsContainer = document.getElementById('report-steps');
  stepsContainer.innerHTML = '';
  lvl.nodes.filter(n => n.type === 'slot').forEach(s => {
    const assigned = state.slotAssignments[s.id];
    const row = document.createElement('div');
    row.innerHTML = `<strong>${s.label}:</strong> Porta <code>${assigned.gate}</code> — ${GATE_SPECS[assigned.gate].rule}`;
    stepsContainer.appendChild(row);
  });

  const q = lvl.verificationQuestion;
  document.getElementById('report-question').textContent = q.prompt;
  const optionsEl = document.getElementById('report-options');
  const feedbackEl = document.getElementById('report-quiz-feedback');
  optionsEl.innerHTML = '';
  feedbackEl.textContent = '';

  q.options.forEach(opt => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'quiz-option-btn';
    btn.textContent = opt.text;

    btn.addEventListener('click', () => {
      optionsEl.querySelectorAll('button').forEach(b => (b.disabled = true));
      if (opt.correct) {
        btn.classList.add('correct');
        feedbackEl.textContent = 'Correto! +50 pontos bônus!';
        feedbackEl.style.color = 'var(--signal-on)';
        state.score += 50;
        updateHUD();
        sfx.drop();
      } else {
        btn.classList.add('wrong');
        feedbackEl.textContent = 'Resposta incorreta, mas você já pode avançar para a próxima fase.';
        feedbackEl.style.color = 'var(--danger)';
        sfx.invalid();
      }
      nextBtn.disabled = false;
    });

    optionsEl.appendChild(btn);
  });

  modal.classList.add('active');
}

document.getElementById('btn-next-level').addEventListener('click', () => {
  document.getElementById('level-report-modal').classList.remove('active');
  if (state.levelIdx + 1 < LEVELS.length) {
    loadLevel(state.levelIdx + 1);
  } else {
    endGame(true);
  }
});

function endGame(victory) {
  stopLoops();
  showScreen('screen-end');

  const badge = document.getElementById('end-badge');
  const title = document.getElementById('end-title');
  const msg = document.getElementById('end-message');

  if (victory) {
    badge.textContent = 'VITÓRIA • LABIRINTO CONCLUÍDO';
    title.textContent = 'Todos os Circuitos Validados!';
    title.style.color = 'var(--signal-on)';
    msg.textContent = 'Você montou e testou todas as portas lógicas do labirinto!';
  } else {
    badge.textContent = 'GAME OVER';
    title.textContent = 'Fim de Jogo';
    title.style.color = 'var(--danger)';
    msg.textContent = 'As 3 vidas Pac-Man terminaram. Tente o Modo Aprendizagem para jogar sem tempo limite.';
  }

  document.getElementById('final-score').textContent = state.score;
  document.getElementById('final-levels').textContent = `${victory ? LEVELS.length : state.levelIdx} / ${LEVELS.length}`;
  document.getElementById('final-mode').textContent = state.mode === 'learning' ? 'Aprendizagem' : 'Arcade Desafio';
}