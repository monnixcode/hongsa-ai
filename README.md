# MONNIX Ai

**Run a local AI model entirely in your browser — no server, no API key, no data leaving your device.**

MONNIX Ai is a lightweight, static web app. You bring a `.gguf` model file (from your device or downloaded from Hugging Face), and the model runs locally in your browser through WebAssembly. Because the site is just HTML, CSS and JavaScript, it can be hosted for free on GitHub Pages.

---

## Features

- **100% client-side** — inference runs in the browser using [wllama](https://github.com/ngxson/wllama) (llama.cpp compiled to WebAssembly).
- **Bring your own model** — choose any `.gguf` file from your device.
- **Hugging Face shortcut** — one tap opens the Hugging Face GGUF model list so you can download a model and load it.
- **Private by design** — model files are read locally and are never uploaded anywhere.
- **Split-model support** — select several shards at once (`-00001-of-0000N.gguf`).
- **Chat template aware** — uses the chat template embedded in the model when available, with a ChatML fallback.
- **Streaming responses** with a Stop button and code-block rendering.
- **Mobile friendly** responsive layout.
- **Zero build step** — no bundler, no `npm install`.

## Quick start

### Use it online

1. Open the hosted site (see [Deploy to GitHub Pages](#deploy-to-github-pages)).
2. Tap **Find models on Hugging Face**, pick a model, open the **Files** tab and download a `.gguf` file.
3. Come back and tap **Choose model file (.gguf)**, then select the file you downloaded.
4. Wait for the status to show **Ready**, then start chatting.

### Run locally

The app uses ES modules, so it must be served over HTTP (opening `index.html` via `file://` will not work).

```bash
git clone https://github.com/<your-username>/monnix-ai.git
cd monnix-ai
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## Choosing a model

Smaller quantizations load faster and use less memory; larger ones are more accurate.

| Quantization | Typical size (1.5B model) | Notes |
| --- | --- | --- |
| Q2_K | ~0.75 GB | Smallest, noticeably lower quality |
| Q3_K_M | ~0.92 GB | Low memory, reduced quality |
| Q4_K_M | ~1.1 GB | **Recommended balance of speed and quality** |
| Q5_K_M | ~1.3 GB | Better quality, slower |
| Q8_0 | ~1.9 GB | Closest to full quality, heaviest |

Suggested starting point: [Qwen2.5-Coder-1.5B-Instruct-GGUF](https://huggingface.co/Qwen/Qwen2.5-Coder-1.5B-Instruct-GGUF/tree/main) (`Q4_K_M`).

> **Tip:** Phones and low-memory devices should stay under ~1.5 GB. If the page freezes or crashes, choose a smaller file or lower `CONTEXT_SIZE` in `app.js`.

## Project structure

```
.
├── index.html      # Page markup
├── style.css       # Styles (dark theme, responsive layout)
├── app.js          # Model loading, chat logic, identity handling
├── assets/
│   ├── logo.png    # Logo shown in the header
│   └── favicon.png # Browser tab icon
└── README.md
```

## Configuration

Settings live at the top of `app.js`:

| Constant | Default | Description |
| --- | --- | --- |
| `CONTEXT_SIZE` | `2048` | Context window in tokens. Lower it if the browser runs out of memory. |
| `MAX_NEW_TOKENS` | `512` | Maximum length of a single reply. |
| `MAX_HISTORY` | `6` | Number of recent messages kept in the prompt. |
| `SYSTEM_PROMPT` | MONNIX Ai persona | Instructions sent to the model on every request. |
| `STOP_TOKENS` | common end-of-turn tokens | Reply is cut at the first stop token found. |

### Custom identity

The assistant introduces itself as **MONNIX Ai** in two ways:

1. `SYSTEM_PROMPT` tells the model its name.
2. `IDENTITY_PATTERN` detects questions such as "who are you?" and answers instantly with `IDENTITY_REPLY`, so the answer is correct even with small models that ignore system prompts.

Edit either constant to rename or re-brand the assistant.

## Deploy to GitHub Pages

```bash
git init -b main
git add .
git commit -m "Initial commit"
gh repo create monnix-ai --public --source=. --remote=origin --push

# Enable GitHub Pages (main branch, root folder)
gh api -X POST repos/<your-username>/monnix-ai/pages \
  -f "source[branch]=main" -f "source[path]=/"
```

Your site will be available at `https://<your-username>.github.io/monnix-ai/` after a minute or two.

You can also enable Pages from the web UI: **Settings → Pages → Branch: `main` → Save**.

## How it works

1. The browser loads the wllama WebAssembly runtime from the jsDelivr CDN.
2. You select a `.gguf` file; the app checks for the `GGUF` magic bytes and passes the file(s) to `wllama.loadModel()`.
3. Your message is formatted with the model's chat template and sent to `createCompletion()`.
4. Tokens stream back into the page and are rendered as text and code blocks.

No request containing your prompts or your model leaves the browser. The only network requests are for the page assets and the wllama runtime from the CDN (plus whatever you download yourself from Hugging Face).

## Limitations

- **Speed:** GitHub Pages cannot send the cross-origin isolation headers needed for multi-threading, so wllama runs single-threaded. Expect a few tokens per second on phones.
- **Memory:** The whole model is loaded into browser memory. Large models can crash mobile browsers.
- **Model quality:** Small models (≤ 1.5B parameters) are best for short, focused tasks. Always review generated code before using it.
- **Chat history:** Only the most recent messages are kept, and history resets when you load a new model.
- **Browser support:** A recent Chrome, Edge, Firefox or Safari with WebAssembly support is required.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| "That is not a valid .gguf file" | The selected file is not GGUF. Download a file ending in `.gguf` (not `.safetensors` or `.bin`). |
| "Failed to load" / page crashes | The model is too large for your device. Try a smaller quantization such as Q4_K_M or Q3_K_M. |
| Blank page when opening `index.html` | Serve the folder over HTTP (`python3 -m http.server`) instead of opening it directly. |
| Replies are very slow | Use a smaller model or quantization; close other tabs. |
| Odd or repeated output | The model may use an unusual chat template. Try an `Instruct`/`Chat` variant of the model. |

## Credits & licenses

- [wllama](https://github.com/ngxson/wllama) — WebAssembly binding for llama.cpp (MIT)
- [llama.cpp](https://github.com/ggml-org/llama.cpp) — inference engine (MIT)
- Models are the property of their respective authors and are subject to their own licenses. For example, Qwen2.5-Coder is released under Apache-2.0. Always check the license on the model's Hugging Face page.
- The MONNIX Ai code in this repository is released under the **MIT License** (add a `LICENSE` file to your repository).

---

<p align="center">Made with ❤️ by <a href="https://github.com/monnixcode">monnixcode</a></p>
