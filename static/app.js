const state = {
  llmConfigured: false,
  modelId: "openai/gpt-oss-20b",
  activeRun: null,
  activePaperFilter: "all",
  inspectedIndex: -1,
  isRunning: false,
  eventSource: null,
};

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

const els = {
  colorMeta: document.querySelector('meta[name="color-scheme"]'),
  themeToggleBtn: document.getElementById("themeToggleBtn"),
  themeToggleLabel: document.getElementById("themeToggleLabel"),
  navLinks: document.querySelectorAll(".nav-link"),
  viewPanels: document.querySelectorAll("[data-view-panel]"),
  runsCountBadge: document.getElementById("runsCountBadge"),
  serverStatusPill: document.getElementById("serverStatusPill"),
  serverStatusText: document.getElementById("serverStatusText"),
  liveAnnouncer: document.getElementById("liveAnnouncer"),
  toastRegion: document.getElementById("toastRegion"),

  form: document.getElementById("researchForm"),
  topicInput: document.getElementById("topicInput"),
  topicError: document.getElementById("topicError"),
  exampleChips: document.querySelectorAll("[data-example]"),
  settingsToggle: document.getElementById("settingsToggle"),
  settingsPanel: document.getElementById("settingsPanel"),
  srcArxiv: document.getElementById("srcArxiv"),
  srcCrossref: document.getElementById("srcCrossref"),
  perSourceSelect: document.getElementById("perSourceSelect"),
  enableAiCheckbox: document.getElementById("enableAiCheckbox"),
  aiModeNote: document.getElementById("aiModeNote"),
  runSubmitBtn: document.getElementById("runSubmitBtn"),
  runSubmitLabel: document.getElementById("runSubmitLabel"),

  progressCard: document.getElementById("progressCard"),
  progressStatusBadge: document.getElementById("progressStatusBadge"),
  progressSummaryLine: document.getElementById("progressSummaryLine"),
  stepperItems: document.querySelectorAll(".stepper-item"),

  emptyResultsState: document.getElementById("emptyResultsState"),
  resultsSection: document.getElementById("resultsSection"),
  resultStatusBadge: document.getElementById("resultStatusBadge"),
  resultTimestamp: document.getElementById("resultTimestamp"),
  resultModelBadge: document.getElementById("resultModelBadge"),
  resultTopicHeading: document.getElementById("resultTopicHeading"),
  runWarningsContainer: document.getElementById("runWarningsContainer"),

  exportMdBtn: document.getElementById("exportMdBtn"),
  exportCsvBtn: document.getElementById("exportCsvBtn"),
  exportBibBtn: document.getElementById("exportBibBtn"),
  copySummaryBtn: document.getElementById("copySummaryBtn"),

  metricRecords: document.getElementById("metricRecords"),
  metricAbstracts: document.getElementById("metricAbstracts"),
  metricSources: document.getElementById("metricSources"),
  metricSourcesNames: document.getElementById("metricSourcesNames"),
  metricDois: document.getElementById("metricDois"),
  metricRoundsNote: document.getElementById("metricRoundsNote"),

  tabs: [...document.querySelectorAll('[role="tab"]')],
  tabPanels: [...document.querySelectorAll('[role="tabpanel"]')],

  criticStatusChip: document.getElementById("criticStatusChip"),
  renderedBrief: document.getElementById("renderedBrief"),
  themeSignalsChart: document.getElementById("themeSignalsChart"),
  yearTimelineChart: document.getElementById("yearTimelineChart"),
  limitationsList: document.getElementById("limitationsList"),

  filterPills: document.querySelectorAll("[data-paper-filter]"),
  paperSearchInput: document.getElementById("paperSearchInput"),
  papersMatchCount: document.getElementById("papersMatchCount"),
  papersTable: document.getElementById("papersTable"),
  papersTableBody: document.getElementById("papersTableBody"),
  papersTableStatus: document.getElementById("papersTableStatus"),
  papersEmptyFilterMsg: document.getElementById("papersEmptyFilterMsg"),

  synthesisContent: document.getElementById("synthesisContent"),
  questionsContent: document.getElementById("questionsContent"),

  doisTable: document.getElementById("doisTable"),
  doisTableBody: document.getElementById("doisTableBody"),
  doisTableStatus: document.getElementById("doisTableStatus"),

  traceList: document.getElementById("traceList"),
  runsHistoryContainer: document.getElementById("runsHistoryContainer"),

  inspectorDialog: document.getElementById("paperInspector"),
  inspectorBadges: document.getElementById("inspectorBadges"),
  inspectorTitle: document.getElementById("inspectorTitle"),
  inspectorAuthors: document.getElementById("inspectorAuthors"),
  inspectorDoiBox: document.getElementById("inspectorDoiBox"),
  inspectorAbstract: document.getElementById("inspectorAbstract"),
  inspectorActions: document.getElementById("inspectorActions"),
  inspectorCloseBtn: document.getElementById("inspectorCloseBtn"),
  inspectorPrevBtn: document.getElementById("inspectorPrevBtn"),
  inspectorNextBtn: document.getElementById("inspectorNextBtn"),
};

function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function announce(message) {
  els.liveAnnouncer.textContent = message;
}

function showToast(message) {
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = message;
  els.toastRegion.appendChild(el);
  setTimeout(() => el.remove(), 2400);
}

async function copyText(text, successMsg) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    showToast(successMsg);
    announce(successMsg);
  } catch {
    showToast("Clipboard unavailable in this browser.");
  }
}

function formatDate(iso) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

/* Color scheme toggle (system-aware two-state toggle) */
const darkMedia = window.matchMedia("(prefers-color-scheme: dark)");

function getSystemScheme() {
  return darkMedia.matches ? "dark" : "light";
}

function getEffectiveScheme() {
  const content = els.colorMeta.getAttribute("content");
  if (content === "light" || content === "dark") return content;
  return getSystemScheme();
}

function syncThemeLabel() {
  const next = getEffectiveScheme() === "dark" ? "light" : "dark";
  const label = `Switch to ${next} theme`;
  els.themeToggleBtn.setAttribute("aria-label", label);
  els.themeToggleLabel.textContent = label;
}

els.themeToggleBtn.addEventListener("click", () => {
  const target = getEffectiveScheme() === "dark" ? "light" : "dark";
  const system = getSystemScheme();
  try {
    if (target === system) {
      localStorage.removeItem("color-scheme");
    } else {
      localStorage.setItem("color-scheme", target);
    }
  } catch {}
  els.colorMeta.setAttribute("content", target === system ? "light dark" : target);
  syncThemeLabel();
});

window.addEventListener("storage", (e) => {
  if (e.key === "color-scheme") {
    const val = e.newValue === "light" || e.newValue === "dark" ? e.newValue : "light dark";
    els.colorMeta.setAttribute("content", val);
    syncThemeLabel();
  }
});

darkMedia.addEventListener("change", syncThemeLabel);
syncThemeLabel();

/* Navigation between views */
function switchView(viewName) {
  els.viewPanels.forEach((panel) => {
    panel.hidden = panel.dataset.viewPanel !== viewName;
  });
  els.navLinks.forEach((btn) => {
    if (btn.dataset.view === viewName) {
      btn.setAttribute("aria-current", "page");
    } else {
      btn.removeAttribute("aria-current");
    }
  });
  const titles = {
    workspace: "Workspace | ResearchPilot — AI Research Assistant",
    runs: "Research runs | ResearchPilot — AI Research Assistant",
    methodology: "Methodology | ResearchPilot — AI Research Assistant",
  };
  document.title = titles[viewName] || titles.workspace;
  if (viewName === "runs") {
    loadRunHistory();
  }
}

els.navLinks.forEach((btn) => {
  btn.addEventListener("click", () => switchView(btn.dataset.view));
});

/* Settings & Composer controls */
function updateSettingsSummary() {
  if (!state.isRunning) {
    els.runSubmitLabel.textContent =
      els.enableAiCheckbox.checked && state.llmConfigured
        ? "Generate research brief"
        : "Search papers without AI synthesis";
  }
}

els.settingsToggle.addEventListener("click", () => {
  const expanded = els.settingsToggle.getAttribute("aria-expanded") === "true";
  els.settingsToggle.setAttribute("aria-expanded", String(!expanded));
  els.settingsPanel.hidden = expanded;
});

[els.srcArxiv, els.srcCrossref, els.perSourceSelect, els.enableAiCheckbox].forEach((el) => {
  el.addEventListener("change", updateSettingsSummary);
});

els.exampleChips.forEach((chip) => {
  chip.addEventListener("click", () => {
    els.topicInput.value = chip.dataset.example;
    clearTopicError();
    els.topicInput.focus();
  });
});

els.topicInput.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
    e.preventDefault();
    els.form.requestSubmit();
  }
});

function showTopicError(message) {
  els.topicError.textContent = message;
  els.topicError.hidden = false;
  els.topicInput.setAttribute("aria-invalid", "true");
}

function clearTopicError() {
  els.topicError.hidden = true;
  els.topicInput.removeAttribute("aria-invalid");
}

els.topicInput.addEventListener("input", () => {
  if (els.topicInput.value.trim()) clearTopicError();
});

/* Accessible Tabs */
function selectTab(targetName, shouldFocusTab = false) {
  let selectedTab = null;
  els.tabs.forEach((tab) => {
    const active = tab.dataset.tabTarget === targetName;
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
    tab.toggleAttribute("focusgroupstart", active);
    if (active) selectedTab = tab;
  });

  els.tabPanels.forEach((panel) => {
    const match = panel.id === `panel-${targetName}`;
    panel.hidden = !match;
    if (match) {
      if (!panel.querySelector("a, button, input, select, summary")) {
        panel.tabIndex = 0;
      }
    } else {
      panel.removeAttribute("tabindex");
    }
  });

  if (selectedTab) {
    selectedTab.scrollIntoView({ block: "nearest", inline: "nearest" });
    if (shouldFocusTab) selectedTab.focus();
  }
}

els.tabs.forEach((tab, index) => {
  tab.addEventListener("click", () => selectTab(tab.dataset.tabTarget));
  tab.addEventListener("keydown", (e) => {
    if (Object.hasOwn(HTMLElement.prototype, "focusGroup")) return;
    let nextIdx = null;
    if (e.key === "ArrowRight") nextIdx = (index + 1) % els.tabs.length;
    else if (e.key === "ArrowLeft") nextIdx = (index - 1 + els.tabs.length) % els.tabs.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = els.tabs.length - 1;
    if (nextIdx !== null) {
      e.preventDefault();
      selectTab(els.tabs[nextIdx].dataset.tabTarget, true);
    }
  });
});

/* Safe text & citation rendering */
function linkCitations(escapedHtml) {
  return escapedHtml.replace(/\[(\d+)\]/g, (_, num) => {
    return `<button type="button" class="cite-chip" data-cite-id="${num}" aria-label="Inspect paper ${num}">[${num}]</button>`;
  });
}

function renderMarkdownSafe(markdownText) {
  const lines = String(markdownText || "").split(/\r?\n/);
  const out = [];
  let inList = false;

  const closeList = () => {
    if (inList) {
      out.push("</ul>");
      inList = false;
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      closeList();
      continue;
    }
    let escaped = escapeHtml(line);
    escaped = escaped.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    escaped = escaped.replace(
      /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
    );
    escaped = escaped.replace(
      /(^|[\s(>])(https?:\/\/[^\s<)]+?)([.,;:)]*)(?=\s|$|<)/g,
      '$1<a href="$2" target="_blank" rel="noopener noreferrer">$2</a>$3'
    );
    escaped = linkCitations(escaped);

    if (line.startsWith("### ")) {
      closeList();
      out.push(`<h3>${escaped.slice(4)}</h3>`);
    } else if (line.startsWith("## ")) {
      closeList();
      out.push(`<h2>${escaped.slice(3)}</h2>`);
    } else if (line.startsWith("# ")) {
      closeList();
      out.push(`<h1>${escaped.slice(2)}</h1>`);
    } else if (line.startsWith("> ")) {
      closeList();
      out.push(`<blockquote>${escaped.slice(5)}</blockquote>`);
    } else if (/^[-*]\s+/.test(line)) {
      if (!inList) {
        out.push("<ul>");
        inList = true;
      }
      out.push(`<li>${escaped.replace(/^[-*]\s+/, "")}</li>`);
    } else {
      closeList();
      out.push(`<p>${escaped}</p>`);
    }
  }
  closeList();
  return out.join("");
}

/* BibTeX helper for single paper */
function formatPaperBibtex(p) {
  const authors = (p.authors && p.authors.length) ? p.authors : ["Unknown"];
  const last = (authors[0].split(/\s+/).pop() || "paper").replace(/[^a-zA-Z0-9]/g, "").toLowerCase() || "paper";
  const yr = String(p.year || "nd").replace(/[^0-9]/g, "") || "nd";
  const key = `${last}${yr}_${p.id}`;
  const kind = p.is_preprint ? "misc" : "article";
  const fields = [
    `  title = {${p.title || ""}}`,
    `  author = {${authors.join(" and ")}}`,
    `  year = {${p.year || ""}}`,
  ];
  if (p.doi) fields.push(`  doi = {${p.doi}}`);
  if (p.url) fields.push(`  url = {${p.url}}`);
  if (p.is_preprint) fields.push("  note = {arXiv preprint}");
  return `@${kind}{${key},\n${fields.join(",\n")}\n}`;
}

/* Native Slide-Over Paper Inspector Dialog */
function renderInspectorAt(index) {
  const papers = state.activeRun?.papers || [];
  if (index < 0 || index >= papers.length) return;
  state.inspectedIndex = index;
  const p = papers[index];
  const doiCheck = (state.activeRun?.doi_checks || []).find((d) => d.evidence_id === p.id);

  els.inspectorBadges.innerHTML = `
    <span class="badge badge-neutral">Evidence [${p.id}]</span>
    <span class="badge ${p.is_preprint ? "badge-info" : "badge-neutral"}">${escapeHtml(p.source)}${p.is_preprint ? " · Preprint" : ""}</span>
    <span class="badge badge-neutral">${escapeHtml(p.year)}</span>
    <span class="badge ${p.abstract_available ? "badge-success" : "badge-warning"}">${p.abstract_available ? "Abstract available" : "Abstract missing"}</span>
  `;
  els.inspectorTitle.textContent = p.title;
  els.inspectorAuthors.textContent = (p.authors || []).join(", ") || "Authors not supplied";

  if (p.doi) {
    const crStatus = doiCheck?.status || "Not checked";
    const sim = doiCheck?.title_similarity !== null && doiCheck?.title_similarity !== undefined
      ? ` (similarity: ${doiCheck.title_similarity.toFixed(3)})`
      : "";
    els.inspectorDoiBox.innerHTML = `
      <div><strong>DOI:</strong> <code>${escapeHtml(p.doi)}</code></div>
      <div><strong>Crossref check:</strong> ${escapeHtml(crStatus)}${escapeHtml(sim)}</div>
    `;
  } else {
    els.inspectorDoiBox.innerHTML = `<div><strong>DOI:</strong> Not supplied by source</div>`;
  }

  els.inspectorAbstract.textContent = p.abstract || "No abstract supplied by source.";
  els.inspectorPrevBtn.disabled = index === 0;
  els.inspectorNextBtn.disabled = index >= papers.length - 1;

  els.inspectorActions.innerHTML = `
    <button type="button" class="btn-secondary" data-copy-bib-id="${p.id}">Copy BibTeX</button>
    ${p.url ? `<a class="btn-secondary" href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer">Open source ↗</a>` : ""}
    ${p.open_pdf ? `<a class="btn-secondary" href="${escapeHtml(p.open_pdf)}" target="_blank" rel="noopener noreferrer">Open PDF ↗</a>` : ""}
  `;
}

function openInspectorById(paperId) {
  const papers = state.activeRun?.papers || [];
  const idx = papers.findIndex((p) => String(p.id) === String(paperId));
  if (idx < 0) return;
  renderInspectorAt(idx);
  if (!els.inspectorDialog.open) {
    els.inspectorDialog.showModal();
  }
}

els.inspectorCloseBtn.addEventListener("click", () => els.inspectorDialog.close());
els.inspectorPrevBtn.addEventListener("click", () => renderInspectorAt(state.inspectedIndex - 1));
els.inspectorNextBtn.addEventListener("click", () => renderInspectorAt(state.inspectedIndex + 1));

// Mandatory fallback for browsers without closedby="any" (e.g. Safari)
if (!("closedBy" in HTMLDialogElement.prototype)) {
  const outside = (e, dialog) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  let pressedOutside = false;
  els.inspectorDialog.addEventListener("pointerdown", (e) => {
    pressedOutside = outside(e, els.inspectorDialog);
  });
  els.inspectorDialog.addEventListener("pointerup", (e) => {
    if (pressedOutside && outside(e, els.inspectorDialog)) {
      els.inspectorDialog.close();
    }
  });
}

document.addEventListener("click", (e) => {
  const cite = e.target.closest("[data-cite-id]");
  if (cite) {
    openInspectorById(cite.dataset.citeId);
    return;
  }
  const inspectBtn = e.target.closest("[data-inspect-id]");
  if (inspectBtn) {
    openInspectorById(inspectBtn.dataset.inspectId);
    return;
  }
  const bibBtn = e.target.closest("[data-copy-bib-id]");
  if (bibBtn) {
    const p = (state.activeRun?.papers || []).find((x) => String(x.id) === String(bibBtn.dataset.copyBibId));
    if (p) copyText(formatPaperBibtex(p), `Copied BibTeX for [${p.id}]`);
  }
});

/* Stepper UI with crisp SVG icons */
const STEP_SVGS = {
  waiting: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/></svg>`,
  active: `<svg class="step-spinner" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>`,
  completed: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m9 12 2 2 4-4"/></svg>`,
  warning: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/></svg>`,
  failed: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="m15 9-6 6M9 9l6 6"/></svg>`,
  skipped: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M8 12h8"/></svg>`,
};

function resetStepper() {
  els.stepperItems.forEach((item) => {
    item.dataset.state = "waiting";
    item.querySelector(".step-icon").innerHTML = STEP_SVGS.waiting;
    item.querySelector(".step-detail").textContent = "Waiting…";
  });
  els.progressStatusBadge.className = "badge badge-info";
  els.progressStatusBadge.textContent = "Running";
  els.progressSummaryLine.textContent = "Starting research run…";
}

function updateStepper(stepKey, stateName, detail) {
  const item = document.querySelector(`.stepper-item[data-step="${stepKey}"]`);
  if (!item) return;
  item.dataset.state = stateName;
  item.querySelector(".step-icon").innerHTML = STEP_SVGS[stateName] || STEP_SVGS.waiting;
  item.querySelector(".step-detail").textContent = detail || "";
  if (stateName === "active") {
    els.progressSummaryLine.textContent = detail;
  }
}

/* Sortable tables */
function setupSortableTable(tableEl, statusEl) {
  const tbody = tableEl.tBodies[0];
  tableEl.tHead.addEventListener("click", (e) => {
    const button = e.target.closest("button.sort-btn");
    if (!button) return;
    const th = button.closest("th");
    const colIndex = Number(button.dataset.sortCol);
    const type = th.dataset.type || "text";
    const direction = th.getAttribute("aria-sort") === "ascending" ? "descending" : "ascending";

    for (const header of tableEl.tHead.rows[0].cells) {
      header.removeAttribute("aria-sort");
    }
    th.setAttribute("aria-sort", direction);

    const factor = direction === "ascending" ? 1 : -1;
    const rows = [...tbody.rows];
    rows.sort((a, b) => {
      const va = a.cells[colIndex].dataset.value ?? a.cells[colIndex].textContent.trim();
      const vb = b.cells[colIndex].dataset.value ?? b.cells[colIndex].textContent.trim();
      if (type === "number") {
        const na = Number(va);
        const nb = Number(vb);
        if (!Number.isNaN(na) && !Number.isNaN(nb)) return factor * (na - nb);
      }
      return factor * collator.compare(va, vb);
    });

    for (const row of rows) {
      if (typeof tbody.moveBefore === "function") {
        tbody.moveBefore(row, null);
      } else {
        tbody.appendChild(row);
      }
    }
    statusEl.textContent = `Sorted by ${button.textContent.trim()}, ${direction}, ${rows.length} rows.`;
  });
}

setupSortableTable(els.papersTable, els.papersTableStatus);
setupSortableTable(els.doisTable, els.doisTableStatus);

/* Paper filters (segmented pills + search) */
function applyPaperFilters() {
  const query = els.paperSearchInput.value.trim().toLowerCase();
  const mode = state.activePaperFilter;
  const total = els.papersTableBody.rows.length;

  let visible = 0;
  for (const row of els.papersTableBody.rows) {
    const text = row.dataset.searchText || "";
    const source = row.dataset.source || "";
    const hasAbs = row.dataset.hasAbstract === "yes";
    const matchMode =
      mode === "all" ||
      (mode === "arxiv" && source === "arXiv") ||
      (mode === "crossref" && source === "Crossref") ||
      (mode === "abstract" && hasAbs);
    const match = matchMode && (!query || text.includes(query));
    row.hidden = !match;
    if (match) visible++;
  }
  els.papersMatchCount.textContent = total ? `Showing ${visible} of ${total}` : "";
  els.papersEmptyFilterMsg.hidden = visible > 0 || total === 0;
}

els.filterPills.forEach((pill) => {
  pill.addEventListener("click", () => {
    state.activePaperFilter = pill.dataset.paperFilter;
    els.filterPills.forEach((p) => p.setAttribute("aria-pressed", String(p === pill)));
    applyPaperFilters();
  });
});

els.paperSearchInput.addEventListener("input", applyPaperFilters);

/* Render full run results */
function renderSignalBars(container, items) {
  const maxVal = Math.max(1, ...items.map((x) => x.count));
  container.innerHTML = items
    .map((item) => {
      const pct = Math.round((item.count / maxVal) * 100);
      return `
        <div class="signal-row">
          <div class="signal-meta">
            <span>${escapeHtml(item.label)}</span>
            <strong>${item.count}</strong>
          </div>
          <div class="signal-track" aria-hidden="true">
            <div class="signal-fill" style="width: ${pct}%"></div>
          </div>
        </div>
      `;
    })
    .join("");
}

function renderRun(run) {
  state.activeRun = run;
  els.emptyResultsState.hidden = true;
  els.resultsSection.hidden = false;

  els.resultTopicHeading.textContent = run.topic;
  els.resultTimestamp.textContent = formatDate(run.created_at);
  els.resultModelBadge.textContent = run.ai_enabled && run.model_id ? run.model_id : "Metadata-only";

  const statusMap = {
    Completed: "badge-success",
    "Partial results": "badge-warning",
    "API-only": "badge-info",
    "Needs attention": "badge-danger",
  };
  els.resultStatusBadge.className = `badge ${statusMap[run.status] || "badge-neutral"}`;
  els.resultStatusBadge.textContent = run.status;

  const hasPapers = Boolean(run.papers && run.papers.length);
  els.exportMdBtn.disabled = !run.research_brief;
  els.exportCsvBtn.disabled = !hasPapers;
  els.exportBibBtn.disabled = !hasPapers;
  els.copySummaryBtn.disabled = !run.research_brief;

  els.runWarningsContainer.innerHTML = "";
  if (run.warnings && run.warnings.length) {
    els.runWarningsContainer.hidden = false;
    for (const w of run.warnings) {
      const div = document.createElement("div");
      div.className = "notice notice-warning";
      div.textContent = w;
      els.runWarningsContainer.appendChild(div);
    }
  } else {
    els.runWarningsContainer.hidden = true;
  }

  els.metricRecords.textContent = String(run.metrics.records_retrieved);
  els.metricAbstracts.textContent = String(run.metrics.abstracts_available);
  els.metricSources.textContent = String(run.metrics.sources_queried);
  els.metricSourcesNames.textContent = (run.sources_queried || []).join(", ");
  els.metricDois.textContent = String(run.metrics.dois_checked);
  els.metricRoundsNote.textContent = `${run.rounds_used} search round(s) used`;

  els.criticStatusChip.textContent = `Critic: ${run.critic_status || "N/A"}`;
  els.renderedBrief.innerHTML = renderMarkdownSafe(run.research_brief);

  // Charts
  renderSignalBars(
    els.themeSignalsChart,
    (run.theme_signals || []).map((s) => ({ label: s.theme, count: s.count }))
  );

  const yearMap = new Map();
  for (const p of run.papers || []) {
    const y = String(p.year || "Unknown");
    yearMap.set(y, (yearMap.get(y) || 0) + 1);
  }
  const yearItems = [...yearMap.entries()]
    .sort((a, b) => collator.compare(b[0], a[0]))
    .map(([label, count]) => ({ label, count }));
  renderSignalBars(els.yearTimelineChart, yearItems.length ? yearItems : [{ label: "No records", count: 0 }]);

  // Limitations
  const limitations = [
    ...(run.analysis?.does_not_establish || []),
    ...(run.papers?.some((p) => p.is_preprint)
      ? ["Includes arXiv preprints that may not have undergone peer review."]
      : []),
  ];
  els.limitationsList.innerHTML = limitations
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join("");

  // 5-column Papers table
  els.papersTableBody.innerHTML = "";
  for (const p of run.papers || []) {
    const tr = document.createElement("tr");
    const authorsStr = (p.authors || []).slice(0, 3).join(", ") || "Authors not supplied";
    tr.dataset.searchText = `${p.title} ${authorsStr} ${p.source} ${p.doi || ""}`.toLowerCase();
    tr.dataset.source = p.source;
    tr.dataset.hasAbstract = p.abstract_available ? "yes" : "no";

    const yearVal = /^\d{4}$/.test(String(p.year)) ? p.year : "0";
    const sourceLabel = p.is_preprint ? "arXiv · Preprint" : "Crossref";
    const sourceBadge = p.is_preprint
      ? `<span class="badge badge-info">${sourceLabel}</span>`
      : `<span class="badge badge-neutral">${sourceLabel}</span>`;
    const absBadge = p.abstract_available
      ? `<span class="badge badge-success">Abstract</span>`
      : `<span class="badge badge-warning">No abstract</span>`;

    tr.innerHTML = `
      <td class="num-cell" data-label="ID" data-value="${p.id}"><strong>[${p.id}]</strong></td>
      <td data-label="Paper" data-value="${escapeHtml(p.title)}">
        <span class="paper-cell-title">${escapeHtml(p.title)}</span>
        <div class="paper-cell-meta">
          <span>${escapeHtml(authorsStr)}</span>
          ${p.doi ? `<code>DOI: ${escapeHtml(p.doi)}</code>` : ""}
        </div>
      </td>
      <td class="num-cell" data-label="Year" data-value="${yearVal}">${escapeHtml(p.year)}</td>
      <td data-label="Source" data-value="${escapeHtml(p.source)}">
        <div style="display:grid;gap:5px;justify-items:start;">${sourceBadge}${absBadge}</div>
      </td>
      <td data-label="Actions">
        <div class="paper-actions-cell">
          <button type="button" class="btn-secondary" data-inspect-id="${p.id}">Inspect</button>
          <button type="button" class="btn-secondary" data-copy-bib-id="${p.id}">BibTeX</button>
          ${p.url ? `<a class="btn-secondary" href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer">Source ↗</a>` : ""}
          ${p.open_pdf ? `<a class="btn-secondary" href="${escapeHtml(p.open_pdf)}" target="_blank" rel="noopener noreferrer">PDF ↗</a>` : ""}
        </div>
      </td>
    `;
    els.papersTableBody.appendChild(tr);
  }
  applyPaperFilters();

  // Synthesis tab
  const an = run.analysis || {};
  const formatChips = (ids) =>
    (ids || [])
      .map((id) => `<button type="button" class="cite-chip" data-cite-id="${id}">[${id}]</button>`)
      .join(" ");

  const themesHtml = (an.themes || []).length
    ? an.themes
        .map(
          (t) => `<div class="synthesis-block">
            <strong>${escapeHtml(t.label)}</strong> ${formatChips(t.evidence_ids)}
            <p>${linkCitations(escapeHtml(t.summary))}</p>
          </div>`
        )
        .join("")
    : `<p class="field-hint">${run.ai_enabled ? "No structured themes returned." : "Enable AI synthesis to generate thematic comparisons."}</p>`;

  const methodsHtml = (an.methods || []).length
    ? `<ul>${an.methods.map((m) => `<li>${linkCitations(escapeHtml(m.text))} ${formatChips(m.evidence_ids)}</li>`).join("")}</ul>`
    : `<p class="field-hint">None extracted.</p>`;

  const findingsHtml = (an.findings || []).length
    ? `<ul>${an.findings.map((f) => `<li>${linkCitations(escapeHtml(f.text))} ${formatChips(f.evidence_ids)}</li>`).join("")}</ul>`
    : `<p class="field-hint">None extracted.</p>`;

  els.synthesisContent.innerHTML = `
    <div class="synthesis-block">
      <h3>Main themes (Model synthesis)</h3>
      ${themesHtml}
    </div>
    <div class="synthesis-block is-evidence">
      <h3>Approaches / methods stated in abstracts</h3>
      ${methodsHtml}
      <h3>Findings explicitly stated in abstracts</h3>
      ${findingsHtml}
    </div>
  `;

  // Research questions tab
  const rqs = an.research_questions || [];
  els.questionsContent.innerHTML = rqs.length
    ? rqs
        .map(
          (q, idx) => `<div class="question-card">
            <strong>Possible research question ${idx + 1} (Hypothesis)</strong>
            <p>${linkCitations(escapeHtml(q))}</p>
          </div>`
        )
        .join("")
    : `<p class="field-hint">No AI-generated questions in this run. Enable AI synthesis to explore candidate questions.</p>`;

  // DOI checks tab
  els.doisTableBody.innerHTML = "";
  for (const d of run.doi_checks || []) {
    const tr = document.createElement("tr");
    const statusClass =
      d.status === "Found in Crossref"
        ? "badge-success"
        : d.status === "Title mismatch warning"
        ? "badge-warning"
        : d.status === "No DOI supplied"
        ? "badge-neutral"
        : "badge-danger";
    const simVal = d.title_similarity !== null && d.title_similarity !== undefined
      ? d.title_similarity
      : -1;
    tr.innerHTML = `
      <td class="num-cell" data-label="ID" data-value="${d.evidence_id}">[${d.evidence_id}]</td>
      <td data-label="Retrieved title">${escapeHtml(d.title)}</td>
      <td data-label="DOI">${d.doi ? `<code>${escapeHtml(d.doi)}</code>` : "—"}</td>
      <td data-label="Verification"><span class="badge ${statusClass}">${escapeHtml(d.status)}</span></td>
      <td class="num-cell" data-label="Similarity" data-value="${simVal}">${simVal >= 0 ? simVal.toFixed(3) : "—"}</td>
      <td data-label="Crossref title">${escapeHtml(d.crossref_title || "—")}</td>
    `;
    els.doisTableBody.appendChild(tr);
  }

  // Agent trace tab
  els.traceList.innerHTML = (run.trace || [])
    .map(
      (step) => `<div class="trace-row">
        <span class="trace-seq">#${String(step.seq).padStart(2, "0")}</span>
        <span class="trace-stage">${escapeHtml(step.stage)}</span>
        <div class="trace-summary">
          <code>${escapeHtml(step.action)}</code> · ${escapeHtml(step.input_summary)} → <strong>${escapeHtml(step.result_summary)}</strong>
          ${step.details ? `<br><small>${escapeHtml(step.details)}</small>` : ""}
        </div>
        <span class="trace-dur">${step.duration_ms ?? 0} ms</span>
      </div>`
    )
    .join("");
}

/* Submit & SSE streaming */
els.form.addEventListener("submit", (e) => {
  e.preventDefault();
  if (state.isRunning) return;

  const topic = els.topicInput.value.trim();
  if (!topic) {
    showTopicError("Enter a research topic to continue.");
    els.topicInput.focus();
    return;
  }
  clearTopicError();

  const sources = [];
  if (els.srcArxiv.checked) sources.push("arxiv");
  if (els.srcCrossref.checked) sources.push("crossref");
  if (!sources.length) {
    sources.push("arxiv", "crossref");
    els.srcArxiv.checked = true;
    els.srcCrossref.checked = true;
  }

  const perSource = els.perSourceSelect.value;
  const enableAi = els.enableAiCheckbox.checked;

  state.isRunning = true;
  els.runSubmitBtn.disabled = true;
  els.runSubmitLabel.textContent = "Working on your research brief…";
  els.progressCard.hidden = false;
  resetStepper();
  announce("Started research run.");

  const params = new URLSearchParams({
    topic,
    sources: sources.join(","),
    per_source: perSource,
    enable_ai: String(enableAi),
  });

  if (state.eventSource) state.eventSource.close();
  const es = new EventSource(`/api/runs/stream?${params.toString()}`);
  state.eventSource = es;

  es.onmessage = (event) => {
    const payload = JSON.parse(event.data);
    if (payload.type === "step") {
      updateStepper(payload.step, payload.state, payload.detail);
    } else if (payload.type === "complete") {
      es.close();
      state.isRunning = false;
      els.runSubmitBtn.disabled = false;
      updateSettingsSummary();

      const run = payload.run;
      els.progressStatusBadge.className = "badge badge-success";
      els.progressStatusBadge.textContent = run.status;
      els.progressSummaryLine.textContent =
        run.status === "Completed"
          ? "Research brief ready."
          : "Run finished — inspect results and caveats below.";
      renderRun(run);
      selectTab("overview");
      loadRunHistory();
      announce(`Research run completed with ${run.metrics.records_retrieved} records.`);
    } else if (payload.type === "error") {
      es.close();
      state.isRunning = false;
      els.runSubmitBtn.disabled = false;
      updateSettingsSummary();
      els.progressStatusBadge.className = "badge badge-danger";
      els.progressStatusBadge.textContent = "Failed";
      els.progressSummaryLine.textContent = `We couldn't complete this run (${payload.message}).`;
      announce("Research run failed.");
    }
  };

  es.onerror = () => {
    if (!state.isRunning) return;
    es.close();
    state.isRunning = false;
    els.runSubmitBtn.disabled = false;
    updateSettingsSummary();
    els.progressStatusBadge.className = "badge badge-danger";
    els.progressStatusBadge.textContent = "Disconnected";
    els.progressSummaryLine.textContent = "Connection to server interrupted. Your topic is preserved so you can retry.";
  };
});

/* Exports */
els.exportMdBtn.addEventListener("click", () => {
  if (!state.activeRun) return;
  window.location.href = `/api/runs/${encodeURIComponent(state.activeRun.run_id)}/export/markdown`;
});

els.exportCsvBtn.addEventListener("click", () => {
  if (!state.activeRun) return;
  window.location.href = `/api/runs/${encodeURIComponent(state.activeRun.run_id)}/export/csv`;
});

els.exportBibBtn.addEventListener("click", () => {
  if (!state.activeRun) return;
  window.location.href = `/api/runs/${encodeURIComponent(state.activeRun.run_id)}/export/bibtex`;
});

els.copySummaryBtn.addEventListener("click", () => {
  if (!state.activeRun?.research_brief) return;
  copyText(state.activeRun.research_brief, "Research brief copied to clipboard.");
});

/* History & Server Health */
async function loadRunHistory() {
  try {
    const res = await fetch("/api/runs");
    const data = await res.json();
    const runs = data.runs || [];
    els.runsCountBadge.textContent = String(runs.length);
    els.runsCountBadge.hidden = runs.length === 0;

    if (!runs.length) {
      els.runsHistoryContainer.innerHTML = `<p class="field-hint">No saved runs yet. Start a run in Workspace.</p>`;
      return;
    }

    els.runsHistoryContainer.innerHTML = `<div class="runs-list">${runs
      .map(
        (r) => `<div class="run-history-item">
          <div>
            <strong>${escapeHtml(r.topic)}</strong>
            <div class="meta-text">${escapeHtml(formatDate(r.created_at))} · ${r.metrics?.records_retrieved ?? 0} records · ${escapeHtml(r.status)}</div>
          </div>
          <div class="run-history-actions">
            <button type="button" class="btn-secondary" data-open-run="${escapeHtml(r.run_id)}">Open run</button>
            <button type="button" class="btn-secondary btn-danger-ghost" data-delete-run="${escapeHtml(r.run_id)}">Delete</button>
          </div>
        </div>`
      )
      .join("")}</div>`;

    els.runsHistoryContainer.querySelectorAll("[data-open-run]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const resp = await fetch(`/api/runs/${encodeURIComponent(btn.dataset.openRun)}`);
        const payload = await resp.json();
        if (payload.run) {
          els.progressCard.hidden = true;
          renderRun(payload.run);
          selectTab("overview");
          switchView("workspace");
          els.resultsSection.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    });

    els.runsHistoryContainer.querySelectorAll("[data-delete-run]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const runId = btn.dataset.deleteRun;
        const resp = await fetch(`/api/runs/${encodeURIComponent(runId)}`, { method: "DELETE" });
        if (resp.ok) {
          if (state.activeRun?.run_id === runId) {
            state.activeRun = null;
            els.resultsSection.hidden = true;
            els.emptyResultsState.hidden = false;
          }
          showToast("Run deleted.");
          loadRunHistory();
        }
      });
    });
  } catch {
    els.runsHistoryContainer.innerHTML = `<p class="field-hint">Could not load run history.</p>`;
  }
}

async function init() {
  try {
    const res = await fetch("/api/health");
    const data = await res.json();
    state.llmConfigured = Boolean(data.llm_configured);
    state.modelId = data.model_id || state.modelId;
    els.serverStatusPill.dataset.configured = String(state.llmConfigured);
    els.serverStatusText.textContent = state.llmConfigured
      ? `AI ready (${state.modelId})`
      : "API-only mode (no server key)";
    if (!state.llmConfigured) {
      els.enableAiCheckbox.checked = false;
      els.enableAiCheckbox.disabled = true;
      els.aiModeNote.textContent =
        "No GROQ_API_KEY configured on server. Public API retrieval & DOI checks remain active.";
    } else {
      els.enableAiCheckbox.disabled = false;
    }
  } catch {
    els.serverStatusText.textContent = "Server status unavailable";
  }
  updateSettingsSummary();
  loadRunHistory();
}

init();
