"""Local web server for ResearchPilot — AI Research Assistant."""

from __future__ import annotations

import csv
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import io
import json
import mimetypes
import os
from pathlib import Path
import queue
import re
import threading
from typing import Any
from urllib.parse import parse_qs, urlparse

from research_engine import execute_research_run, get_llm_status

BASE_DIR = Path(__file__).resolve().parent
PUBLIC_DIR = BASE_DIR / "public"
STATIC_DIR = PUBLIC_DIR if PUBLIC_DIR.is_dir() else (BASE_DIR / "static")
IS_VERCEL = bool(os.environ.get("VERCEL") or os.environ.get("VERCEL_ENV"))
RUNS_DIR = Path("/tmp/researchpilot_runs") if IS_VERCEL else (BASE_DIR / "runs")
try:
    RUNS_DIR.mkdir(parents=True, exist_ok=True)
except OSError:
    RUNS_DIR = Path("/tmp/researchpilot_runs")
    RUNS_DIR.mkdir(parents=True, exist_ok=True)

_RUNS_LOCK = threading.Lock()
_RUNS: dict[str, dict[str, Any]] = {}


def _load_existing_runs() -> None:
    for path in sorted(RUNS_DIR.glob("*.json")):
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
            if isinstance(data, dict) and data.get("run_id"):
                _RUNS[data["run_id"]] = data
        except Exception:
            continue


def _save_run(run: dict[str, Any]) -> None:
    run_id = run["run_id"]
    with _RUNS_LOCK:
        _RUNS[run_id] = run
        (RUNS_DIR / f"{run_id}.json").write_text(
            json.dumps(run, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )


def _list_runs_summary() -> list[dict[str, Any]]:
    with _RUNS_LOCK:
        items = list(_RUNS.values())
    items.sort(key=lambda r: r.get("created_at", ""), reverse=True)
    return [
        {
            "run_id": r["run_id"],
            "topic": r["topic"],
            "created_at": r["created_at"],
            "status": r["status"],
            "ai_enabled": r["ai_enabled"],
            "metrics": r["metrics"],
            "sources_queried": r["sources_queried"],
        }
        for r in items
    ]


def _get_run(run_id: str) -> dict[str, Any] | None:
    if not re.fullmatch(r"[a-zA-Z0-9_-]{4,32}", run_id):
        return None
    with _RUNS_LOCK:
        return _RUNS.get(run_id)


def _delete_run(run_id: str) -> bool:
    if not re.fullmatch(r"[a-zA-Z0-9_-]{4,32}", run_id):
        return False
    with _RUNS_LOCK:
        existed = run_id in _RUNS
        _RUNS.pop(run_id, None)
        path = RUNS_DIR / f"{run_id}.json"
        if path.exists():
            path.unlink()
            existed = True
    return existed


def _bib_escape(value: str) -> str:
    return str(value or "").replace("{", "\\{").replace("}", "\\}")


def _format_bibtex(run: dict[str, Any]) -> bytes:
    entries: list[str] = []
    for p in run.get("papers", []):
        authors = p.get("authors") or ["Unknown"]
        first_last = re.sub(r"[^a-zA-Z0-9]", "", authors[0].split()[-1].lower()) or "paper"
        year = re.sub(r"[^0-9]", "", str(p.get("year") or "")) or "nd"
        cite_key = f"{first_last}{year}_{p.get('id', 0)}"
        entry_type = "misc" if p.get("is_preprint") else "article"
        fields = [
            f"  title = {{{_bib_escape(p.get('title', ''))}}}",
            f"  author = {{{_bib_escape(' and '.join(authors))}}}",
            f"  year = {{{_bib_escape(str(p.get('year', '')))}}}",
        ]
        if p.get("venue") and not p.get("is_preprint"):
            fields.append(f"  journal = {{{_bib_escape(p['venue'])}}}")
        if p.get("doi"):
            fields.append(f"  doi = {{{_bib_escape(p['doi'])}}}")
        if p.get("url"):
            fields.append(f"  url = {{{_bib_escape(p['url'])}}}")
        if p.get("is_preprint"):
            fields.append("  note = {arXiv preprint}")
        entries.append(f"@{entry_type}{{{cite_key},\n" + ",\n".join(fields) + "\n}")
    return ("\n\n".join(entries) + "\n").encode("utf-8")


def _format_csv(run: dict[str, Any]) -> bytes:
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow([
        "Evidence ID",
        "Title",
        "Year",
        "Venue",
        "Citations",
        "Authors",
        "Source",
        "Preprint",
        "DOI",
        "Abstract available",
        "URL",
        "Open PDF",
    ])
    for p in run.get("papers", []):
        writer.writerow([
            p.get("id", ""),
            p.get("title", ""),
            p.get("year", ""),
            p.get("venue", ""),
            p.get("cited_by_count") if p.get("cited_by_count") is not None else "",
            "; ".join(p.get("authors", [])),
            p.get("source", ""),
            "Yes" if p.get("is_preprint") else "No",
            p.get("doi") or "",
            "Yes" if p.get("abstract_available") else "No",
            p.get("url", ""),
            p.get("open_pdf") or "",
        ])
    return buf.getvalue().encode("utf-8")


def _build_export_payload(run: dict[str, Any], fmt: str) -> tuple[bytes, str, str] | None:
    run_id = run["run_id"]
    if fmt == "markdown":
        return (
            run.get("research_brief", "").encode("utf-8"),
            "text/markdown; charset=utf-8",
            f"research_brief_{run_id}.md",
        )
    if fmt == "csv":
        return (_format_csv(run), "text/csv; charset=utf-8", f"research_sources_{run_id}.csv")
    if fmt == "bibtex":
        return (_format_bibtex(run), "application/x-bibtex; charset=utf-8", f"research_sources_{run_id}.bib")
    return None


class ResearchPilotHandler(SimpleHTTPRequestHandler):
    """Serve static assets and JSON/SSE API endpoints."""

    def log_message(self, format: str, *args: Any) -> None:
        # Keep console output clean and readable during live workshops.
        pass

    def _send_json(self, payload: Any, status: int = HTTPStatus.OK) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _send_download(self, data: bytes, content_type: str, filename: str) -> None:
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Disposition", f'attachment; filename="{filename}"')
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path

        if path == "/api/health":
            self._send_json({"ok": True, **get_llm_status()})
            return

        if path == "/api/runs":
            self._send_json({"runs": _list_runs_summary()})
            return

        if path == "/api/runs/stream":
            self._handle_sse_run(parsed.query)
            return

        m_export = re.fullmatch(r"/api/runs/([a-zA-Z0-9_-]+)/export/(markdown|csv|bibtex)", path)
        if m_export:
            run_id, fmt = m_export.groups()
            run = _get_run(run_id)
            if not run:
                self._send_json({"error": "Run not found."}, HTTPStatus.NOT_FOUND)
                return
            exported = _build_export_payload(run, fmt)
            if exported:
                data, ctype, fname = exported
                self._send_download(data, ctype, fname)
            return

        m_run = re.fullmatch(r"/api/runs/([a-zA-Z0-9_-]+)", path)
        if m_run:
            run = _get_run(m_run.group(1))
            if not run:
                self._send_json({"error": "Run not found."}, HTTPStatus.NOT_FOUND)
                return
            self._send_json({"run": run})
            return

        self._serve_static(path)

    def do_DELETE(self) -> None:
        parsed = urlparse(self.path)
        m_run = re.fullmatch(r"/api/runs/([a-zA-Z0-9_-]+)", parsed.path)
        if not m_run:
            self._send_json({"error": "Not found."}, HTTPStatus.NOT_FOUND)
            return
        deleted = _delete_run(m_run.group(1))
        if not deleted:
            self._send_json({"error": "Run not found."}, HTTPStatus.NOT_FOUND)
            return
        self._send_json({"ok": True})

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        if parsed.path != "/api/runs":
            self._send_json({"error": "Not found."}, HTTPStatus.NOT_FOUND)
            return

        try:
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(min(length, 32_768))
            payload = json.loads(raw.decode("utf-8") or "{}")
        except Exception:
            self._send_json({"error": "Invalid JSON body."}, HTTPStatus.BAD_REQUEST)
            return

        topic = str(payload.get("topic", "")).strip()
        if not topic:
            self._send_json({"error": "Enter a research topic to continue."}, HTTPStatus.BAD_REQUEST)
            return

        sources = payload.get("sources") or ["arxiv", "crossref", "openalex"]
        per_source = int(payload.get("per_source", 4))
        enable_ai = bool(payload.get("enable_ai", True))
        enable_resources = bool(payload.get("enable_resources", True))

        run = execute_research_run(
            topic=topic,
            sources=sources,
            per_source=per_source,
            enable_ai=enable_ai,
            enable_resources=enable_resources,
        )
        _save_run(run)
        self._send_json({"run": run}, HTTPStatus.CREATED)

    def _handle_sse_run(self, query_string: str) -> None:
        qs = parse_qs(query_string)
        topic = (qs.get("topic", [""])[0]).strip()
        if not topic:
            self._send_json({"error": "Enter a research topic to continue."}, HTTPStatus.BAD_REQUEST)
            return

        raw_sources = qs.get("sources", ["arxiv,crossref,openalex"])[0]
        sources = [s.strip() for s in raw_sources.split(",") if s.strip()]
        try:
            per_source = int(qs.get("per_source", ["4"])[0])
        except ValueError:
            per_source = 4
        enable_ai = qs.get("enable_ai", ["true"])[0].lower() != "false"
        enable_resources = qs.get("enable_resources", ["true"])[0].lower() != "false"

        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", "text/event-stream; charset=utf-8")
        self.send_header("Cache-Control", "no-cache")
        self.send_header("Connection", "close")
        self.end_headers()
        self.close_connection = True

        event_queue: queue.Queue[dict[str, Any] | None] = queue.Queue()

        def worker() -> None:
            try:
                run = execute_research_run(
                    topic=topic,
                    sources=sources,
                    per_source=per_source,
                    enable_ai=enable_ai,
                    enable_resources=enable_resources,
                    emit=event_queue.put,
                )
                _save_run(run)
            except Exception as exc:
                event_queue.put({"type": "error", "message": f"{type(exc).__name__}: {exc}"})
            finally:
                event_queue.put(None)

        threading.Thread(target=worker, daemon=True).start()

        try:
            while True:
                evt = event_queue.get()
                if evt is None:
                    break
                data = f"data: {json.dumps(evt, ensure_ascii=False)}\n\n".encode("utf-8")
                self.wfile.write(data)
                self.wfile.flush()
        except (BrokenPipeError, ConnectionResetError):
            return

    def _serve_static(self, req_path: str) -> None:
        rel = "index.html" if req_path in ("/", "") else req_path.lstrip("/")
        candidate = (STATIC_DIR / rel).resolve()
        if not str(candidate).startswith(str(STATIC_DIR.resolve())) or not candidate.is_file():
            # SPA fallback for clean paths
            candidate = STATIC_DIR / "index.html"
        content_type, _ = mimetypes.guess_type(str(candidate))
        data = candidate.read_bytes()
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", f"{content_type or 'application/octet-stream'}; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)


def _build_fastapi_app() -> Any:
    """Create the ASGI FastAPI app used on Vercel while keeping local stdlib HTTP fallback."""
    try:
        from fastapi import FastAPI, HTTPException, Query, Request
        from fastapi.responses import FileResponse, JSONResponse, Response, StreamingResponse
    except ImportError:
        return None

    _load_existing_runs()
    api = FastAPI(title="ResearchPilot API")

    @api.get("/api/health")
    def health() -> dict[str, Any]:
        return {"ok": True, **get_llm_status()}

    @api.get("/api/runs")
    def list_runs() -> dict[str, Any]:
        return {"runs": _list_runs_summary()}

    @api.post("/api/runs", status_code=HTTPStatus.CREATED)
    async def create_run(request: Request) -> dict[str, Any]:
        try:
            payload = await request.json()
        except Exception as exc:
            raise HTTPException(status_code=400, detail="Invalid JSON body.") from exc

        topic = str(payload.get("topic", "")).strip()
        if not topic:
            raise HTTPException(status_code=400, detail="Enter a research topic to continue.")

        sources = payload.get("sources") or ["arxiv", "crossref", "openalex"]
        per_source = int(payload.get("per_source", 4))
        enable_ai = bool(payload.get("enable_ai", True))
        enable_resources = bool(payload.get("enable_resources", True))

        run = execute_research_run(
            topic=topic,
            sources=sources,
            per_source=per_source,
            enable_ai=enable_ai,
            enable_resources=enable_resources,
        )
        _save_run(run)
        return {"run": run}

    @api.get("/api/runs/stream")
    def stream_run(
        topic: str = Query(default=""),
        sources: str = Query(default="arxiv,crossref,openalex"),
        per_source: int = Query(default=4),
        enable_ai: str = Query(default="true"),
        enable_resources: str = Query(default="true"),
    ) -> Any:
        clean_topic = topic.strip()
        if not clean_topic:
            return JSONResponse({"error": "Enter a research topic to continue."}, status_code=400)

        source_list = [s.strip() for s in sources.split(",") if s.strip()] or ["arxiv", "crossref", "openalex"]
        ai_flag = enable_ai.lower() != "false"
        res_flag = enable_resources.lower() != "false"
        event_queue: queue.Queue[dict[str, Any] | None] = queue.Queue()

        def worker() -> None:
            try:
                run = execute_research_run(
                    topic=clean_topic,
                    sources=source_list,
                    per_source=per_source,
                    enable_ai=ai_flag,
                    enable_resources=res_flag,
                    emit=event_queue.put,
                )
                _save_run(run)
            except Exception as exc:
                event_queue.put({"type": "error", "message": f"{type(exc).__name__}: {exc}"})
            finally:
                event_queue.put(None)

        threading.Thread(target=worker, daemon=True).start()

        def event_stream():
            while True:
                try:
                    evt = event_queue.get(timeout=15)
                except queue.Empty:
                    yield ": keepalive\n\n"
                    continue
                if evt is None:
                    break
                yield f"data: {json.dumps(evt, ensure_ascii=False)}\n\n"

        return StreamingResponse(
            event_stream(),
            media_type="text/event-stream; charset=utf-8",
            headers={
                "Cache-Control": "no-cache, no-transform",
                "X-Accel-Buffering": "no",
            },
        )

    @api.get("/api/runs/{run_id}")
    def fetch_run(run_id: str) -> dict[str, Any]:
        run = _get_run(run_id)
        if not run:
            raise HTTPException(status_code=404, detail="Run not found.")
        return {"run": run}

    @api.delete("/api/runs/{run_id}")
    def remove_run(run_id: str) -> dict[str, bool]:
        if not _delete_run(run_id):
            raise HTTPException(status_code=404, detail="Run not found.")
        return {"ok": True}

    @api.get("/api/runs/{run_id}/export/{fmt}")
    def export_run(run_id: str, fmt: str) -> Response:
        run = _get_run(run_id)
        if not run:
            raise HTTPException(status_code=404, detail="Run not found.")
        exported = _build_export_payload(run, fmt)
        if not exported:
            raise HTTPException(status_code=404, detail="Unsupported export format.")
        data, ctype, fname = exported
        return Response(
            content=data,
            media_type=ctype,
            headers={"Content-Disposition": f'attachment; filename="{fname}"'},
        )

    @api.get("/")
    def fallback_root() -> Any:
        idx = STATIC_DIR / "index.html"
        if idx.is_file():
            return FileResponse(idx)
        return {"ok": True, "service": "ResearchPilot API"}

    return api


app = _build_fastapi_app()


def main() -> None:
    _load_existing_runs()
    host = os.environ.get("HOST", "127.0.0.1")
    port = int(os.environ.get("PORT", "8000"))
    server = ThreadingHTTPServer((host, port), ResearchPilotHandler)
    status = get_llm_status()
    mode = f"AI enabled ({status['model_id']})" if status["llm_configured"] else "API-only mode (no GROQ_API_KEY set)"
    print(f"ResearchPilot running at http://{host}:{port} | {mode}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down ResearchPilot.")
        server.server_close()


if __name__ == "__main__":
    main()
