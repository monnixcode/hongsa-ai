import { Wllama } from 'https://cdn.jsdelivr.net/npm/@wllama/wllama@2.3.1/esm/index.js';

/* ---------- ตั้งค่า ---------- */
const BASE = 'https://cdn.jsdelivr.net/npm/@wllama/wllama@2.3.1/esm';
const REPO = 'Qwen/Qwen2.5-Coder-1.5B-Instruct-GGUF';

// โมเดลทั้งหมดตามหน้า Hugging Face (ขนาดจากภาพที่ส่งมา)
const MODELS = [
  { label: '2-bit  Q2_K    (753 MB) — เล็กสุด คุณภาพต่ำ', file: 'qwen2.5-coder-1.5b-instruct-q2_k.gguf' },
  { label: '3-bit  Q3_K_M  (924 MB)',                      file: 'qwen2.5-coder-1.5b-instruct-q3_k_m.gguf' },
  { label: '4-bit  Q4_0    (1.07 GB)',                     file: 'qwen2.5-coder-1.5b-instruct-q4_0.gguf' },
  { label: '4-bit  Q4_K_M  (1.12 GB) — แนะนำ',             file: 'qwen2.5-coder-1.5b-instruct-q4_k_m.gguf', selected: true },
  { label: '5-bit  Q5_0    (1.26 GB)',                     file: 'qwen2.5-coder-1.5b-instruct-q5_0.gguf' },
  { label: '5-bit  Q5_K_M  (1.29 GB)',                     file: 'qwen2.5-coder-1.5b-instruct-q5_k_m.gguf' },
  { label: '6-bit  Q6_K    (~1.5 GB)',                     file: 'qwen2.5-coder-1.5b-instruct-q6_k.gguf' },
  { label: '8-bit  Q8_0    (1.89 GB) — แม่นสุด หนักสุด',   file: 'qwen2.5-coder-1.5b-instruct-q8_0.gguf' },
];

// System prompt: กำหนดตัวตนของโมเดล (วิธีที่ 1)
const SYSTEM =
  'You are Hongsa AI, a helpful coding assistant. ' +
  'Your name is Hongsa AI. If asked who you are, your name, or who made you, answer that you are Hongsa AI. ' +
  'Never say you are Qwen, and never mention Alibaba. ' +
  'Answer concisely and put code in markdown code blocks. ' +
  'If the user writes in Thai, reply in Thai.';

// ตอบคำถามเรื่องตัวตนทันที ไม่ต้องรอโมเดล (วิธีที่ 2 — การันตีว่าตอบถูกเสมอ)
const IDENTITY_RE = new RegExp([
  'who\\s+are\\s+you', 'who\\s+r\\s+u', 'what(\\s+is|\'s)?\\s+your\\s+name', 'what\\s+are\\s+you',
  'introduce\\s+yourself', 'who\\s+(made|created|built|trained|developed)\\s+you', 'which\\s+model\\s+are\\s+you',
  'are\\s+you\\s+(qwen|chatgpt|gpt|claude|gemini)',
  'คุณ(เป็น)?ใคร', 'เธอ(เป็น|คือ)?ใคร', 'นาย(เป็น|คือ)?ใคร', 'แกเป็นใคร', 'คุณคือใคร', 'เป็นใคร',
  'ชื่ออะไร', 'คุณชื่อ', 'แนะนำตัว', 'ใครสร้าง(คุณ|เธอ|แก)?', 'ใครเป็นคนสร้าง', 'คุณคืออะไร', 'โมเดลอะไร',
].join('|'), 'i');

const isThai = (s) => /[฀-๿]/.test(s);
const ANSWER_EN = "I'm Hongsa AI — a coding assistant that runs right in your browser. Ask me to write, explain or fix code!";
const ANSWER_TH = "ฉันคือ Hongsa AI (I'm Hongsa AI) ผู้ช่วยเขียนโค้ดที่รันในเบราว์เซอร์ของคุณ ถามเรื่องโค้ดได้เลย!";

/* ---------- องค์ประกอบ UI ---------- */
const $ = (id) => document.getElementById(id);
const chat = $('chat'), input = $('input'), sendBtn = $('send'), stopBtn = $('stop');
const loadBtn = $('load'), bar = $('bar'), statusEl = $('status'), modelSel = $('model');

for (const m of MODELS) {
  const o = document.createElement('option');
  o.value = m.file; o.textContent = m.label; o.selected = !!m.selected;
  modelSel.appendChild(o);
}

const wllama = new Wllama({
  'single-thread/wllama.wasm': `${BASE}/single-thread/wllama.wasm`,
  'multi-thread/wllama.wasm': `${BASE}/multi-thread/wllama.wasm`,
});

let modelReady = false, busy = false, abortFlag = false;
const history = [];

/* ---------- ฟังก์ชันช่วย ---------- */
// แสดงข้อความ + แปลง ```code``` เป็นกล่องโค้ด (ใช้ textContent ปลอดภัยจาก XSS)
function render(el, text) {
  el.textContent = '';
  const parts = text.split(/```/);
  parts.forEach((part, i) => {
    if (i % 2 === 1) {
      const pre = document.createElement('pre');
      const code = document.createElement('code');
      code.textContent = part.replace(/^[a-zA-Z0-9+#-]*\n/, '');
      pre.appendChild(code); el.appendChild(pre);
    } else if (part) {
      el.appendChild(document.createTextNode(part));
    }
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
function buildPrompt(msgs) {                       // Qwen ใช้รูปแบบ ChatML
  let p = `<|im_start|>system\n${SYSTEM}<|im_end|>\n`;
  for (const m of msgs) p += `<|im_start|>${m.role}\n${m.content}<|im_end|>\n`;
  return p + '<|im_start|>assistant\n';
}

/* ---------- โหลดโมเดล ---------- */
loadBtn.onclick = async () => {
  loadBtn.disabled = true; modelSel.disabled = true;
  bar.hidden = false; bar.value = 0;
  statusEl.textContent = 'กำลังโหลดโมเดลจาก Hugging Face...';
  try {
    await wllama.loadModelFromHF(REPO, modelSel.value, {
      n_ctx: 2048,
      progressCallback: ({ loaded, total }) => {
        const pct = total ? Math.round((loaded / total) * 100) : 0;
        bar.value = pct;
        statusEl.textContent = `กำลังดาวน์โหลด ${pct}% (${(loaded / 1e6).toFixed(0)} / ${(total / 1e6).toFixed(0)} MB)`;
      },
    });
    modelReady = true; bar.hidden = true;
    statusEl.textContent = '✅ พร้อมใช้งาน — แนะนำให้สั่งเป็นภาษาอังกฤษจะแม่นกว่า';
    input.focus();
  } catch (e) {
    console.error(e);
    statusEl.textContent = '❌ โหลดไม่สำเร็จ: ' + (e.message || e) + ' (ลองเลือกไฟล์ที่เล็กลง)';
    loadBtn.disabled = false; modelSel.disabled = false; bar.hidden = true;
  }
};

/* ---------- ส่งข้อความ ---------- */
async function send() {
  const text = input.value.trim();
  if (!text || busy) return;
  input.value = '';
  addMsg(text, 'user');

  // ถามเรื่องตัวตน -> ตอบทันที
  if (IDENTITY_RE.test(text)) {
    const answer = isThai(text) ? ANSWER_TH : ANSWER_EN;
    addMsg(answer, 'bot');
    history.push({ role: 'user', content: text }, { role: 'assistant', content: answer });
    return;
  }

  if (!modelReady) {
    addMsg('ยังไม่ได้โหลดโมเดล กดปุ่ม "โหลดโมเดล" ด้านบนก่อนนะครับ', 'bot');
    return;
  }

  busy = true; abortFlag = false;
  sendBtn.disabled = true; stopBtn.disabled = false;
  history.push({ role: 'user', content: text });
  while (history.length > 6) history.shift();     // กัน context เต็ม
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
    if (!reply) out.textContent = '❌ เกิดข้อผิดพลาด: ' + (e.message || e);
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
