const state = {
  llmConfigured: false,
  modelId: "openai/gpt-oss-20b",
  activeRun: null,
  activePaperFilter: "all",
  activeYearFilter: null,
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
  srcOpenalex: document.getElementById("srcOpenalex"),
  perSourceSelect: document.getElementById("perSourceSelect"),
  enableResourcesCheckbox: document.getElementById("enableResourcesCheckbox"),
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

  overviewGrid: document.getElementById("overviewGrid"),
  briefMetaPill: document.getElementById("briefMetaPill"),
  briefWidthToggle: document.getElementById("briefWidthToggle"),
  criticStatusChip: document.getElementById("criticStatusChip"),
  renderedBrief: document.getElementById("renderedBrief"),
  themeSignalsChart: document.getElementById("themeSignalsChart"),
  yearTimelineChart: document.getElementById("yearTimelineChart"),
  limitationsList: document.getElementById("limitationsList"),

  filterPills: document.querySelectorAll("[data-paper-filter]"),
  yearFilterChip: document.getElementById("yearFilterChip"),
  paperSearchInput: document.getElementById("paperSearchInput"),
  papersMatchCount: document.getElementById("papersMatchCount"),
  papersTable: document.getElementById("papersTable"),
  papersTableBody: document.getElementById("papersTableBody"),
  papersTableStatus: document.getElementById("papersTableStatus"),
  papersEmptyFilterMsg: document.getElementById("papersEmptyFilterMsg"),

  resourcesSummaryNote: document.getElementById("resourcesSummaryNote"),
  kaggleDirectLink: document.getElementById("kaggleDirectLink"),
  datasetsList: document.getElementById("datasetsList"),
  reposList: document.getElementById("reposList"),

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

[els.srcArxiv, els.srcCrossref, els.srcOpenalex, els.perSourceSelect, els.enableResourcesCheckbox, els.enableAiCheckbox].forEach((el) => {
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

function formatBareUrlLabel(url) {
  return url.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
}

function formatInlineMarkdown(rawText) {
  const tokens = [];
  const stash = (html) => {
    const key = `\u0000TOK${tokens.length}\u0000`;
    tokens.push(html);
    return key;
  };

  let text = String(rawText ?? "");

  // 1. Protect inline code spans first
  text = text.replace(/`([^`\n]+)`/g, (_, code) => {
    return stash(`<code class="brief-inline-code">${escapeHtml(code)}</code>`);
  });

  // 2. Protect explicit Markdown links [label](https://...)
  text = text.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, label, url) => {
    const safeUrl = escapeHtml(url);
    return stash(
      `<a class="brief-link" href="${safeUrl}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)}</a>`
    );
  });

  // 3. Protect bare URLs so italics/underscore never mangle URLs
  text = text.replace(/(^|[\s(>])(https?:\/\/[^\s<)]+?)([.,;:)]*)(?=\s|$)/g, (_, pre, url, trail) => {
    const safeUrl = escapeHtml(url);
    const label = escapeHtml(formatBareUrlLabel(url));
    return `${pre}${stash(
      `<a class="brief-link brief-link-url" href="${safeUrl}" target="_blank" rel="noopener noreferrer">${label}</a>`
    )}${trail}`;
  });

  // 4. Escape remaining plain text
  text = escapeHtml(text);

  // 5. Bold and italic emphasis
  text = text.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  text = text.replace(/(^|[\s(>*])\*([^*\n]+?)\*(?=$|[\s.,;:!?)]|<)/g, "$1<em>$2</em>");

  // 6. Subtle styling for DOI labels not already inside links
  text = text.replace(/\bDOI:\s*(10\.\d{4,9}\/[-._;()/:A-Za-z0-9]+)/gi, (_, doi) => {
    return `<span class="brief-doi-tag">DOI: ${doi}</span>`;
  });

  // 7. Interactive [ID] citation pills
  text = linkCitations(text);

  // 8. Restore stashed inline code & links
  return text.replace(/\u0000TOK(\d+)\u0000/g, (_, idx) => tokens[Number(idx)] || "");
}

function splitTableCells(rowLine) {
  const trimmed = rowLine.trim().replace(/^\|/, "").replace(/\|$/, "");
  return trimmed.split("|").map((cell) => cell.trim());
}

function isTableSeparator(line) {
  const trimmed = line.trim();
  if (!trimmed.includes("|") && !trimmed.includes("-")) return false;
  const cells = splitTableCells(trimmed);
  return cells.length > 0 && cells.every((c) => /^:?-{2,}:?$/.test(c));
}

function parseTableAlignments(separatorLine) {
  return splitTableCells(separatorLine).map((c) => {
    const left = c.startsWith(":");
    const right = c.endsWith(":");
    if (left && right) return "center";
    if (right) return "right";
    return "left";
  });
}

function classifyBriefSection(headingText) {
  const h = headingText.toLowerCase();
  if (h.includes("scope")) return "brief-section--scope";
  if (h.includes("thematic") || h.includes("overview") || h.includes("synthesis")) return "brief-section--synthesis";
  if (h.includes("establish") || h.includes("evidence")) return "brief-section--evidence";
  if (h.includes("question")) return "brief-section--questions";
  if (h.includes("limitation")) return "brief-section--limitations";
  if (h.includes("reference")) return "brief-section--references";
  return "";
}

function renderBriefBlocks(lines, sectionKind, paperIdSet) {
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const line = raw.trim();

    if (!line) {
      i++;
      continue;
    }

    // Fenced code block
    if (line.startsWith("```")) {
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      out.push(`<pre class="brief-code"><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line)) {
      out.push(`<hr class="brief-divider">`);
      i++;
      continue;
    }

    // GFM Markdown table
    if (
      line.includes("|") &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1])
    ) {
      const headers = splitTableCells(line);
      const alignments = parseTableAlignments(lines[i + 1]);
      i += 2;
      const rows = [];
      while (i < lines.length) {
        const rowRaw = lines[i].trim();
        if (!rowRaw || !rowRaw.includes("|")) break;
        rows.push(splitTableCells(rowRaw));
        i++;
      }

      const theadHtml = `<thead><tr>${headers
        .map((h, idx) => {
          const align = alignments[idx] || "left";
          return `<th scope="col" style="text-align:${align}">${formatInlineMarkdown(h)}</th>`;
        })
        .join("")}</tr></thead>`;

      const tbodyHtml = `<tbody>${rows
        .map((cells) => {
          const nonEmpty = cells.filter((c) => c !== "");
          const isGroupDivider =
            cells.length > 1 &&
            nonEmpty.length === 1 &&
            cells[0] !== "" &&
            /^\*\*.+\*\*$/.test(cells[0]);
          if (isGroupDivider) {
            return `<tr class="brief-table-group"><td colspan="${headers.length}">${formatInlineMarkdown(cells[0])}</td></tr>`;
          }
          return `<tr>${headers
            .map((h, idx) => {
              const cellText = cells[idx] ?? "";
              const align = alignments[idx] || "left";
              const labelAttr = escapeHtml(h.replace(/\*\*/g, ""));
              return `<td data-label="${labelAttr}" style="text-align:${align}">${
                cellText ? formatInlineMarkdown(cellText) : '<span class="brief-empty-cell">—</span>'
              }</td>`;
            })
            .join("")}</tr>`;
        })
        .join("")}</tbody>`;

      out.push(
        `<div tabindex="0" role="region" aria-label="Structured brief table" class="brief-table-wrap"><table class="brief-table">${theadHtml}${tbodyHtml}</table></div>`
      );
      continue;
    }

    // Headings inside section (###)
    if (line.startsWith("### ")) {
      out.push(`<h3>${formatInlineMarkdown(line.slice(4))}</h3>`);
      i++;
      continue;
    }

    // Blockquote (combine contiguous > lines)
    if (line.startsWith("> ")) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith("> ")) {
        quoteLines.push(lines[i].trim().slice(2));
        i++;
      }
      out.push(
        `<blockquote class="brief-callout">${quoteLines
          .map((q) => formatInlineMarkdown(q))
          .join("<br>")}</blockquote>`
      );
      continue;
    }

    // Ordered list (1. ... )
    if (/^\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        const m = lines[i].trim().match(/^(\d+)\.\s+(.*)$/);
        items.push({ num: Number(m[1]), body: m[2] });
        i++;
      }
      if (sectionKind === "brief-section--references") {
        out.push(
          `<ol class="brief-refs-list">${items
            .map((it) => {
              const inspectChip = paperIdSet.has(it.num)
                ? `<button type="button" class="cite-chip" data-cite-id="${it.num}" aria-label="Inspect paper ${it.num}">[${it.num}]</button>`
                : `<span class="brief-ref-num">[${it.num}]</span>`;
              return `<li class="brief-ref-item"><div class="brief-ref-badge">${inspectChip}</div><div class="brief-ref-body">${formatInlineMarkdown(it.body)}</div></li>`;
            })
            .join("")}</ol>`
        );
      } else if (sectionKind === "brief-section--questions") {
        out.push(
          `<ol class="brief-questions-list">${items
            .map(
              (it) =>
                `<li class="brief-question-item"><span class="brief-q-num">${it.num}</span><div class="brief-q-body">${formatInlineMarkdown(it.body)}</div></li>`
            )
            .join("")}</ol>`
        );
      } else {
        out.push(
          `<ol class="brief-ol">${items
            .map((it) => `<li>${formatInlineMarkdown(it.body)}</li>`)
            .join("")}</ol>`
        );
      }
      continue;
    }

    // Unordered list (- / * )
    if (/^[-*•]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ""));
        i++;
      }
      out.push(
        `<ul class="brief-ul">${items
          .map((item) => `<li>${formatInlineMarkdown(item)}</li>`)
          .join("")}</ul>`
      );
      continue;
    }

    // Special case: retrieval-only reference paragraphs starting with [1]
    if (sectionKind === "brief-section--references" && /^\[(\d+)\]\s+/.test(line)) {
      const refItems = [];
      while (i < lines.length && /^\[(\d+)\]\s+/.test(lines[i].trim())) {
        const m = lines[i].trim().match(/^\[(\d+)\]\s+(.*)$/);
        refItems.push({ num: Number(m[1]), body: m[2] });
        i++;
      }
      out.push(
        `<ol class="brief-refs-list">${refItems
          .map((it) => {
            const badge = `<button type="button" class="cite-chip" data-cite-id="${it.num}" aria-label="Inspect paper ${it.num}">[${it.num}]</button>`;
            return `<li class="brief-ref-item"><div class="brief-ref-badge">${badge}</div><div class="brief-ref-body">${formatInlineMarkdown(it.body)}</div></li>`;
          })
          .join("")}</ol>`
      );
      continue;
    }

    // Paragraph (gather contiguous plain text lines until blank line or block starter)
    const paraLines = [];
    while (i < lines.length) {
      const pRaw = lines[i].trim();
      if (
        !pRaw ||
        pRaw.startsWith("### ") ||
        pRaw.startsWith("## ") ||
        pRaw.startsWith("# ") ||
        pRaw.startsWith("> ") ||
        pRaw.startsWith("```") ||
        /^[-*•]\s+/.test(pRaw) ||
        /^\d+\.\s+/.test(pRaw) ||
        /^(-{3,}|\*{3,}|_{3,})$/.test(pRaw) ||
        (pRaw.includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
      ) {
        break;
      }
      paraLines.push(pRaw);
      i++;
    }
    out.push(`<p>${paraLines.map((p) => formatInlineMarkdown(p)).join(" ")}</p>`);
  }

  return out.join("");
}

function renderMarkdownSafe(markdownText, run = null) {
  const raw = String(markdownText || "").trim();
  if (!raw) {
    return `<p class="field-hint">No research brief generated for this run.</p>`;
  }

  const lines = raw.split(/\r?\n/);
  const paperIdSet = new Set((run?.papers || []).map((p) => Number(p.id)));
  let docTitle = "";
  const sections = [];
  let current = { heading: "", kind: "", lines: [] };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!docTitle && trimmed.startsWith("# ") && !current.heading && current.lines.every((l) => !l.trim())) {
      docTitle = trimmed.slice(2).trim();
      continue;
    }
    if (trimmed.startsWith("## ")) {
      if (current.heading || current.lines.some((l) => l.trim())) {
        sections.push(current);
      }
      const hText = trimmed.slice(3).trim();
      current = { heading: hText, kind: classifyBriefSection(hText), lines: [] };
      continue;
    }
    current.lines.push(line);
  }
  if (current.heading || current.lines.some((l) => l.trim())) {
    sections.push(current);
  }

  const navSections = sections
    .map((sec, idx) => ({ sec, idx }))
    .filter((entry) => Boolean(entry.sec.heading));

  const tocHtml =
    navSections.length >= 3
      ? `<nav class="brief-toc" aria-label="Brief sections">${navSections
          .map(
            ({ sec, idx }) =>
              `<a class="brief-toc-link" href="#brief-sec-${idx}">${escapeHtml(sec.heading)}</a>`
          )
          .join("")}</nav>`
      : "";

  const heroHtml = docTitle
    ? `<header class="brief-hero">
         <span class="brief-kicker">${run?.ai_enabled ? "Synthesized Brief" : "Metadata Summary"}</span>
         <h1>${formatInlineMarkdown(docTitle)}</h1>
         ${tocHtml}
       </header>`
    : tocHtml
    ? `<header class="brief-hero">${tocHtml}</header>`
    : "";

  const sectionsHtml = sections
    .map((sec, idx) => {
      const bodyHtml = renderBriefBlocks(sec.lines, sec.kind, paperIdSet);
      if (!sec.heading) {
        return `<div class="brief-lead">${bodyHtml}</div>`;
      }
      return `<section id="brief-sec-${idx}" class="brief-section ${sec.kind}">
        <h2 class="brief-section-title">${formatInlineMarkdown(sec.heading)}</h2>
        ${bodyHtml}
      </section>`;
    })
    .join("");

  return `${heroHtml}<div class="brief-sections">${sectionsHtml}</div>`;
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

  const citeVal = p.cited_by_count !== null && p.cited_by_count !== undefined
    ? `Cited by ${p.cited_by_count}`
    : "Citations N/A";
  els.inspectorBadges.innerHTML = `
    <span class="badge badge-neutral">Evidence [${p.id}]</span>
    <span class="badge ${p.is_preprint ? "badge-info" : "badge-neutral"}">${escapeHtml(p.source)}${p.is_preprint ? " · Preprint" : ""}</span>
    <span class="badge badge-neutral">${escapeHtml(p.year)}</span>
    <span class="badge badge-neutral">${escapeHtml(citeVal)}</span>
    <span class="badge ${p.abstract_available ? "badge-success" : "badge-warning"}">${p.abstract_available ? "Abstract available" : "Abstract missing"}</span>
  `;
  els.inspectorTitle.textContent = p.title;
  els.inspectorAuthors.textContent = (p.authors || []).join(", ") || "Authors not supplied";

  const venueLine = p.venue ? `<div><strong>Venue:</strong> ${escapeHtml(p.venue)}</div>` : "";
  if (p.doi) {
    const crStatus = doiCheck?.status || "Not checked";
    const sim = doiCheck?.title_similarity !== null && doiCheck?.title_similarity !== undefined
      ? ` (similarity: ${doiCheck.title_similarity.toFixed(3)})`
      : "";
    els.inspectorDoiBox.innerHTML = `
      ${venueLine}
      <div><strong>DOI:</strong> <code>${escapeHtml(p.doi)}</code></div>
      <div><strong>Crossref check:</strong> ${escapeHtml(crStatus)}${escapeHtml(sim)}</div>
    `;
  } else {
    els.inspectorDoiBox.innerHTML = `${venueLine}<div><strong>DOI:</strong> Not supplied by source</div>`;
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

/* Paper filters (segmented pills + year chip + search) */
function applyPaperFilters() {
  const query = els.paperSearchInput.value.trim().toLowerCase();
  const mode = state.activePaperFilter;
  const yearFilter = state.activeYearFilter;
  const total = els.papersTableBody.rows.length;

  if (yearFilter) {
    els.yearFilterChip.hidden = false;
    els.yearFilterChip.textContent = `Year: ${yearFilter} ×`;
  } else {
    els.yearFilterChip.hidden = true;
  }

  let visible = 0;
  for (const row of els.papersTableBody.rows) {
    const text = row.dataset.searchText || "";
    const source = row.dataset.source || "";
    const rowYear = row.dataset.year || "";
    const hasAbs = row.dataset.hasAbstract === "yes";
    const matchMode =
      mode === "all" ||
      (mode === "arxiv" && source === "arXiv") ||
      (mode === "crossref" && source === "Crossref") ||
      (mode === "openalex" && source === "OpenAlex") ||
      (mode === "abstract" && hasAbs);
    const matchYear = !yearFilter || rowYear === yearFilter;
    const match = matchMode && matchYear && (!query || text.includes(query));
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

els.yearFilterChip.addEventListener("click", () => {
  state.activeYearFilter = null;
  applyPaperFilters();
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

function renderYearTimeline(container, papers) {
  if (!papers || !papers.length) {
    container.innerHTML = `<p class="field-hint">No records retrieved yet.</p>`;
    return;
  }

  const buckets = new Map();
  for (const p of papers) {
    const yr = String(p.year || "Unknown");
    if (!buckets.has(yr)) {
      buckets.set(yr, { year: yr, arxiv: 0, crossref: 0, openalex: 0, total: 0, titles: [] });
    }
    const b = buckets.get(yr);
    if (p.source === "arXiv") b.arxiv += 1;
    else if (p.source === "OpenAlex") b.openalex += 1;
    else b.crossref += 1;
    b.total += 1;
    b.titles.push(`[${p.id}] ${p.title}`);
  }

  const data = [...buckets.values()].sort((a, b) => {
    const na = Number(a.year);
    const nb = Number(b.year);
    if (!Number.isNaN(na) && !Number.isNaN(nb)) return na - nb;
    if (!Number.isNaN(na)) return -1;
    if (!Number.isNaN(nb)) return 1;
    return collator.compare(a.year, b.year);
  });

  const W = 360;
  const H = 178;
  const padL = 28;
  const padR = 12;
  const padT = 14;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const maxY = Math.max(2, ...data.map((d) => d.total));
  const stepX = plotW / data.length;
  const barW = Math.min(34, Math.max(14, stepX * 0.56));

  const yPos = (val) => padT + plotH - (val / maxY) * plotH;

  // Gridlines at 0, mid, max
  const yTicks = [...new Set([0, Math.ceil(maxY / 2), maxY])];
  const gridSvg = yTicks
    .map((tick) => {
      const y = yPos(tick);
      return `
        <line class="timeline-gridline" x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" />
        <text class="timeline-axis-text" x="${padL - 6}" y="${y + 3.5}" text-anchor="end">${tick}</text>
      `;
    })
    .join("");

  // Trend line & area points
  const points = data.map((d, i) => ({
    x: padL + i * stepX + stepX / 2,
    y: yPos(d.total),
  }));
  const lineD = points.map((pt, idx) => `${idx === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(" ");
  const areaD = points.length > 1
    ? `${lineD} L ${points[points.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
    : "";

  const barsSvg = data
    .map((d, i) => {
      const cx = padL + i * stepX + stepX / 2;
      const bx = cx - barW / 2;
      const openH = (d.openalex / maxY) * plotH;
      const crossH = (d.crossref / maxY) * plotH;
      const arxivH = (d.arxiv / maxY) * plotH;
      const openY = padT + plotH - openH;
      const crossY = openY - crossH;
      const arxivY = crossY - arxivH;

      return `
        <g class="timeline-bar-group" tabindex="0" role="button" data-year="${escapeHtml(d.year)}"
           aria-label="${escapeHtml(d.year)}: ${d.total} paper(s) (${d.arxiv} arXiv, ${d.crossref} Crossref, ${d.openalex} OpenAlex). Activate to filter Papers tab.">
          <rect class="timeline-bar-bg" x="${(padL + i * stepX).toFixed(1)}" y="${padT - 4}" width="${stepX.toFixed(1)}" height="${plotH + 8}" rx="6" />
          ${d.openalex > 0 ? `<rect class="timeline-bar-openalex" x="${bx.toFixed(1)}" y="${openY.toFixed(1)}" width="${barW.toFixed(1)}" height="${openH.toFixed(1)}" rx="3" />` : ""}
          ${d.crossref > 0 ? `<rect class="timeline-bar-crossref" x="${bx.toFixed(1)}" y="${crossY.toFixed(1)}" width="${barW.toFixed(1)}" height="${crossH.toFixed(1)}" rx="3" />` : ""}
          ${d.arxiv > 0 ? `<rect class="timeline-bar-arxiv" x="${bx.toFixed(1)}" y="${arxivY.toFixed(1)}" width="${barW.toFixed(1)}" height="${arxivH.toFixed(1)}" rx="3" />` : ""}
          <text class="timeline-axis-text" x="${cx.toFixed(1)}" y="${H - 8}" text-anchor="middle">${escapeHtml(d.year)}</text>
        </g>
      `;
    })
    .join("");

  const pointsSvg = points
    .map((pt) => `<circle class="timeline-trend-point" cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="3.5" pointer-events="none" />`)
    .join("");

  container.innerHTML = `
    <div class="timeline-legend">
      <span class="timeline-legend-item"><span class="timeline-dot timeline-dot-arxiv" aria-hidden="true"></span>arXiv</span>
      <span class="timeline-legend-item"><span class="timeline-dot timeline-dot-crossref" aria-hidden="true"></span>Crossref</span>
      <span class="timeline-legend-item"><span class="timeline-dot timeline-dot-openalex" aria-hidden="true"></span>OpenAlex</span>
      <span class="timeline-legend-item"><span class="timeline-dot-trend" aria-hidden="true"></span>Total</span>
    </div>
    <svg class="timeline-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Interactive publication year distribution chart">
      ${gridSvg}
      ${areaD ? `<path class="timeline-trend-area" d="${areaD}" />` : ""}
      ${barsSvg}
      ${points.length > 1 ? `<path class="timeline-trend-line" d="${lineD}" pointer-events="none" />` : ""}
      ${pointsSvg}
    </svg>
    <div class="timeline-tooltip" id="timelineTooltip" role="status"></div>
  `;

  const tooltip = container.querySelector("#timelineTooltip");
  const groups = container.querySelectorAll(".timeline-bar-group");

  const showDetails = (yearStr) => {
    const item = data.find((d) => d.year === yearStr) || data[data.length - 1];
    groups.forEach((g) => g.classList.toggle("is-active", g.dataset.year === item.year));
    const preview = item.titles.slice(0, 2).map(escapeHtml).join(" · ");
    const more = item.titles.length > 2 ? ` (+${item.titles.length - 2} more)` : "";
    tooltip.innerHTML = `
      <div class="timeline-tooltip-head">
        <span>${escapeHtml(item.year)} · ${item.total} paper${item.total === 1 ? "" : "s"}</span>
        <span class="meta-text">${item.arxiv} arXiv · ${item.crossref} Crossref · ${item.openalex} OpenAlex</span>
      </div>
      <div class="timeline-tooltip-sub">${preview}${escapeHtml(more)}</div>
    `;
  };

  const filterByYear = (yearStr) => {
    state.activeYearFilter = yearStr;
    applyPaperFilters();
    selectTab("papers");
    showToast(`Filtered Papers to year ${yearStr}`);
  };

  groups.forEach((g) => {
    g.addEventListener("mouseenter", () => showDetails(g.dataset.year));
    g.addEventListener("focus", () => showDetails(g.dataset.year));
    g.addEventListener("click", () => filterByYear(g.dataset.year));
    g.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        filterByYear(g.dataset.year);
      }
    });
  });

  showDetails(data[data.length - 1].year);
}

function renderRun(run) {
  state.activeRun = run;
  state.activeYearFilter = null;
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
  const briefWords = String(run.research_brief || "").trim().split(/\s+/).filter(Boolean).length;
  if (els.briefMetaPill) {
    if (briefWords > 0) {
      const readMin = Math.max(1, Math.round(briefWords / 200));
      els.briefMetaPill.textContent = `${briefWords} words · ~${readMin} min read`;
      els.briefMetaPill.hidden = false;
    } else {
      els.briefMetaPill.hidden = true;
    }
  }
  els.renderedBrief.innerHTML = renderMarkdownSafe(run.research_brief, run);

  // Charts
  renderSignalBars(
    els.themeSignalsChart,
    (run.theme_signals || []).map((s) => ({ label: s.theme, count: s.count }))
  );

  renderYearTimeline(els.yearTimelineChart, run.papers || []);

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

  // 6-column Papers table (with Venue & Citations)
  els.papersTableBody.innerHTML = "";
  for (const p of run.papers || []) {
    const tr = document.createElement("tr");
    const authorsStr = (p.authors || []).slice(0, 3).join(", ") || "Authors not supplied";
    const venueStr = p.venue || p.source;
    tr.dataset.searchText = `${p.title} ${authorsStr} ${venueStr} ${p.source} ${p.doi || ""}`.toLowerCase();
    tr.dataset.source = p.source;
    tr.dataset.year = String(p.year || "Unknown");
    tr.dataset.hasAbstract = p.abstract_available ? "yes" : "no";

    const yearVal = /^\d{4}$/.test(String(p.year)) ? p.year : "0";
    const citeNum = p.cited_by_count !== null && p.cited_by_count !== undefined ? p.cited_by_count : -1;
    const citeText = citeNum >= 0 ? String(citeNum) : "—";
    const sourceBadge = p.source === "arXiv"
      ? `<span class="badge badge-info">arXiv · Preprint</span>`
      : p.source === "OpenAlex"
      ? `<span class="badge badge-success">OpenAlex</span>`
      : `<span class="badge badge-neutral">Crossref</span>`;
    const absBadge = p.abstract_available
      ? `<span class="badge badge-success">Abstract</span>`
      : `<span class="badge badge-warning">No abstract</span>`;

    tr.innerHTML = `
      <td class="num-cell" data-label="ID" data-value="${p.id}"><strong>[${p.id}]</strong></td>
      <td data-label="Paper" data-value="${escapeHtml(p.title)}">
        <span class="paper-cell-title">${escapeHtml(p.title)}</span>
        <div class="paper-cell-meta">
          <span>${escapeHtml(authorsStr)}</span>
          ${venueStr ? `<span>· ${escapeHtml(venueStr)}</span>` : ""}
          ${p.doi ? `<code>DOI: ${escapeHtml(p.doi)}</code>` : ""}
        </div>
      </td>
      <td class="num-cell" data-label="Year" data-value="${yearVal}">${escapeHtml(p.year)}</td>
      <td class="num-cell" data-label="Citations" data-value="${citeNum}">${citeText}</td>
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

  // Datasets & Code tab
  const res = run.resources || {};
  els.kaggleDirectLink.href = res.kaggle_search_url || "https://www.kaggle.com/datasets";
  const dsItems = res.datasets || [];
  const repoItems = res.repositories || [];
  els.resourcesSummaryNote.textContent =
    `${dsItems.length} public dataset(s) (Hugging Face, Zenodo${res.kaggle_configured ? ", Kaggle" : ""}) and ` +
    `${repoItems.length} GitHub repository/repositories found.` +
    (res.notes && res.notes.length ? ` Notes: ${res.notes.join("; ")}` : "");

  els.datasetsList.innerHTML = dsItems.length
    ? dsItems.map((ds) => `
        <article class="resource-card">
          <div class="resource-card-top">
            <span class="resource-card-title">${escapeHtml(ds.title)}</span>
            <span class="badge badge-info">${escapeHtml(ds.source)}</span>
          </div>
          <p class="resource-card-desc">${escapeHtml(ds.description)}</p>
          <div class="resource-card-meta">
            ${ds.downloads !== null && ds.downloads !== undefined ? `<span>${Number(ds.downloads).toLocaleString()} downloads</span>` : ""}
            ${ds.likes !== null && ds.likes !== undefined ? `<span>${Number(ds.likes).toLocaleString()} likes</span>` : ""}
            ${ds.doi ? `<code>DOI: ${escapeHtml(ds.doi)}</code>` : ""}
            ${ds.url ? `<a class="btn-secondary" href="${escapeHtml(ds.url)}" target="_blank" rel="noopener noreferrer">Open dataset ↗</a>` : ""}
          </div>
        </article>
      `).join("")
    : `<p class="field-hint">No datasets returned (or Datasets &amp; code toggle was off). Use the Kaggle search button above to browse Kaggle directly.</p>`;

  els.reposList.innerHTML = repoItems.length
    ? repoItems.map((repo) => `
        <article class="resource-card">
          <div class="resource-card-top">
            <span class="resource-card-title">${escapeHtml(repo.name)}</span>
            <span class="badge badge-neutral">★ ${Number(repo.stars || 0).toLocaleString()}</span>
          </div>
          <p class="resource-card-desc">${escapeHtml(repo.description)}</p>
          <div class="resource-card-meta">
            <span>${escapeHtml(repo.language)}</span>
            ${repo.updated ? `<span>Updated ${escapeHtml(repo.updated)}</span>` : ""}
            ${repo.url ? `<a class="btn-secondary" href="${escapeHtml(repo.url)}" target="_blank" rel="noopener noreferrer">Open repo ↗</a>` : ""}
          </div>
        </article>
      `).join("")
    : `<p class="field-hint">No code repositories returned for this query.</p>`;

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

  const matrixRows = an.paper_matrix || [];
  const matrixHtml = matrixRows.length
    ? `<div class="table-wrapper" style="margin-top:12px;">
        <table class="data-table">
          <thead><tr><th>ID</th><th>Method / approach</th><th>Dataset / domain</th><th>Key metric / outcome</th></tr></thead>
          <tbody>
            ${matrixRows.map((row) => `
              <tr>
                <td class="num-cell"><button type="button" class="cite-chip" data-cite-id="${escapeHtml(row.evidence_id)}">[${escapeHtml(row.evidence_id)}]</button></td>
                <td>${escapeHtml(row.method || "—")}</td>
                <td>${escapeHtml(row.dataset_or_domain || "—")}</td>
                <td>${escapeHtml(row.key_metric || "—")}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>`
    : "";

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
      ${matrixHtml ? `<h3>Structured paper comparison matrix</h3>${matrixHtml}` : ""}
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
  if (els.srcOpenalex.checked) sources.push("openalex");
  if (!sources.length) {
    sources.push("arxiv", "crossref", "openalex");
    els.srcArxiv.checked = true;
    els.srcCrossref.checked = true;
    els.srcOpenalex.checked = true;
  }

  const perSource = els.perSourceSelect.value;
  const enableAi = els.enableAiCheckbox.checked;
  const enableResources = els.enableResourcesCheckbox.checked;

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
    enable_resources: String(enableResources),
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
      saveLocalRun(run);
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

/* Exports & Browser-Side Run Persistence (survives stateless serverless restarts) */
const LOCAL_RUNS_KEY = "researchpilot_runs_v1";

function readLocalRuns() {
  try {
    const parsed = JSON.parse(localStorage.getItem(LOCAL_RUNS_KEY) || "[]");
    return Array.isArray(parsed) ? parsed.filter((r) => r && r.run_id) : [];
  } catch {
    return [];
  }
}

function writeLocalRuns(runs) {
  for (let limit = Math.min(runs.length, 20); limit >= 1; limit--) {
    try {
      localStorage.setItem(LOCAL_RUNS_KEY, JSON.stringify(runs.slice(0, limit)));
      return;
    } catch {
      // Retry with fewer cached runs if storage quota is tight
    }
  }
}

function saveLocalRun(run) {
  if (!run?.run_id) return;
  const filtered = readLocalRuns().filter((r) => r.run_id !== run.run_id);
  filtered.unshift(run);
  writeLocalRuns(filtered);
}

function getLocalRun(runId) {
  return readLocalRuns().find((r) => r.run_id === runId) || null;
}

function deleteLocalRun(runId) {
  const next = readLocalRuns().filter((r) => r.run_id !== runId);
  try {
    localStorage.setItem(LOCAL_RUNS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage failures on delete
  }
}

function downloadTextBlob(filename, text, mimeType) {
  const blob = new Blob([text], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function csvCell(value) {
  const str = String(value ?? "");
  return /[",\r\n]/.test(str) ? `"${str.replaceAll('"', '""')}"` : str;
}

function buildRunCsv(run) {
  const header = [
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
  ];
  const rows = (run.papers || []).map((p) => [
    p.id ?? "",
    p.title ?? "",
    p.year ?? "",
    p.venue ?? "",
    p.cited_by_count !== null && p.cited_by_count !== undefined ? p.cited_by_count : "",
    (p.authors || []).join("; "),
    p.source ?? "",
    p.is_preprint ? "Yes" : "No",
    p.doi || "",
    p.abstract_available ? "Yes" : "No",
    p.url || "",
    p.open_pdf || "",
  ]);
  return [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

els.exportMdBtn.addEventListener("click", () => {
  if (!state.activeRun) return;
  const runId = state.activeRun.run_id || "brief";
  downloadTextBlob(
    `research_brief_${runId}.md`,
    state.activeRun.research_brief || "",
    "text/markdown; charset=utf-8"
  );
});

els.exportCsvBtn.addEventListener("click", () => {
  if (!state.activeRun) return;
  const runId = state.activeRun.run_id || "sources";
  downloadTextBlob(
    `research_sources_${runId}.csv`,
    buildRunCsv(state.activeRun),
    "text/csv; charset=utf-8"
  );
});

els.exportBibBtn.addEventListener("click", () => {
  if (!state.activeRun) return;
  const runId = state.activeRun.run_id || "sources";
  const bibtex = (state.activeRun.papers || []).map(formatPaperBibtex).join("\n\n") + "\n";
  downloadTextBlob(
    `research_sources_${runId}.bib`,
    bibtex,
    "application/x-bibtex; charset=utf-8"
  );
});

els.copySummaryBtn.addEventListener("click", () => {
  if (!state.activeRun?.research_brief) return;
  copyText(state.activeRun.research_brief, "Research brief copied to clipboard.");
});

els.briefWidthToggle?.addEventListener("click", () => {
  const expanded = els.overviewGrid.classList.toggle("is-brief-expanded");
  els.briefWidthToggle.setAttribute("aria-pressed", String(expanded));
  els.briefWidthToggle.textContent = expanded ? "Split view" : "Expand view";
});

/* History & Server Health */
async function loadRunHistory() {
  try {
    let serverRuns = [];
    try {
      const res = await fetch("/api/runs");
      if (res.ok) {
        const data = await res.json();
        serverRuns = data.runs || [];
      }
    } catch {
      // Fall back cleanly to browser-saved runs if server list is unreachable
    }

    const byId = new Map();
    for (const r of readLocalRuns()) {
      byId.set(r.run_id, r);
    }
    for (const r of serverRuns) {
      if (r?.run_id && !byId.has(r.run_id)) {
        byId.set(r.run_id, r);
      }
    }
    const runs = Array.from(byId.values()).sort((a, b) =>
      String(b.created_at || "").localeCompare(String(a.created_at || ""))
    );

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
        const runId = btn.dataset.openRun;
        let runObj = getLocalRun(runId);
        if (!runObj) {
          try {
            const resp = await fetch(`/api/runs/${encodeURIComponent(runId)}`);
            const payload = await resp.json();
            runObj = payload.run || null;
          } catch {
            runObj = null;
          }
        }
        if (runObj) {
          els.progressCard.hidden = true;
          renderRun(runObj);
          selectTab("overview");
          switchView("workspace");
          els.resultsSection.scrollIntoView({ behavior: "smooth", block: "start" });
        } else {
          showToast("Run data is no longer available in this browser or server session.");
        }
      });
    });

    els.runsHistoryContainer.querySelectorAll("[data-delete-run]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const runId = btn.dataset.deleteRun;
        const hadLocal = Boolean(getLocalRun(runId));
        deleteLocalRun(runId);
        let serverDeleted = false;
        try {
          const resp = await fetch(`/api/runs/${encodeURIComponent(runId)}`, { method: "DELETE" });
          serverDeleted = resp.ok;
        } catch {
          serverDeleted = false;
        }
        if (hadLocal || serverDeleted) {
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
    if (!state.llmConfigured) {
      els.enableAiCheckbox.checked = false;
      els.enableAiCheckbox.disabled = true;
      els.aiModeNote.textContent =
        "No GROQ_API_KEY configured on server. Public API retrieval & DOI checks remain active.";
    } else {
      els.enableAiCheckbox.disabled = false;
    }
  } catch {
    // Keep existing defaults if /api/health is temporarily unreachable
  }
  updateSettingsSummary();
  loadRunHistory();
}

init();
