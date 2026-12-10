# AI Research Assistant — UI/UX Design Pack

This pack is a stack-independent design handoff for turning the Faculty Workshop notebook into a web application.

## Included
- `design-spec.md` — product goals, user journeys, screen-by-screen specifications, interaction and accessibility guidance.
- `component-guidelines.md` — reusable components, states, copy and behavior.
- `design-tokens.json` — starter color, typography, spacing, radius and shadow tokens.
- `wireframes.svg` — editable vector wireframes for the main workspace, run progress, and results.
- `prototype.html` — static, responsive visual prototype (front-end only; no live API/LLM integration).

## Product scope represented
The design reflects the current notebook:
- arXiv + Crossref public metadata retrieval
- bounded planner and allowlisted tool router
- maximum two search rounds (initial + one refinement)
- evidence pack and source-grounded analyst/writer
- DOI lookup and title similarity warning using Crossref
- paper comparison and execution trace
- API-only mode when the Groq LLM is not enabled

## Important implementation notes
1. This is a design prototype, not a production-ready research service.
2. Do not put Groq credentials in browser code or local storage. Send secrets to a protected backend and store them in a secret manager.
3. The notebook analyses metadata and abstracts; it does not bypass paywalls or guarantee full-text access.
4. A DOI lookup verifies metadata presence/title similarity only. It does not establish paper quality or scientific validity.
5. Search results are not exhaustive and do not constitute a systematic literature review.
6. The prototype contains sample placeholder content. Replace it with API results from the backend.

## Suggested build sequence
1. Implement backend API wrappers and normalized paper schema.
2. Build the workspace and research run states with mocked data.
3. Connect the bounded agent service and expose structured progress events.
4. Add result tabs, export, DOI checks and trace panel.
5. Add authentication, key management, rate limiting, audit logging and deployment hardening.
