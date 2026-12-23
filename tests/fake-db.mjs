// A stand-in for the artifact's `db` and `user` capabilities: the methods and shapes that sync.js uses, with the
// delivery rules of the real types. It imports nothing, so the smoke flow `sync` can load it in the page.
//
//   const fake = makeFake()         fake.db, fake.user: what claude.use('db') and claude.use('user') give
//   fake.device()                   { db, user } of a second device of the same learner, on the same data
//
// A page's own write shows at once in its snapshots (hasPendingWrites true) and is taken back when it fails; the other
// devices hear of it when the server has it. A document that did not change stays the same frozen object.
const LIMIT = 262144;
const copy = (x) => JSON.parse(JSON.stringify(x));
const wait = (ms) => new Promise((done) => { if (ms) setTimeout(done, ms); else done(); });
const freeze = (x) => { if (x && typeof x === 'object') { Object.values(x).forEach(freeze); Object.freeze(x); } return x; };

export function makeFake({ id = 'u1' } = {}) {
  const server = new Map(); // path -> body as JSON
  const open = new Set();   // listeners
  const flying = new Map(); // path -> writes on their way
  let firstWait = 0, cachedFirst = false, writeTime = 0, answerTime = 0, failures = [], who = id;

  const fake = {
    writes: [], // { doc, path, data } in the order they were asked for, the failed ones too
    maxInFlight: 0,
    overlapped: 0, // writes to a document that still had one on its way
    opened: 0,
    get listeners() { return open.size; },
    /** Hold back the first server snapshot of every listener opened from now on. */
    delay(ms) { firstWait = ms; },
    /** Listeners opened from now on first get an empty snapshot that is only from the cache. */
    cacheOnlyFirst() { cachedFirst = true; },
    /** How long a write takes to reach the server, and how long the page then waits to hear of it. */
    slowWrites(ms, answer = 0) { writeTime = ms; answerTime = answer; },
    failNextWrite(n, code = 'unavailable') { for (let i = 0; i < n; i++) failures.push(code); },
    /** Every open listener ends with this error. */
    endListener(error) { for (const l of [...open]) { open.delete(l); l.error?.({ message: 'ended by the test', ...error }); } },
    /** Another device has written a document. */
    remoteSet(docId, data) { server.set(`data/users/${id}/${docId}`, JSON.stringify(data)); announce(); },
    remoteGet(docId) { const s = server.get(`data/users/${id}/${docId}`); return s && JSON.parse(s); },
    /** The connection is gone for a moment: a cached snapshot, then one from the server with nothing new in it. */
    blink() { for (const l of [...open]) if (l.answered) { deliver(l, true); deliver(l, false); } },
    noIdentity() { who = null; },
    device,
  };

  function announce() { for (const l of [...open]) if (l.answered) deliver(l, false); }

  function deliver(l, fromCache) {
    if (!open.has(l)) return;
    const seen = new Map();
    if (!fromCache || l.answered) for (const [path, body] of server) if (path.startsWith(l.path + '/')) seen.set(path.slice(l.path.length + 1), { body, pending: false });
    for (const [path, body] of l.own) if (path.startsWith(l.path + '/')) seen.set(path.slice(l.path.length + 1), { body, pending: true });
    const before = l.docs;
    const changes = [];
    l.docs = new Map([...seen].sort(([a], [b]) => (a < b ? -1 : 1)).map(([docId, { body, pending }]) => {
      const old = before.get(docId);
      if (old && old.body === body && old.pending === pending) return [docId, old];
      const data = freeze(JSON.parse(body));
      const doc = Object.freeze({ id: docId, exists: true, data: () => data, metadata: Object.freeze({ fromCache, hasPendingWrites: pending }) });
      if (!old || old.body !== body) changes.push({ type: old ? 'modified' : 'added', doc }); // a write that is confirmed is no change
      return [docId, { body, pending, doc }];
    }));
    for (const [docId, old] of before) if (!l.docs.has(docId)) changes.push({ type: 'removed', doc: old.doc });
    const docs = [...l.docs.values()].map((d) => d.doc);
    l.next(Object.freeze({
      docs, size: docs.length, empty: !docs.length, docChanges: () => changes,
      metadata: Object.freeze({ fromCache, hasPendingWrites: [...l.docs.values()].some((d) => d.pending) }),
    }));
  }

  function device() {
    const own = new Map(); // this device's writes that the server has not confirmed: path -> body
    const echo = () => { for (const l of [...open]) if (l.own === own) deliver(l, !l.answered); };

    function set(path, data) {
      if (!data || typeof data !== 'object' || Array.isArray(data)) return Promise.reject({ code: 'invalid_argument', message: 'not an object' });
      const body = JSON.stringify(data);
      const docId = path.split('/').pop();
      fake.writes.push({ doc: docId, path, data: copy(data) });
      if (flying.get(path)) fake.overlapped++;
      flying.set(path, (flying.get(path) || 0) + 1);
      fake.maxInFlight = Math.max(fake.maxInFlight, [...flying.values()].reduce((a, b) => a + b, 0));
      const code = failures.shift() || (new TextEncoder().encode(body).length > LIMIT ? 'invalid_argument' : null);
      own.set(path, body);
      queueMicrotask(echo);
      return wait(writeTime).then(() => {
        flying.set(path, flying.get(path) - 1);
        if (own.get(path) === body) own.delete(path);
        if (code) {
          setTimeout(echo, 10); // the page's own snapshots take the write back, after the refusal
          throw { code, message: 'refused by the test' };
        }
        server.set(path, body);
        queueMicrotask(announce);
        return wait(answerTime);
      });
    }

    function collection(path) {
      const parts = String(path).split('/');
      if (parts.length % 2 === 0) throw new TypeError(`a collection path has an odd number of segments: ${path}`);
      if (parts.length !== 3 || parts[0] !== 'data' || parts[1] !== 'users' || !/^[\w.~:@+-]+$/.test(parts[2])) throw new TypeError(`not this learner's part of the database: ${path}`);
      return Object.freeze({
        path,
        doc: (docId) => Object.freeze({ id: docId, path: `${path}/${docId}`, set: (data) => set(`${path}/${docId}`, data) }),
        onSnapshot(next, error) {
          const l = { path, next, error, own, docs: new Map(), answered: false };
          open.add(l);
          fake.opened++;
          const answer = () => { l.answered = true; deliver(l, false); };
          if (cachedFirst) queueMicrotask(() => deliver(l, true));
          if (firstWait) setTimeout(answer, firstWait); else queueMicrotask(answer);
          return () => { open.delete(l); };
        },
      });
    }
    return { db: Object.freeze({ collection }), user: Object.freeze({ id: async () => who }) };
  }

  return Object.defineProperties(fake, Object.getOwnPropertyDescriptors(device()));
}
