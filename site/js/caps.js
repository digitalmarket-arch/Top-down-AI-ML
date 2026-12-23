// The only file that asks the host for a capability (`claude.use`). Outside Claude every answer is null.
const asked = new Map();

function ask(name) {
  if (asked.has(name)) return asked.get(name);
  if (!window.claude || typeof window.claude.use !== 'function') return Promise.resolve(null);
  const answer = (async () => window.claude.use(name))().then((c) => c || null, () => null);
  asked.set(name, answer);
  return answer;
}

/**
 * The capability `name`, or null when the host has none, refuses, or has not answered after `ms`.
 * `cap(name, Infinity)` waits without a limit: a caller that was told null can still take a late answer.
 */
export function cap(name, ms = 60000) {
  const answer = ask(name);
  if (ms === Infinity) return answer;
  return new Promise((done) => {
    const timer = setTimeout(() => done(null), ms);
    answer.then((c) => { clearTimeout(timer); done(c); });
  });
}
