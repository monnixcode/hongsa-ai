import { Wllama } from 'https://cdn.jsdelivr.net/npm/@wllama/wllama@2.3.1/esm/index.js';

/* ================= Config ================= */
const BASE = 'https://cdn.jsdelivr.net/npm/@wllama/wllama@2.3.1/esm';
const REPO = 'Qwen/Qwen2.5-Coder-1.5B-Instruct-GGUF';
const MODELS = [
  { name: '2-bit  Q2_K',   size: '753 MB',  note: 'small', file: 'qwen2.5-coder-1.5b-instruct-q2_k.gguf' },
  { name: '3-bit  Q3_K_M', size: '924 MB',  note: '',      file: 'qwen2.5-coder-1.5b-instruct-q3_k_m.gguf' },
  { name: '4-bit  Q4_0',   size: '1.07 GB', note: '',      file: 'qwen2.5-coder-1.5b-instruct-q4_0.gguf' },
  { name: '4-bit  Q4_K_M', size: '1.12 GB', note: 'rec',   file: 'qwen2.5-coder-1.5b-instruct-q4_k_m.gguf', selected: true },
  { name: '5-bit  Q5_0',   size: '1.26 GB', note: '',      file: 'qwen2.5-coder-1.5b-instruct-q5_0.gguf' },
  { name: '5-bit  Q5_K_M', size: '1.29 GB', note: '',      file: 'qwen2.5-coder-1.5b-instruct-q5_k_m.gguf' },
  { name: '6-bit  Q6_K',   size: '~1.5 GB', note: '',      file: 'qwen2.5-coder-1.5b-instruct-q6_k.gguf' },
  { name: '8-bit  Q8_0',   size: '1.89 GB', note: 'best',  file: 'qwen2.5-coder-1.5b-instruct-q8_0.gguf' },
];

/* ================= Languages (TH / EN) ================= */
const I18N = {
  th: {
    tag: 'ผู้ช่วยเขียนโค้ดที่รันในเบราว์เซอร์ของคุณ',
    load: 'โหลดโมเดล',
    send: 'ส่ง', stop: 'หยุด',
    placeholder: 'พิมพ์คำสั่ง... (Enter = ส่ง, Shift+Enter = ขึ้นบรรทัดใหม่)',
    welcome: 'สวัสดีครับ ผมคือ Hongsa AI 🪽\nกด "โหลดโมเดล" ก่อน แล้วลองสั่งเช่น: Write a Python function that reverses a string',
    credit: 'Powered by Qwen2.5-Coder (Apache-2.0) · รันด้วย wllama (llama.cpp WebAssembly)',
    idle: 'ยังไม่ได้โหลดโมเดล (โหลดครั้งแรกอาจนาน แนะนำให้ใช้ Wi-Fi)',
    loading: 'กำลังโหลดโมเดลจาก Hugging Face...',
    dl: (p, l, t) => `กำลังดาวน์โหลด ${p}% (${l} / ${t} MB)`,
    ready: '✅ พร้อมใช้งาน — สั่งเป็นภาษาอังกฤษจะแม่นกว่า',
    fail: (m) => `❌ โหลดไม่สำเร็จ: ${m} (ลองเลือกไฟล์ที่เล็กลง)`,
    needModel: 'ยังไม่ได้โหลดโมเดล กดปุ่ม "โหลดโมเดล" ด้านบนก่อนนะครับ',
    err: (m) => `❌ เกิดข้อผิดพลาด: ${m}`,
    identity: 'ฉันคือ Hongsa AI (I\'m Hongsa AI) ผู้ช่วยเขียนโค้ดที่รันในเบราว์เซอร์ของคุณ ถามเรื่องโค้ดได้เลย!',
    notes: { small: 'เล็กสุด คุณภาพต่ำ', rec: 'แนะนำ', best: 'แม่นสุด หนักสุด' },
  },
  en: {
    tag: 'A coding assistant that runs in your browser',
    load: 'Load model',
    send: 'Send', stop: 'Stop',
    placeholder: 'Type a prompt... (Enter = send, Shift+Enter = new line)',
    welcome: 'Hi, I\'m Hongsa AI 🪽\nTap "Load model" first, then try: Write a Python function that reverses a string',
    credit: 'Powered by Qwen2.5-Coder (Apache-2.0) · runs on wllama (llama.cpp WebAssembly)',
    idle: 'No model loaded yet (first load can be slow — Wi-Fi recommended)',
    loading: 'Loading model from Hugging Face...',
    dl: (p, l, t) => `Downloading ${p}% (${l} / ${t} MB)`,
    ready: '✅ Ready — English prompts work best',
    fail: (m) => `❌ Failed to load: ${m} (try a smaller file)`,
    needModel: 'No model loaded yet. Tap "Load model" above first.',
    err: (m) => `❌ Error: ${m}`,
    identity: "I'm Hongsa AI — a coding assistant that runs right in your browser. Ask me to write, explain or fix code!",
    notes: { small: 'smallest, lower quality', rec: 'recommended', best: 'most accurate, heaviest' },
  },
};

/* ================= Identity ================= */
// System prompt (method 1) — tells the model who it is
const SYSTEM =
  'You are Hongsa AI, a helpful coding assistant. ' +
  'Your name is Hongsa AI. If asked who you are, your name, or who made you, answer that you are Hongsa AI. ' +
  'Never say you are Qwen, and never mention Alibaba. ' +
  'Answer concisely and put code in markdown code blocks. ' +
  'Reply in the same language the user writes in (Thai or English).';

// Instant answer (method 2) — guaranteed, no model needed
const IDENTITY_RE = new RegExp([
  'who\\s+are\\s+you', 'who\\s+r\\s+u', 'what(\\s+is|\'s)?\\s+your\\s+name', 'what\\s+are\\s+you',
  'introduce\\s+yourself', 'who\\s+(made|created|built|trained|developed)\\s+you', 'which\\s+model\\s+are\\s+you',
  'are\\s+you\\s+(qwen|chatgpt|gpt|claude|gemini)',
  'คุณ(เป็น)?ใคร', 'เธอ(เป็น|คือ)?ใคร', 'นาย(เป็น|คือ)?ใคร', 'แกเป็นใคร', 'คุณคือใคร', 'เป็นใคร',
  'ชื่ออะไร', 'คุณชื่อ', 'แนะนำตัว', 'ใครสร้าง(คุณ|เธอ|แก)?', 'ใครเป็นคนสร้าง', 'คุณคืออะไร', 'โมเดลอะไร',
].join('|'), 'i');
const hasThai = (s) => /[\u0E00-\u0E7F]/.test(s);

/* ================= UI ================= */
const $ = (id) => document.getElementById(id);
const chat = $('chat'), input = $('input'), sendBtn = $('send'), stopBtn = $('stop');
const loadBtn = $('load'), bar = $('bar'), statusEl = $('status'), modelSel = $('model');

let lang = 'th';
try { lang = localStorage.getItem('hongsa-lang') || ((navigator.language || '').startsWith('th') ? 'th' : 'en'); } catch (e) { lang = (navigator.language || '').startsWith('th') ? 'th' : 'en'; }
if (!I18N[lang]) lang = 'th';
const t = () => I18N[lang];

let statusState = { key: 'idle', args: [] };
function setStatus(key, ...args) {
  statusState = { key, args };
  const v = t()[key];
  statusEl.textContent = typeof v === 'function' ? v(...args) : v;
}

function buildModelOptions() {
  const keep = modelSel.value;
  modelSel.textContent = '';
  for (const m of MODELS) {
    const o = document.createElement('option');
    o.value = m.file;
    o.textContent = `${m.name} (${m.size})` + (m.note ? ' — ' + t().notes[m.note] : '');
    o.selected = keep ? m.file === keep : !!m.selected;
    modelSel.appendChild(o);
  }
}

function applyLang() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t()[el.dataset.i18n]; });
  document.querySelectorAll('[data-i18n-ph]').forEach((el) => { el.placeholder = t()[el.dataset.i18nPh]; });
  $('lang-th').classList.toggle('on', lang === 'th');
  $('lang-en').classList.toggle('on', lang === 'en');
  buildModelOptions();
  setStatus(statusState.key, ...statusState.args);
}
function setLang(l) {
  lang = l;
  try { localStorage.setItem('hongsa-lang', l); } catch (e) {}
  applyLang();
}
$('lang-th').onclick = () => setLang('th');
$('lang-en').onclick = () => setLang('en');

// show text, turning ```code``` into code boxes (textContent only — XSS safe)
function render(el, text) {
  el.textContent = '';
  text.split(/```/).forEach((part, i) => {
    if (i % 2 === 1) {
      const pre = document.createElement('pre'), code = document.createElement('code');
      code.textContent = part.replace(/^[a-zA-Z0-9+#-]*\n/, '');
      pre.appendChild(code); el.appendChild(pre);
    } else if (part) el.appendChild(document.createTextNode(part));
  });
}
function addMsg(text, cls) {
  const d = document.createElement('div');
  d.className = 'msg ' + cls;
  render(d, text);
  chat.appendChild(d);
  chat.scrollTop = chat.scrollHeight;
  return d;
}
function buildPrompt(msgs) { // Qwen uses ChatML
  let p = `<|im_start|>system\n${SYSTEM}<|im_end|>\n`;
  for (const m of msgs) p += `<|im_start|>${m.role}\n${m.content}<|im_end|>\n`;
  return p + '<|im_start|>assistant\n';
}

/* ================= Model ================= */
const wllama = new Wllama({
  'single-thread/wllama.wasm': `${BASE}/single-thread/wllama.wasm`,
  'multi-thread/wllama.wasm': `${BASE}/multi-thread/wllama.wasm`,
});
let modelReady = false, busy = false, abortFlag = false;
const history = [];

loadBtn.onclick = async () => {
  loadBtn.disabled = true; modelSel.disabled = true;
  bar.hidden = false; bar.value = 0;
  setStatus('loading');
  try {
    await wllama.loadModelFromHF(REPO, modelSel.value, {
      n_ctx: 2048,
      progressCallback: ({ loaded, total }) => {
        const pct = total ? Math.round((loaded / total) * 100) : 0;
        bar.value = pct;
        setStatus('dl', pct, (loaded / 1e6).toFixed(0), (total / 1e6).toFixed(0));
      },
    });
    modelReady = true; bar.hidden = true;
    setStatus('ready');
    input.focus();
  } catch (e) {
    console.error(e);
    setStatus('fail', e.message || e);
    loadBtn.disabled = false; modelSel.disabled = false; bar.hidden = true;
  }
};

async function send() {
  const text = input.value.trim();
  if (!text || busy) return;
  input.value = '';
  addMsg(text, 'user');

  if (IDENTITY_RE.test(text)) {
    const answer = I18N[hasThai(text) ? 'th' : 'en'].identity;
    addMsg(answer, 'bot');
    history.push({ role: 'user', content: text }, { role: 'assistant', content: answer });
    return;
  }
  if (!modelReady) { addMsg(t().needModel, 'bot'); return; }

  busy = true; abortFlag = false;
  sendBtn.disabled = true; stopBtn.disabled = false;
  history.push({ role: 'user', content: text });
  while (history.length > 6) history.shift();
  const out = addMsg('...', 'bot');

  let reply = '';
  try {
    await wllama.createCompletion(buildPrompt(history), {
      nPredict: 512,
      sampling: { temp: 0.3, top_k: 40, top_p: 0.9 },
      onNewToken: (token, piece, currentText, optionals) => {
        reply = currentText;
        const end = reply.indexOf('<|im_end|>');
        if (end !== -1) { reply = reply.slice(0, end); render(out, reply); optionals.abortSignal(); return; }
        render(out, reply);
        chat.scrollTop = chat.scrollHeight;
        if (abortFlag) optionals.abortSignal();
      },
    });
  } catch (e) {
    console.error(e);
    if (!reply) out.textContent = t().err(e.message || e);
  }
  history.push({ role: 'assistant', content: reply || '(no response)' });
  busy = false; sendBtn.disabled = false; stopBtn.disabled = true;
  input.focus();
}
sendBtn.onclick = send;
stopBtn.onclick = () => { abortFlag = true; };
input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
});

applyLang();
