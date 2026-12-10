# Component & Interaction Guidelines

## Design system components

### 1. App header
- Product name + compact mark
- Workspace, Research runs, Methodology
- Avoid oversized marketing navigation in the working application.

### 2. Topic input
- Multiline input, 2–3 visible lines.
- Label: “Research topic”
- Placeholder: “e.g., Explainable AI for early disease detection”
- Helper: “Use a focused topic or include an application area.”
- Error: “Enter a research topic to continue.”

### 3. Source selector
- Checkbox cards for arXiv and Crossref.
- Add a short description under each source.
- Explain that the sources provide metadata/abstracts, not guaranteed full text.

### 4. Run settings disclosure
- Collapsed by default.
- Advanced settings should not compete with the topic input.
- Show result cap and AI synthesis mode.
- Do not put secrets here.

### 5. Primary action
- One primary button only.
- Disable while the run is active.
- Prevent accidental duplicate submission.
- Keep the topic editable after a failed run.

### 6. Progress stepper
- Use text labels plus status icons.
- Active stage uses a subtle highlight.
- Completed stages show a check icon and real result counts.
- Failed stage shows a concise error and retry guidance.
- “Refinement used” should be explicit, not hidden.

### 7. Metric cards
- Records retrieved
- Abstracts available
- Sources queried
- DOI records checked
- Each metric includes a tooltip or caption explaining what is counted.

### 8. Paper row / card
- Title is the strongest element.
- Show year, source, authors and DOI as secondary metadata.
- Keep source URL visible via “Open source”.
- Mark abstract unavailable clearly.
- Evidence ID is stable and prominent enough to map citations.

### 9. Evidence citation chip
- Example: `[3]`
- Click opens or scrolls to paper record 3.
- Use the same ID in the synthesis and reference list.

### 10. Alert / notice
Types:
- Info: source scope and method notes
- Warning: limited abstracts, preprint caveat, title mismatch
- Error: API unavailable or run failure
Never rely on color alone.

### 11. Agent trace row
- Timestamp or sequence number
- Agent/stage
- Action
- Input summary
- Result summary
- Expand for sanitized details
Do not show credentials, environment variables or secret headers.

### 12. Export actions
- “Download Markdown brief”
- “Download sources CSV”
- Show disabled state until the relevant output exists.
- Keep source URLs in exports.

## Component states to design

Every major component should have:
- Default
- Hover
- Focus-visible
- Disabled
- Loading (where applicable)
- Error
- Empty
- Success

## Content rules

Prefer:
- “Possible research question”
- “Evidence found in supplied abstracts”
- “Not enough evidence to conclude”
- “DOI metadata found in Crossref”
- “Exploratory keyword signals”

Avoid:
- “AI discovered a new research gap”
- “Verified paper”
- “Scientifically proven”
- “Complete literature review”
- “100% accurate”

## Responsive rules

Desktop:
- Full workspace form and 2-column result layout.

Tablet:
- Settings become a collapsible drawer/accordion.
- Result side panel moves below synthesis.

Mobile:
- One-column layout.
- Stack metric cards.
- Use paper cards instead of dense tables.
- Keep export controls reachable without horizontal scrolling.

## Motion

- Use subtle transitions (150–220 ms).
- Animate step completion only when actual backend events arrive.
- No looping decorative animations during long API calls.
- Respect `prefers-reduced-motion`.
