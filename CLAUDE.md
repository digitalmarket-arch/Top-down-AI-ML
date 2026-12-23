# AI साधना

A Hinglish AI/ML course for one learner, and the website that carries it.

- Course plan (for the learner, in Hinglish): `docs/course-plan.md`. It is generated: edit
  `tools/authoring/course-plan.template.md` (prose) or `tools/authoring/briefs.json` (modules), then run
  `python3 tools/build-course-plan.py`.
- Website design: `docs/superpowers/specs/2026-12-23-ai-sadhana-website-design.md` (Part A for the owner, Part B
  for the builder).
- Website build plan, to be followed task by task: `docs/superpowers/plans/2026-12-23-ai-sadhana-website.md`.
- Reference of the existing site code: `docs/superpowers/specs/2026-12-23-site-code-reference.md`.
- Rules for writing a module: `tools/authoring/GUIDE.md`.

The owner is a beginner with no coding background. Write to them in simple Hinglish (Devanagari sentences,
technical terms in English), explain jargon, use Indian context (₹, GST) and be direct.

Checks: `npm run check` (content and resources), `npm test` (every unit test; all pass since Task 2 of the build plan
fixed the defects of the design document, section B14), `node tools/check-ids.mjs` (no published id may disappear) and
`node tests/smoke/run.cjs` (the site in a headless browser; `--only <names>` for some flows). The code itself is
described in `docs/superpowers/specs/2026-12-23-site-code-reference.md`.
