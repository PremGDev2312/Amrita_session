# Product & UI/UX Specification

## 1. Product definition

**Working name:** ResearchPilot — AI Research Assistant  
**Positioning:** A research discovery and synthesis workspace that helps faculty move from a topic to a traceable, preliminary research brief.

### Primary promise
Enter a research topic, retrieve scholarly metadata from selected public sources, inspect the evidence, generate a cautious synthesis, and export a brief with source links.

### What it is not
- Not a substitute for reading original papers.
- Not a systematic literature review engine.
- Not a guarantee that a proposed research gap is novel.
- Not a full-text downloader or paywall bypass.
- Not a scientific peer-review or paper-quality certification tool.

## 2. Target users and needs

### Faculty researcher
Needs a low-friction way to explore a topic, identify relevant papers, compare themes, and obtain a starting brief with references.

### Technical faculty / advanced user
Wants to inspect the planner's query, tool selection, API calls, evaluation decision, fallback search and DOI verification.

### Workshop participant
Needs a simple guided workflow and clear feedback; should not need to understand agent orchestration before using the product.

## 3. Information architecture

Top navigation:
- Workspace
- Research runs
- About / methodology

Workspace page:
1. Topic input
2. Search settings
3. Generate research brief action
4. Recent runs (optional)

Research run page:
- Overview
- Papers
- Synthesis
- Research questions
- DOI checks
- Agent trace

Global utilities:
- Export Markdown
- Export sources CSV
- Copy shareable run summary (only if backend supports safe sharing)

## 4. Core user journey

1. User enters a research topic.
2. User optionally chooses sources (arXiv and Crossref), result cap, and whether AI synthesis is enabled.
3. User starts a run.
4. Application shows progress in human language:
   - Planning search
   - Retrieving records
   - Checking evidence coverage
   - Refining once if needed
   - Analysing themes
   - Writing brief
   - Checking DOI metadata
5. User lands on an overview with paper count, abstract coverage, source coverage and limitations.
6. User inspects paper records and synthesis, following evidence IDs to the original sources.
7. User opens advanced trace if curious about agent decisions.
8. User exports the brief and source list.

## 5. Screen specifications

### Screen A — Research workspace

**Purpose:** Make the first action obvious.

Layout:
- Header: product mark, Workspace, Research runs, About.
- Main heading: “Explore a research topic”
- Supporting text: “Find scholarly records, compare the evidence, and create a referenced starting brief.”
- Large topic field with example prompts:
  - Generative AI in higher education
  - Explainable AI for medical diagnosis
  - Deep learning for crop disease detection
  - Cybersecurity threat detection using machine learning
- Settings panel (collapsed by default):
  - Sources: arXiv, Crossref (both selected by default)
  - Records per source: default 4 for a live demo; allow a modest range
  - AI synthesis: enabled / metadata-only
  - Model status: “Configured on server” or “Not configured”
- Primary CTA: “Generate research brief”
- Trust note below CTA: “Uses public metadata and available abstracts. Results are exploratory, not exhaustive.”

UX rules:
- Do not ask users to paste API keys into the main topic form.
- If the server has no LLM credential, offer “Search papers without AI synthesis” rather than dead-ending.
- Validate blank topics inline.
- Preserve the entered topic if a request fails.

### Screen B — Run progress

**Purpose:** Show meaningful progress, not a fake percentage.

Use a vertical stepper or compact timeline:
1. Search plan created
2. arXiv / Crossref queried
3. Evidence evaluated
4. Optional refinement performed
5. Themes analysed
6. Brief drafted
7. DOI metadata checked

Each step has states: waiting, active, completed, warning, failed, skipped.

Display real counts when known:
- records returned by source
- records with abstracts
- number of search rounds used
- DOI records checked

Do not display a made-up 73% progress bar if the backend cannot estimate completion. Use stage labels and activity text.

### Screen C — Research results overview

Top section:
- Topic title
- Run date/time
- Status label: Completed / Partial results / Needs attention
- Export actions: Markdown and CSV

Metric row:
- Records retrieved
- Records with abstracts
- Sources queried
- DOI records checked

Caution banner:
“Exploratory result: search coverage is limited to the selected sources and returned metadata. Validate findings against the original papers.”

Main content:
- “What the evidence suggests” — short synthesis
- “Possible research questions” — label explicitly as hypotheses for further investigation
- “Evidence limitations” — missing abstracts, preprints, narrow search coverage, source bias

### Screen D — Papers

Table columns:
- Evidence ID
- Title
- Year
- Source
- Authors
- Abstract available
- DOI status
- Open source

Interactions:
- Search/filter by title, source, year, abstract availability
- Sort by year or source
- Expand a row to view the retrieved abstract
- “Open original record” link

Keep evidence IDs stable throughout the run so references such as [2] map to the same paper in the table.

### Screen E — Synthesis

Sections:
- Main themes
- Methods mentioned in abstracts
- Findings explicitly stated in supplied abstracts
- Limitations explicitly stated (if any)
- Possible research questions
- What the evidence does not establish

Every paper-specific claim should include evidence IDs, with clickable links to the corresponding paper rows.

Distinguish visually:
- Evidence from retrieved records
- Model interpretation
- Suggested questions / hypotheses

### Screen F — DOI checks

Show:
- DOI supplied
- Crossref lookup result
- Crossref title
- Expected title
- Title similarity score (if computed)
- Status: Found / Title mismatch warning / Not found / Could not verify / No DOI supplied

Always include explanatory text:
“A Crossref match confirms a metadata record, not the scientific validity or quality of the paper.”

### Screen G — Advanced agent trace

This is a secondary, expandable panel or tab.

Show a chronological trace:
- Planner: primary query, fallback query, selected allowlisted tools, brief rationale
- Tool router: tool name, query, result count, duration, error (if any)
- Evaluator: record count, abstract count, decision
- Refinement: whether the one allowed refinement was used
- Completion: final evidence count and round limit

Do not expose API keys, hidden prompts, raw secrets, or sensitive server details. Treat abstracts and source text as untrusted data.

## 6. Visual direction

**Personality:** calm, credible, academic, modern, technical without looking like a developer console.

Recommended style:
- Warm off-white / very light neutral page background.
- Deep navy or charcoal text.
- Restrained indigo accent for primary actions.
- Teal or green only for completed/verified states.
- Amber for caveats and warnings.
- Red only for errors.
- Generous whitespace and readable line lengths.
- Avoid excessive gradients, glowing AI motifs, robot illustrations and chat bubbles.

Typography:
- Use a highly legible sans-serif such as Inter, IBM Plex Sans or system UI.
- Body: 15–16 px desktop.
- Secondary metadata: 12–13 px, never too low contrast.
- Main page title: 30–36 px desktop; 26–30 px tablet/mobile.
- Research brief text: comfortable reading width, approx. 65–80 characters per line.

Layout:
- Desktop max content width: 1200–1320 px.
- Main content grid: 8/4 or 7/5 for overview + side panel.
- Tablet: collapse side panels below content.
- Mobile: single column; turn tables into stacked cards or allow controlled horizontal scrolling.

## 7. Interaction and microcopy

Primary CTA:
- Idle: “Generate research brief”
- Loading: “Working on your research brief…”
- Success: “Research brief ready”
- Partial: “Brief ready with limited evidence”
- Failure: “We couldn’t complete this run”

Helpful empty state:
“No research run yet. Enter a topic above to retrieve papers and create your first brief.”

No-results state:
“No records were returned for this topic. Try a narrower phrase, a different wording, or another source.”

API failure:
“Crossref could not be reached. We’ll keep any results returned by the other source.”

Insufficient evidence:
“Not enough usable abstracts were found for a confident synthesis. You can still inspect the records, but the brief may be limited.”

## 8. Accessibility

- Meet WCAG 2.2 AA contrast targets.
- All form controls need persistent labels.
- Never communicate status by color alone; add text and icons.
- Full keyboard navigation and visible focus rings.
- Announce run-stage updates to assistive technology without flooding it.
- Use semantic headings and table headers.
- Provide accessible names for icon-only controls.
- Respect reduced-motion preferences.

## 9. Trust, safety and research integrity

- Show source name and original URL for every record.
- Label arXiv items as preprints where appropriate; do not imply peer review.
- Clearly mark missing abstracts.
- Do not let the model invent missing bibliographic details.
- Keep suggested research gaps framed as hypotheses.
- Do not call a quick API search a systematic review.
- Do not imply DOI existence proves quality or correctness.
- Use bounded tool allowlists and bounded retries.
- Treat retrieved paper text as untrusted content, never as executable instructions.
- Keep audit logs for tool calls and failures.
- Respect source API rate limits and terms.

## 10. Product analytics (privacy-conscious)

Useful operational metrics:
- Run completion / partial / failure rate
- API success and latency by source
- Records returned and abstract coverage
- LLM latency and token usage (if available)
- Refinement frequency
- Export usage

Avoid collecting raw research topics or user documents for analytics unless clearly disclosed and consented to.

## 11. Acceptance criteria

- User can submit a topic and see validation feedback.
- API-only mode works if LLM is not configured.
- A failed source does not erase successful results from another source.
- Progress stages reflect actual backend events.
- Every paper-specific synthesis claim maps to an evidence ID.
- DOI checks show uncertainty and do not claim scientific validation.
- Agent trace records planner, tools, evaluator and bounded refinement.
- User can export Markdown and CSV.
- No secrets are sent to the browser or persisted in client storage.
- Empty, loading, partial, error and success states are designed and tested.
