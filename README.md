<div align="center">

<img src="assets/logo.png" alt="MONNIX Ai logo" width="120">

# MONNIX Ai

### Run a local AI model entirely in your browser

**No server. No API key. No data leaving your device.**

<br>

![License: MIT](https://img.shields.io/badge/License-MIT-f2e600?style=for-the-badge&labelColor=8f0000)
![100% Client-side](https://img.shields.io/badge/100%25-Client--side-e60000?style=for-the-badge)
![Privacy first](https://img.shields.io/badge/Privacy-First-2ea44f?style=for-the-badge)

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![WebAssembly](https://img.shields.io/badge/WebAssembly-654FF0?style=for-the-badge&logo=webassembly&logoColor=white)
![Hugging Face](https://img.shields.io/badge/Hugging_Face-FFD21E?style=for-the-badge&logo=huggingface&logoColor=black)
![GitHub Pages](https://img.shields.io/badge/GitHub_Pages-222222?style=for-the-badge&logo=githubpages&logoColor=white)

<br>

[✨ Features](#-features) ·
[🚀 Quick Start](#-quick-start) ·
[🧠 Choosing a Model](#-choosing-a-model) ·
[🔧 Configuration](#-configuration) ·
[🌐 Deployment](#-deployment) ·
[🩺 Troubleshooting](#-troubleshooting)

</div>

---

## 📖 Overview

**MONNIX Ai** is a lightweight, static web app that runs a large language model **directly inside your browser**. You bring a `.gguf` model file (from your own device or downloaded from Hugging Face), and inference happens locally through WebAssembly. There is no backend, no account and no build step, so the whole project can be hosted for free on GitHub Pages.

```mermaid
flowchart LR
    A["📂 .gguf model file<br/>(your device)"] --> B["🔍 GGUF check"]
    B --> C["🧠 wllama<br/>(llama.cpp → WebAssembly)"]
    D["💬 Your prompt"] --> E["📝 Chat template"]
    E --> C
    C --> F["⚡ Streaming reply"]
```

> [!NOTE]
> Your model file and your conversations never leave the browser. The only network requests are for the page assets and the wllama runtime from a CDN.

## ✨ Features

| | Feature | Description |
| :-: | --- | --- |
| 🔒 | **100% client-side** | Inference runs in your browser with [wllama](https://github.com/ngxson/wllama), a WebAssembly build of llama.cpp. |
| 📂 | **Bring your own model** | Pick any `.gguf` file straight from your device. |
| 🤗 | **Hugging Face shortcut** | One tap opens the GGUF model list so you can download a model and load it. |
| 🧩 | **Split-model support** | Select several shards at once (`-00001-of-0000N.gguf`). |
| 📝 | **Chat-template aware** | Uses the template embedded in the model, with a ChatML fallback. |
| ⚡ | **Streaming replies** | Live token streaming, a Stop button and code-block rendering. |
| 📱 | **Mobile friendly** | Responsive dark theme that works on phones and desktops. |
| 🪶 | **Zero build step** | Plain HTML, CSS and JavaScript — no bundler, no `npm install`. |

## 🚀 Quick Start

### Use it online

1. Open the hosted site (see [Deployment](#-deployment)).
2. Tap **🤗 Find models on Hugging Face**, pick a model, open the **Files** tab and download a `.gguf` file.
3. Come back and tap **📂 Choose model file (.gguf)**, then select the file you downloaded.
4. Wait for the status to show **✅ Ready**, then start chatting.

### Run locally

The app uses ES modules, so it must be served over HTTP.

```bash
git clone https://github.com/<your-username>/monnix-ai.git
cd monnix-ai
python3 -m http.server 8000
```

Then open **<http://localhost:8000>**.

> [!WARNING]
> Opening `index.html` directly via `file://` will not work because browsers block ES modules from the local file system.

## 🧠 Choosing a Model

Smaller quantizations load faster and use less memory. Larger ones are more accurate.

| Quantization | Size (1.5B model) | Speed | Quality | Verdict |
| --- | :-: | :-: | :-: | --- |
| `Q2_K` | ~0.75 GB | 🟢🟢🟢 | 🔴 | Smallest, noticeably degraded |
| `Q3_K_M` | ~0.92 GB | 🟢🟢🟢 | 🟠 | Low memory, reduced quality |
| `Q4_K_M` | ~1.1 GB | 🟢🟢 | 🟢 | ⭐ **Recommended balance** |
| `Q5_K_M` | ~1.3 GB | 🟢 | 🟢🟢 | Better quality, slower |
| `Q8_0` | ~1.9 GB | 🟠 | 🟢🟢🟢 | Closest to full quality, heaviest |

**Suggested starting point:** [Qwen2.5-Coder-1.5B-Instruct-GGUF](https://huggingface.co/Qwen/Qwen2.5-Coder-1.5B-Instruct-GGUF/tree/main) (`Q4_K_M`).

> [!TIP]
> Phones and low-memory devices should stay under ~1.5 GB. If the page freezes or crashes, pick a smaller file or lower `CONTEXT_SIZE` in `app.js`.

## 📦 Project Structure

```text
.
├── index.html        # Page markup
├── style.css         # Dark theme and responsive layout
├── app.js            # Model loading, chat logic, identity handling
├── assets/
│   ├── logo.png      # Header logo
│   └── favicon.png   # Browser tab icon
└── README.md
```

## 🔧 Configuration

All settings live at the top of `app.js`.

| Constant | Default | Description |
| --- | :-: | --- |
| `CONTEXT_SIZE` | `2048` | Context window in tokens. Lower it if the browser runs out of memory. |
| `MAX_NEW_TOKENS` | `512` | Maximum length of a single reply. |
| `MAX_HISTORY` | `6` | Number of recent messages kept in the prompt. |
| `SYSTEM_PROMPT` | MONNIX Ai persona | Instructions sent to the model on every request. |
| `STOP_TOKENS` | end-of-turn tokens | The reply is cut at the first stop token found. |

<details>
<summary><b>🎭 Customizing the assistant's identity</b></summary>

<br>

The assistant introduces itself as **MONNIX Ai** in two complementary ways:

1. **`SYSTEM_PROMPT`** tells the model its name.
2. **`IDENTITY_PATTERN`** detects questions such as *"who are you?"* and answers instantly with `IDENTITY_REPLY`, so the answer is correct even when a small model ignores its system prompt.

Edit either constant to rename or re-brand the assistant.

</details>

## 🌐 Deployment

Deploy to **GitHub Pages** in a few commands:

```bash
git init -b main
git add .
git commit -m "Initial commit"
gh repo create monnix-ai --public --source=. --remote=origin --push

# Enable GitHub Pages (main branch, root folder)
gh api -X POST repos/<your-username>/monnix-ai/pages \
  -f "source[branch]=main" -f "source[path]=/"
```

Your site goes live at `https://<your-username>.github.io/monnix-ai/` after a minute or two.

> [!NOTE]
> Prefer the web UI? Go to **Settings → Pages → Branch: `main` → Save**.

## 🔬 How It Works

1. 🌍 The browser loads the **wllama** WebAssembly runtime from the jsDelivr CDN.
2. 📂 You select a `.gguf` file. The app checks for the `GGUF` magic bytes and passes the file(s) to `wllama.loadModel()`.
3. 📝 Each message is formatted with the model's chat template and sent to `createCompletion()`.
4. ⚡ Tokens stream back into the page and are rendered as text and code blocks.

## 🚧 Limitations

- 🐢 **Speed:** GitHub Pages cannot send the cross-origin isolation headers needed for multi-threading, so wllama runs single-threaded. Expect a few tokens per second on phones.
- 💾 **Memory:** The whole model is loaded into browser memory. Large models can crash mobile browsers.
- 🎯 **Model quality:** Small models (≤ 1.5B parameters) suit short, focused tasks. Always review generated code before using it.
- 🕘 **Chat history:** Only recent messages are kept, and history resets when a new model is loaded.
- 🌍 **Browser support:** A recent Chrome, Edge, Firefox or Safari with WebAssembly support.

## 🩺 Troubleshooting

<details>
<summary><b>❌ "That is not a valid .gguf file"</b></summary>

<br>

The selected file is not in GGUF format. Download a file that ends in `.gguf` (not `.safetensors` or `.bin`).

</details>

<details>
<summary><b>💥 "Failed to load" or the page crashes</b></summary>

<br>

The model is too large for your device. Try a smaller quantization such as `Q4_K_M` or `Q3_K_M`, or lower `CONTEXT_SIZE`.

</details>

<details>
<summary><b>⬜ Blank page when opening <code>index.html</code></b></summary>

<br>

Serve the folder over HTTP (`python3 -m http.server`) instead of opening the file directly.

</details>

<details>
<summary><b>🐌 Replies are very slow</b></summary>

<br>

Use a smaller model or quantization and close other browser tabs.

</details>

<details>
<summary><b>🔁 Odd or repeated output</b></summary>

<br>

The model may use an unusual chat template. Try an `Instruct` or `Chat` variant of the model.

</details>

## 🙏 Credits and Licenses

| Project | Role | License |
| --- | --- | --- |
| [wllama](https://github.com/ngxson/wllama) | WebAssembly binding for llama.cpp | MIT |
| [llama.cpp](https://github.com/ggml-org/llama.cpp) | Inference engine | MIT |
| [Hugging Face](https://huggingface.co) | Model hosting | — |

Models are the property of their respective authors and are subject to their own licenses (for example, Qwen2.5-Coder is released under Apache-2.0). Always check the license on the model's Hugging Face page.

The MONNIX Ai code in this repository is released under the **MIT License**. Add a `LICENSE` file to your repository.

---

<div align="center">

**Made with ❤️ by [monnixcode](https://github.com/monnixcode)**

[⬆ Back to top](#monnix-ai)

</div>
