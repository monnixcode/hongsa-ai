import { Wllama } from 'https://cdn.jsdelivr.net/npm/@wllama/wllama@2.3.1/esm/index.js';

/* ================= Config ================= */
const BASE = 'https://cdn.jsdelivr.net/npm/@wllama/wllama@2.3.1/esm';
const WASM = {
  'single-thread/wllama.wasm': `${BASE}/single-thread/wllama.wasm`,
  'multi-thread/wllama.wasm': `${BASE}/multi-thread/wllama.wasm`,
};
const CONTEXT_SIZE = 2048;   // tokens; lower it if the browser runs out of memory
const MAX_NEW_TOKENS = 512;  // maximum length of one reply
const MAX_HISTORY = 6;       // number of recent messages kept in the prompt
const STOP_TOKENS = ['<|im_end|>', '<|eot_id|>', '<end_of_turn>', '<|endoftext|>', '</s>'];

/* ================= Identity ================= */
// Method 1: the system prompt tells the model who it is.
const SYSTEM_PROMPT =
  'You are MONNIX Ai, a helpful AI assistant. ' +
  'Your name is MONNIX Ai. If asked who you are, your name, or who made you, answer that you are MONNIX Ai. ' +
  'Never say you are Qwen, Llama, Gemma, ChatGPT or any other model, and never name a company that made you. ' +
  'Answer concisely and put code in markdown code blocks. ' +
  'Reply in the same language the user writes in.';

// Method 2: questions about identity are answered instantly, without the model.
// (The Thai patterns match the same questions asked in Thai.)
const IDENTITY_PATTERN = new RegExp([
  'who\\s+are\\s+you', 'who\\s+r\\s+u', 'what(\\s+is|\'s)?\\s+your\\s+name', 'what\\s+are\\s+you',
  'introduce\\s+yourself', 'who\\s+(made|created|built|trained|developed)\\s+you', 'which\\s+model\\s+are\\s+you',
  'are\\s+you\\s+(qwen|llama|chatgpt|gpt|claude|gemini|gemma)',
  'คุณ(เป็น)?ใคร', 'เธอ(เป็น|คือ)?ใคร', 'นาย(เป็น|คือ)?ใคร', 'แกเป็นใคร', 'คุณคือใคร', 'เป็นใคร',
  'ชื่ออะไร', 'คุณชื่อ', 'แนะนำตัว', 'ใครสร้าง(คุณ|เธอ|แก)?', 'ใครเป็นคนสร้าง', 'คุณคืออะไร', 'โมเดลอะไร',
].join('|'), 'i');
const IDENTITY_REPLY =
  "I'm MONNIX Ai — an AI assistant that runs right in your browser. Ask me anything!";
const NEED_MODEL_REPLY =
  'No model selected yet. Tap "Choose model file" above first.';

/* ================= DOM ================= */
const $ = (id) => document.getElementById(id);
const chat = $('chat'), input = $('input'), sendBtn = $('send'), stopBtn = $('stop');
const pickBtn = $('pick'), fileInput = $('file'), bar = $('bar'), statusEl = $('status');

const setStatus = (text) => { statusEl.textContent = text; };

// Show text, turning ```code``` blocks into <pre><code> (uses textContent, so it is XSS-safe).
function render(el, text) {
  el.textContent = '';
  text.split(/```/).forEach((part, i) => {
    if (i % 2 === 1) {
      const pre = document.createElement('pre');
      const code = document.createElement('code');
      code.textContent = part.replace(/^[a-zA-Z0-9+#-]*\n/, ''); // drop the language tag
      pre.appendChild(code);
      el.appendChild(pre);
    } else if (part) {
      el.appendChild(document.createTextNode(part));
    }
  });
}

function addMessage(text, role) {
  const div = document.createElement('div');
  div.className = 'msg ' + role;
  render(div, text);
  chat.appendChild(div);
  chat.scrollTop = chat.scrollHeight;
  return div;
}

/* ================= Model (local .gguf file) ================= */
let wllama = null;
let modelReady = false;
let busy = false;
let abortRequested = false;
const history = [];

async function loadFiles(fileList) {
  // Sort by name so split models (-00001-of-0000N.gguf) load in order.
  const files = [...fileList].sort((a, b) => a.name.localeCompare(b.name));
  if (!files.length) return;

  // Every GGUF file starts with the ASCII bytes "GGUF".
  for (const file of files) {
    if ((await file.slice(0, 4).text()) !== 'GGUF') {
      setStatus('❌ That is not a valid .gguf file');
      return;
    }
  }

  pickBtn.disabled = true;
  modelReady = false;
  bar.hidden = false;
  bar.removeAttribute('value'); // indeterminate progress bar

  const name = files.length === 1 ? files[0].name : `${files[0].name} (+${files.length - 1} more)`;
  const sizeMB = (files.reduce((sum, f) => sum + f.size, 0) / 1e6).toFixed(0);
  setStatus(`Loading model into memory: ${name} ...`);

  try {
    if (wllama) { try { await wllama.exit(); } catch (e) { /* ignore */ } }
    wllama = new Wllama(WASM);
    await wllama.loadModel(files, { n_ctx: CONTEXT_SIZE });
    history.length = 0;
    modelReady = true;
    setStatus(`✅ Ready — ${name} (${sizeMB} MB)`);
    input.focus();
  } catch (e) {
    console.error(e);
    wllama = null;
    setStatus(`❌ Failed to load: ${e.message || e} (try a smaller file, e.g. Q4_K_M)`);
  }

  bar.hidden = true;
  pickBtn.disabled = false;
}

pickBtn.onclick = () => fileInput.click();
fileInput.onchange = async () => {
  await loadFiles(fileInput.files);
  fileInput.value = '';
};

/* ================= Chat ================= */
// Prefer the chat template embedded in the model; fall back to ChatML (used by Qwen).
async function buildPrompt(messages) {
  if (typeof wllama.formatChat === 'function') {
    try {
      return await wllama.formatChat([{ role: 'system', content: SYSTEM_PROMPT }, ...messages], true);
    } catch (e) { /* template may not support a system role */ }
    try {
      const copy = messages.map((m) => ({ ...m }));
      copy[0].content = SYSTEM_PROMPT + '\n\n' + copy[0].content;
      return await wllama.formatChat(copy, true);
    } catch (e) { /* fall through to ChatML */ }
  }
  let prompt = `<|im_start|>system\n${SYSTEM_PROMPT}<|im_end|>\n`;
  for (const m of messages) prompt += `<|im_start|>${m.role}\n${m.content}<|im_end|>\n`;
  return prompt + '<|im_start|>assistant\n';
}

// Cut the reply at the earliest stop token, if any.
function cutAtStopToken(text) {
  let cut = -1;
  for (const token of STOP_TOKENS) {
    const i = text.indexOf(token);
    if (i !== -1 && (cut === -1 || i < cut)) cut = i;
  }
  return cut === -1 ? { text, stopped: false } : { text: text.slice(0, cut), stopped: true };
}

async function send() {
  const text = input.value.trim();
  if (!text || busy) return;
  input.value = '';
  addMessage(text, 'user');

  if (IDENTITY_PATTERN.test(text)) {
    addMessage(IDENTITY_REPLY, 'bot');
    return;
  }
  if (!modelReady) {
    addMessage(NEED_MODEL_REPLY, 'bot');
    return;
  }

  busy = true;
  abortRequested = false;
  sendBtn.disabled = true;
  stopBtn.disabled = false;

  history.push({ role: 'user', content: text });
  while (history.length > MAX_HISTORY) history.shift();
  while (history.length && history[0].role !== 'user') history.shift();

  const output = addMessage('...', 'bot');
  let reply = '';

  try {
    const prompt = await buildPrompt(history);
    await wllama.createCompletion(prompt, {
      nPredict: MAX_NEW_TOKENS,
      sampling: { temp: 0.3, top_k: 40, top_p: 0.9 },
      onNewToken: (token, piece, currentText, optionals) => {
        const result = cutAtStopToken(currentText);
        reply = result.text;
        render(output, reply);
        chat.scrollTop = chat.scrollHeight;
        if (result.stopped || abortRequested) optionals.abortSignal();
      },
    });
  } catch (e) {
    console.error(e);
    if (!reply) output.textContent = `❌ Error: ${e.message || e}`;
  }

  history.push({ role: 'assistant', content: reply || '(no response)' });
  busy = false;
  sendBtn.disabled = false;
  stopBtn.disabled = true;
  input.focus();
}

sendBtn.onclick = send;
stopBtn.onclick = () => { abortRequested = true; };
input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    send();
  }
});
