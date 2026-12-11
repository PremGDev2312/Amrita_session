# ResearchPilot — AI Research Assistant (Faculty Workshop App & Notebooks)

A source-grounded scholarly discovery and synthesis web application built from the included UI/UX design pack, alongside the Faculty Development Workshop Jupyter notebooks.

## What's Included

- **`app.py` & `research_engine.py`** — Dual-mode Python server (local stdlib `ThreadingHTTPServer` or FastAPI ASGI for Vercel) with live Server-Sent Events (SSE) progress streaming, arXiv + Crossref + OpenAlex retrieval, Hugging Face/Zenodo/GitHub/Kaggle discovery, Groq LLM synthesis + Grounding Critic, Crossref DOI & title-similarity verification, and Markdown/CSV/BibTeX exports.
- **`public/`** — Responsive, accessible web UI implementing the `ResearchPilot` design system (`AI_Research_Assistant_UI_UX_Design/`), with browser-persisted run history (`localStorage`) for stateless serverless hosting.
- **`vercel.json`** — Vercel Fluid Compute configuration for `app.py` and `public/` CDN static assets.
- **`requirements.txt` & `requirements-notebook.txt`** — Slim web runtime dependencies in `requirements.txt`; add `requirements-notebook.txt` when running the Jupyter workshop notebook locally.
- **`AI_Research_Assistant_Faculty_Workshop.ipynb`** — Hands-on faculty workshop notebook (Windows, macOS, and Google Colab compatible).
- **`AI_Research_Assistant_UI_UX_Design/`** — Original UI/UX design specifications, tokens, wireframes, and static prototype.

---

## Running the Web Application

> **Security note:** Never paste your Groq API key into the browser. Put `GROQ_API_KEY=...` inside a local `.env` file (gitignored) or set it in your terminal before starting the server, or run in **API-only mode** without a key.

### macOS (Terminal)
```bash
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r requirements.txt

# Optional: enable AI synthesis (skip this line for API-only mode)
export GROQ_API_KEY="your_groq_api_key"

python3 app.py
```

### Windows (PowerShell)
```powershell
py -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt

# Optional: enable AI synthesis (skip this line for API-only mode)
$env:GROQ_API_KEY="your_groq_api_key"

py app.py
```
> *If PowerShell blocks script activation, run `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` first, or use Command Prompt below.*

### Windows (Command Prompt / `cmd.exe`)
```cmd
py -m venv .venv
.venv\Scripts\activate.bat
python -m pip install -r requirements.txt

:: Optional: enable AI synthesis (skip this line for API-only mode)
set GROQ_API_KEY=your_groq_api_key

py app.py
```

Then open **http://127.0.0.1:8000** in your browser.

---

## Deploying to Vercel

- Static assets in `public/` are served from the Vercel CDN, while `/api/*` routes run on `app.py` (FastAPI on Fluid Compute, configured via `vercel.json`).
- Set `GROQ_API_KEY` (and optionally `GROQ_MODEL`, `KAGGLE_USERNAME`, `KAGGLE_KEY`) in **Vercel Project Settings → Environment Variables**.
- Run history and Markdown/CSV/BibTeX exports persist in browser `localStorage` so saved runs remain accessible across stateless serverless instances.

---

## Research Integrity & Limitations

- Uses public metadata and available abstracts from arXiv and Crossref; does not bypass paywalls or guarantee full-text access.
- arXiv records are preprints and may not be peer reviewed.
- A Crossref DOI match checks metadata presence and title similarity only—not scientific validity.
- Suggested research questions are hypotheses for human investigation, not a systematic review.
