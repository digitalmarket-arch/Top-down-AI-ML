# Workflow scripts used while planning

Starting points for running several agents in parallel. They were written for one session; read and adapt them
before use (paths, module lists, the number of agents).

- `write-course-modules.js`: one writer per module, then checks and an independent reviewer (see `../GUIDE.md`).
- `resource-library-hinglish.js`: turned the English resource registry into the Hinglish entries of `../resources.hi/`.
- `audit-site-code.js`: the read-only audit of the site code that produced
  `docs/superpowers/specs/2026-12-23-site-code-reference.md` and `tests/course.test.mjs`.

Scratch files go to `/tmp/ai-sadhana-scratch`, never into the repository.
