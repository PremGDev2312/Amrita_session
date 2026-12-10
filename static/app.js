const state = {
  llmConfigured: false,
  modelId: "openai/gpt-oss-20b",
  activeRun: null,
  isRunning: false,
  eventSource: null,
};

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

const els = {
  navLinks: document.querySelectorAll(".nav-link"),
  viewPanels: document.querySelectorAll("[data-view-panel]"),
  runsCountBadge: document.getElementById("runsCountBadge"),
  serverStatusPill: document.getElementById("serverStatusPill"),
  serverStatusText: document.getElementById("serverStatusText"),
  liveAnnouncer: document.getElementById("liveAnnouncer"),

  form: document.getElementById("researchForm"),
  topicInput: document.getElementById("topicInput"),
  topicError: document.getElementById("topicError"),
  exampleChips: document.querySelectorAll("[data-example]"),
  settingsToggle: document.getElementById("settingsToggle"),
  settingsPanel: document.getElementById("settingsPanel"),
  settingsSummaryText: document.getElementById("settingsSummaryText"),
  srcArxiv: document.getElementById("srcArxiv"),
  srcCrossref: document.getElementById("srcCrossref"),
  perSourceSelect: document.getElementById("perSourceSelect"),
  enableAiCheckbox: document.getElementById("enableAiCheckbox"),
  aiModeNote: document.getElementById("aiModeNote"),
  runSubmitBtn: document.getElementById("runSubmitBtn"),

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
  limitationsList: document.getElementById("limitationsList"),

  paperSearchInput: document.getElementById("paperSearchInput"),
  paperSourceFilter: document.getElementById("paperSourceFilter"),
  paperAbstractFilter: document.getElementById("paperAbstractFilter"),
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

/* Navigation between Workspace / Research runs / Methodology */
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

/* Settings disclosure and live summary */
function updateSettingsSummary() {
  const sources = [];
  if (els.srcArxiv.checked) sources.push("arXiv");
  if (els.srcCrossref.checked) sources.push("Crossref");
  const srcText = sources.length ? sources.join(" + ") : "arXiv + Crossref";
  const count = els.perSourceSelect.value;
  const aiText = els.enableAiCheckbox.checked && state.llmConfigured
    ? "AI enabled"
    : "Metadata-only";
  els.settingsSummaryText.textContent = `${srcText} · ${count} per source · ${aiText}`;
  if (!state.isRunning) {
    els.runSubmitBtn.textContent =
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

/* Accessible Tabs with keyboard + beforematch support */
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
    if (match) {
      panel.removeAttribute("hidden");
      if (!panel.querySelector("a, button, input, select, summary")) {
        panel.tabIndex = 0;
      }
    } else {
      panel.setAttribute("hidden", "until-found");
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
      const targetTab = els.tabs[nextIdx];
      selectTab(targetTab.dataset.tabTarget, true);
    }
  });
});

els.tabPanels.forEach((panel) => {
  panel.addEventListener("beforematch", () => {
    const name = panel.id.replace("panel-", "");
    selectTab(name);
  });
});

/* Safe text & citation rendering */
function linkCitations(escapedHtml) {
  return escapedHtml.replace(/\[(\d+)\]/g, (_, num) => {
    return `<button type="button" class="cite-chip" data-cite-id="${num}" aria-label="Jump to paper ${num}">[${num}]</button>`;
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

function jumpToPaper(paperId) {
  selectTab("papers");
  els.paperSearchInput.value = "";
  els.paperSourceFilter.value = "all";
  els.paperAbstractFilter.value = "all";
  applyPaperFilters();

  const row = document.getElementById(`paper-row-${paperId}`);
  if (!row) return;
  const details = row.querySelector("details");
  if (details) details.open = true;

  document.querySelectorAll(".paper-row-highlight").forEach((r) => r.classList.remove("paper-row-highlight"));
  row.classList.add("paper-row-highlight");
  row.scrollIntoView({ behavior: "smooth", block: "center" });
  const focusTarget = row.querySelector("summary, a");
  if (focusTarget) focusTarget.focus({ preventScroll: true });
}

document.addEventListener("click", (e) => {
  const chip = e.target.closest("[data-cite-id]");
  if (chip) {
    jumpToPaper(chip.dataset.citeId);
  }
});

/* Stepper UI */
const STEP_ICONS = {
  waiting: "○",
  active: "●",
  completed: "✓",
  warning: "!",
  failed: "✕",
  skipped: "—",
};

function resetStepper() {
  els.stepperItems.forEach((item) => {
    item.dataset.state = "waiting";
    item.querySelector(".step-icon").textContent = STEP_ICONS.waiting;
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
  item.querySelector(".step-icon").textContent = STEP_ICONS[stateName] || "•";
  item.querySelector(".step-detail").textContent = detail || "";
  if (stateName === "active") {
    els.progressSummaryLine.textContent = detail;
  }
}

/* Sortable tables preserving existing DOM rows */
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
        const validA = !Number.isNaN(na);
        const validB = !Number.isNaN(nb);
        if (validA && validB) return factor * (na - nb);
        if (validA) return -1;
        if (validB) return 1;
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

/* Paper filters */
function applyPaperFilters() {
  const query = els.paperSearchInput.value.trim().toLowerCase();
  const srcFilter = els.paperSourceFilter.value;
  const absFilter = els.paperAbstractFilter.value;

  let visible = 0;
  for (const row of els.papersTableBody.rows) {
    const text = row.dataset.searchText || "";
    const source = row.dataset.source || "";
    const hasAbs = row.dataset.hasAbstract || "no";
    const match =
      (!query || text.includes(query)) &&
      (srcFilter === "all" || source === srcFilter) &&
      (absFilter === "all" || hasAbs === absFilter);
    row.hidden = !match;
    if (match) visible++;
  }
  els.papersEmptyFilterMsg.hidden = visible > 0 || els.papersTableBody.rows.length === 0;
}

[els.paperSearchInput, els.paperSourceFilter, els.paperAbstractFilter].forEach((el) => {
  el.addEventListener("input", applyPaperFilters);
  el.addEventListener("change", applyPaperFilters);
});

/* Render full run results */
function renderRun(run) {
  state.activeRun = run;
  els.emptyResultsState.hidden = true;
  els.resultsSection.hidden = false;

  els.resultTopicHeading.textContent = run.topic;
  els.resultTimestamp.textContent = formatDate(run.created_at);
  els.resultModelBadge.textContent = run.ai_enabled && run.model_id
    ? `Model: ${run.model_id}`
    : "Metadata-only mode";

  const statusMap = {
    Completed: "badge-success",
    "Partial results": "badge-warning",
    "API-only": "badge-info",
    "Needs attention": "badge-danger",
  };
  els.resultStatusBadge.className = `badge ${statusMap[run.status] || "badge-neutral"}`;
  els.resultStatusBadge.textContent = run.status;

  els.exportMdBtn.disabled = !run.research_brief;
  els.exportCsvBtn.disabled = !(run.papers && run.papers.length);
  els.copySummaryBtn.disabled = !run.research_brief;

  // Warnings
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

  // Metrics
  els.metricRecords.textContent = String(run.metrics.records_retrieved);
  els.metricAbstracts.textContent = String(run.metrics.abstracts_available);
  els.metricSources.textContent = String(run.metrics.sources_queried);
  els.metricSourcesNames.textContent = (run.sources_queried || []).join(", ");
  els.metricDois.textContent = String(run.metrics.dois_checked);
  els.metricRoundsNote.textContent = `${run.rounds_used} search round(s) used`;

  // Overview brief & critic
  els.criticStatusChip.textContent = `Critic: ${run.critic_status || "N/A"}`;
  els.renderedBrief.innerHTML = renderMarkdownSafe(run.research_brief);

  // Exploratory keyword signals chart
  const signals = run.theme_signals || [];
  const maxSignal = Math.max(1, ...signals.map((s) => s.count));
  els.themeSignalsChart.innerHTML = signals
    .map((s) => {
      const pct = Math.round((s.count / maxSignal) * 100);
      return `
        <div class="signal-row">
          <div class="signal-meta">
            <span>${escapeHtml(s.theme)}</span>
            <strong>${s.count}</strong>
          </div>
          <div class="signal-track" aria-hidden="true">
            <div class="signal-fill" style="width: ${pct}%"></div>
          </div>
        </div>
      `;
    })
    .join("");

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

  // Papers table
  els.papersTableBody.innerHTML = "";
  for (const p of run.papers || []) {
    const tr = document.createElement("tr");
    tr.id = `paper-row-${p.id}`;
    const authorsStr = (p.authors || []).slice(0, 3).join(", ") || "Not supplied";
    tr.dataset.searchText = `${p.title} ${authorsStr} ${p.source}`.toLowerCase();
    tr.dataset.source = p.source;
    tr.dataset.hasAbstract = p.abstract_available ? "yes" : "no";

    const yearVal = /^\d{4}$/.test(String(p.year)) ? p.year : "0";
    const sourceBadge = p.is_preprint
      ? `<span class="badge badge-info">arXiv · Preprint</span>`
      : `<span class="badge badge-neutral">Crossref</span>`;
    const absBadge = p.abstract_available
      ? `<span class="badge badge-success">Available</span>`
      : `<span class="badge badge-warning">Missing</span>`;

    tr.innerHTML = `
      <td data-label="ID" data-value="${p.id}"><strong>[${p.id}]</strong></td>
      <td data-label="Title" data-value="${escapeHtml(p.title)}">
        <span class="paper-title-main">${escapeHtml(p.title)}</span>
        ${p.doi ? `<small class="meta-text">DOI: ${escapeHtml(p.doi)}</small>` : ""}
        <details class="paper-abstract-details">
          <summary class="paper-abstract-summary">${p.abstract_available ? "View abstract" : "Abstract note"}</summary>
          <p class="paper-abstract-body">${escapeHtml(p.abstract)}</p>
        </details>
      </td>
      <td data-label="Year" data-value="${yearVal}">${escapeHtml(p.year)}</td>
      <td data-label="Source" data-value="${escapeHtml(p.source)}">${sourceBadge}</td>
      <td data-label="Authors">${escapeHtml(authorsStr)}</td>
      <td data-label="Abstract">${absBadge}</td>
      <td data-label="Open source">
        ${p.url ? `<a href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer">Open source ↗</a>` : "—"}
        ${p.open_pdf ? `<br><a href="${escapeHtml(p.open_pdf)}" target="_blank" rel="noopener noreferrer">Open PDF ↗</a>` : ""}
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
      <td data-label="ID" data-value="${d.evidence_id}">[${d.evidence_id}]</td>
      <td data-label="Retrieved title">${escapeHtml(d.title)}</td>
      <td data-label="DOI">${d.doi ? `<code>${escapeHtml(d.doi)}</code>` : "—"}</td>
      <td data-label="Verification"><span class="badge ${statusClass}">${escapeHtml(d.status)}</span></td>
      <td data-label="Similarity" data-value="${simVal}">${simVal >= 0 ? simVal.toFixed(3) : "—"}</td>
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
  els.runSubmitBtn.textContent = "Working on your research brief…";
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

let copyTimer = null;
els.copySummaryBtn.addEventListener("click", async () => {
  if (!state.activeRun?.research_brief) return;
  const text = state.activeRun.research_brief;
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
    els.copySummaryBtn.textContent = "Copied!";
    if (copyTimer) clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      els.copySummaryBtn.textContent = "Copy brief";
    }, 1500);
    announce("Research brief copied to clipboard.");
  } catch {
    announce("Clipboard copy unavailable in this browser.");
  }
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
          <button type="button" class="btn-secondary" data-open-run="${escapeHtml(r.run_id)}">Open run</button>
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
        "No GROQ_API_KEY set on server. Public API retrieval & DOI checks remain active.";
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
