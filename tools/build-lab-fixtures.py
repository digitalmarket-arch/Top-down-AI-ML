#!/usr/bin/env python3
"""Reference numbers for the maths inside the site's labs.

Writes tests/fixtures/labs-reference.json. Each lab module (site/js/labs/<id>.js) exports a `model` object of
pure functions; tests/labs.test.mjs feeds it the inputs stored here and compares with the outputs stored here.
The definitions each function must follow are in the website design spec, section "Labs".

Run:  python3 tools/build-lab-fixtures.py      (needs NumPy)
"""
import json
import math
import os

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = {}


def r(x, nd=10):
    if isinstance(x, (list, tuple)):
        return [r(v, nd) for v in x]
    if isinstance(x, np.ndarray):
        return r(x.tolist(), nd)
    if isinstance(x, (float, np.floating)):
        return round(float(x), nd)
    if isinstance(x, (np.integer,)):
        return int(x)
    return x


# ---- lab-line-fit: mean squared error of y = m*x + c and gradient descent on (m, c) ----
pts = [[1, 2], [2, 3], [3, 5]]


def mse(pts, m, c):
    return sum((y - (m * x + c)) ** 2 for x, y in pts) / len(pts)


def grad(pts, m, c):
    n = len(pts)
    dm = sum(-2 * x * (y - (m * x + c)) for x, y in pts) / n
    dc = sum(-2 * (y - (m * x + c)) for x, y in pts) / n
    return [dm, dc]


m, c, lr, steps = 0.0, 0.0, 0.1, []
for _ in range(3):
    g = grad(pts, m, c)
    m, c = m - lr * g[0], c - lr * g[1]
    steps.append({'grad': r(g), 'm': r(m), 'c': r(c), 'mse': r(mse(pts, m, c))})
out['lab-line-fit'] = {'pts': pts, 'start': {'m': 0, 'c': 0, 'mse': r(mse(pts, 0, 0)), 'grad': r(grad(pts, 0, 0))}, 'lr': lr, 'steps': steps}

# ---- lab-threshold: positive when score >= t; profit = tp*gain - (tp+fp)*cost ----
scores = [0.9, 0.8, 0.7, 0.6, 0.55, 0.4, 0.3, 0.2, 0.15, 0.05]
labels = [1, 1, 0, 1, 0, 1, 0, 0, 0, 0]
cases = []
for t in (0.5, 0.75, 0.25):
    tp = sum(1 for s, y in zip(scores, labels) if s >= t and y == 1)
    fp = sum(1 for s, y in zip(scores, labels) if s >= t and y == 0)
    fn = sum(1 for s, y in zip(scores, labels) if s < t and y == 1)
    tn = sum(1 for s, y in zip(scores, labels) if s < t and y == 0)
    cases.append({'t': t, 'cm': {'tp': tp, 'fp': fp, 'fn': fn, 'tn': tn},
                  'precision': r(tp / (tp + fp)), 'recall': r(tp / (tp + fn)), 'accuracy': r((tp + tn) / len(labels)),
                  'profit': tp * 2000 - (tp + fp) * 150})
out['lab-threshold'] = {'scores': scores, 'labels': labels, 'gain': 2000, 'cost': 150, 'cases': cases}

# ---- lab-overfit: least-squares polynomial, coefficients in increasing power ----
fits = []
for xs, ys, deg in (([0, 1, 2, 3], [1, 3, 5, 7], 1), ([-1, 0, 1, 2], [2, 1, 2, 5], 2), ([0, 1, 2, 3, 4], [1, 2, 0, 5, 3], 2)):
    co = np.polynomial.polynomial.polyfit(xs, ys, deg)
    pred = np.polynomial.polynomial.polyval(np.array(xs, float), co)
    fits.append({'xs': xs, 'ys': ys, 'degree': deg, 'coeffs': r(co, 8), 'mse': r(float(np.mean((pred - np.array(ys)) ** 2)), 8)})
out['lab-overfit'] = {'fits': fits}

# ---- lab-neuron ----
sig = lambda z: 1 / (1 + math.exp(-z))
out['lab-neuron'] = {'sigmoid': [[z, r(sig(z))] for z in (0, 2, -2, 0.5)],
                     'out': [{'w': [1, -1], 'b': 0.5, 'x': [2, 1], 'y': r(sig(1 * 2 - 1 * 1 + 0.5))},
                             {'w': [0.5, 2], 'b': -1, 'x': [1, 1], 'y': r(sig(0.5 + 2 - 1))}]}

# ---- lab-backprop: two fixed graphs ----
a, b, c_, f = 2.0, -3.0, 10.0, -2.0
e = a * b
d = e + c_
L = d * f
chain = {'in': {'a': a, 'b': b, 'c': c_, 'f': f}, 'forward': {'e': e, 'd': d, 'L': L},
         'grad': {'L': 1.0, 'd': f, 'f': d, 'e': f, 'c': f, 'a': b * f, 'b': a * f}}
x1, x2, w1, w2, bb = 2.0, 0.0, -3.0, 1.0, 6.8813735870195432
n = x1 * w1 + x2 * w2 + bb
o = math.tanh(n)
dn = 1 - o * o
neuron = {'in': {'x1': x1, 'x2': x2, 'w1': w1, 'w2': w2, 'b': bb}, 'forward': {'n': r(n), 'o': r(o)},
          'grad': {'o': 1.0, 'n': r(dn), 'b': r(dn), 'w1': r(x1 * dn), 'w2': r(x2 * dn), 'x1': r(w1 * dn), 'x2': r(w2 * dn)}}
out['lab-backprop'] = {'chain': chain, 'neuron': neuron}

# ---- lab-optimizers: f(x, y) = 0.5 * (x^2 + 20 y^2) ----
gf = lambda p: np.array([p[0], 20 * p[1]])
p0 = np.array([1.0, 1.0])
sgd1 = p0 - 0.05 * gf(p0)
v = np.zeros(2)
pm = p0.copy()
mom = []
for _ in range(2):
    v = 0.9 * v + gf(pm)
    pm = pm - 0.05 * v
    mom.append(r(pm))
b1, b2, eps, lra = 0.9, 0.999, 1e-8, 0.1
mm, vv, pa, adam = np.zeros(2), np.zeros(2), p0.copy(), []
for t in (1, 2):
    g = gf(pa)
    mm = b1 * mm + (1 - b1) * g
    vv = b2 * vv + (1 - b2) * g * g
    pa = pa - lra * (mm / (1 - b1 ** t)) / (np.sqrt(vv / (1 - b2 ** t)) + eps)
    adam.append(r(pa))
out['lab-optimizers'] = {'surface': 'f(x, y) = 0.5 * (x^2 + 20 * y^2)', 'start': [1, 1], 'grad_at_start': r(gf(p0)),
                         'sgd': {'lr': 0.05, 'after1': r(sgd1)},
                         'momentum': {'lr': 0.05, 'beta': 0.9, 'rule': 'v = beta*v + g; p = p - lr*v', 'after': mom},
                         'adam': {'lr': lra, 'b1': b1, 'b2': b2, 'eps': eps, 'after': adam}}

# ---- lab-conv: valid cross-correlation (no kernel flip), row-major ----
img = np.arange(16, dtype=float).reshape(4, 4)
img2 = np.array([[0, 0, 9, 9], [0, 0, 9, 9], [0, 0, 9, 9], [0, 0, 9, 9]], float)


def conv(im, k):
    k = np.array(k, float)
    h, w = im.shape
    return [[float((im[i:i + 3, j:j + 3] * k).sum()) for j in range(w - 2)] for i in range(h - 2)]


kern = {'vertical_edge': [[1, 0, -1], [1, 0, -1], [1, 0, -1]], 'identity': [[0, 0, 0], [0, 1, 0], [0, 0, 0]],
        'sharpen': [[0, -1, 0], [-1, 5, -1], [0, -1, 0]]}
out['lab-conv'] = {'cases': [{'w': 4, 'h': 4, 'img': r(im.flatten()), 'kernel': k, 'name': name, 'out': r(np.array(conv(im, k)).flatten())}
                             for im in (img, img2) for name, k in kern.items()]}

# ---- lab-kmeans: ties to the lower index; an empty cluster keeps its centroid ----
P = np.array([[1, 1], [1.5, 2], [3, 4], [5, 7], [3.5, 5], [4.5, 5]], float)
C = np.array([[1, 1], [1.5, 2]], float)
its = []
for _ in range(3):
    dist = ((P[:, None, :] - C[None, :, :]) ** 2).sum(-1)
    lab = dist.argmin(1)
    C = np.array([P[lab == k].mean(0) if (lab == k).any() else C[k] for k in range(len(C))])
    inertia = float(((P - C[lab]) ** 2).sum())
    its.append({'labels': r(lab.tolist()), 'centroids': r(C), 'inertia': r(inertia)})
out['lab-kmeans'] = {'points': r(P), 'start': [[1, 1], [1.5, 2]], 'iterations': its}

# ---- lab-vectors ----
vec = []
for a_, b_ in (([3, 4], [4, 3]), ([1, 0], [0, 1]), ([2, 1], [-2, -1]), ([1, 2, 2], [2, 0, 1])):
    A, B = np.array(a_, float), np.array(b_, float)
    cs = float(A @ B / (np.linalg.norm(A) * np.linalg.norm(B)))
    vec.append({'a': a_, 'b': b_, 'dot': r(float(A @ B)), 'norm_a': r(float(np.linalg.norm(A))), 'norm_b': r(float(np.linalg.norm(B))),
                'cosine': r(cs), 'angle_deg': r(math.degrees(math.acos(max(-1, min(1, cs)))), 6)})
out['lab-vectors'] = {'cases': vec}

# ---- lab-softmax ----
logits = np.array([2.0, 1.0, 0.0, -1.0])


def softmax(z, T=1.0):
    z = np.array(z, float) / T
    z = z - z.max()
    ez = np.exp(z)
    return ez / ez.sum()


p = softmax(logits)
order = np.argsort(-p, kind='stable')
topk = np.zeros_like(p)
topk[order[:2]] = p[order[:2]]
topk /= topk.sum()
cum, keep = 0.0, []
for i in order:
    keep.append(int(i))
    cum += p[i]
    if cum >= 0.9:
        break
topp = np.zeros_like(p)
topp[keep] = p[keep]
topp /= topp.sum()
out['lab-softmax'] = {'logits': r(logits), 'T1': r(p), 'T0_5': r(softmax(logits, 0.5)), 'T2': r(softmax(logits, 2.0)),
                      'topK': {'k': 2, 'probs': r(topk)}, 'topP': {'p': 0.9, 'kept': keep, 'probs': r(topp)},
                      'rule_topP': 'keep the most likely tokens, in order, until their total reaches p; then renormalise'}

# ---- lab-tokenizer ----
def bpe_train(ids, n):
    ids = list(ids)
    merges = []
    for k in range(n):
        stats = {}
        for pair in zip(ids, ids[1:]):
            stats[pair] = stats.get(pair, 0) + 1
        if not stats:
            break
        best = max(stats, key=stats.get)  # ties: the pair seen first
        new = 256 + k
        res, i = [], 0
        while i < len(ids):
            if i < len(ids) - 1 and (ids[i], ids[i + 1]) == best:
                res.append(new)
                i += 2
            else:
                res.append(ids[i])
                i += 1
        ids = res
        merges.append([best[0], best[1], new])
    return ids, merges


txt = 'aaabdaaabac'
ids, merges = bpe_train(list(txt.encode()), 3)
word = 'नमस्ते'
hi_ids, hi_merges = bpe_train(list('कमल कमला कमलेश'.encode()), 4)
out['lab-tokenizer'] = {
    'utf8': [{'text': t, 'bytes': list(t.encode()), 'codePoints': [ord(ch) for ch in t]} for t in (word, 'की', 'AI')],
    'graphemes': [{'text': 'कमल', 'count': 3}, {'text': 'की', 'count': 1}, {'text': 'AI', 'count': 2}],
    'graphemes_note': 'Conjuncts such as स्ते are one cluster in new browsers and two in older ones; show what Intl.Segmenter returns and do not test it.',
    'bpe': [{'text': txt, 'merges': 3, 'table': merges, 'ids': ids},
            {'text': 'कमल कमला कमलेश', 'merges': 4, 'table': hi_merges, 'ids': hi_ids}],
    'rule_bpe': 'count adjacent pairs; merge the most frequent; ties go to the pair that appears first in the sequence; new ids start at 256; merge left to right without overlap',
}

# ---- lab-bigram: '.' marks start and end; characters sorted with '.' first ----
names = ['ana', 'anu']
chars = ['.'] + sorted(set(''.join(names)))
ix = {ch: i for i, ch in enumerate(chars)}
N = np.zeros((len(chars), len(chars)), int)
pairs = []
for nm in names:
    s = '.' + nm + '.'
    for x, y in zip(s, s[1:]):
        N[ix[x], ix[y]] += 1
        pairs.append((ix[x], ix[y]))
Pm = N / N.sum(1, keepdims=True)
nll = -float(np.mean([math.log(Pm[x, y]) for x, y in pairs]))
N1 = N + 1
P1 = N1 / N1.sum(1, keepdims=True)
nll1 = -float(np.mean([math.log(P1[x, y]) for x, y in pairs]))
out['lab-bigram'] = {'names': names, 'chars': chars, 'counts': N.tolist(), 'probs': r(Pm), 'nll': r(nll),
                     'smooth1': {'probs': r(P1), 'nll': r(nll1)}}

# ---- lab-first-model: the same bigram model, learned by gradient descent on a table of logits ----
W = np.zeros((len(chars), len(chars)))
xs = np.array([x for x, _ in pairs])
ys = np.array([y for _, y in pairs])
losses = []
for step in range(400):
    lg = W[xs]
    lg = lg - lg.max(1, keepdims=True)
    pr = np.exp(lg)
    pr /= pr.sum(1, keepdims=True)
    loss = -float(np.mean(np.log(pr[np.arange(len(xs)), ys])))
    if step in (0, 1, 10, 100, 399):
        losses.append([step, r(loss, 8)])
    pr[np.arange(len(xs)), ys] -= 1
    G = np.zeros_like(W)
    np.add.at(G, xs, pr / len(xs))
    W -= 5.0 * G
out['lab-first-model'] = {'names': names, 'chars': chars, 'lr': 5.0, 'init': 'all logits 0',
                          'loss_before_step': losses, 'count_model_nll': r(nll),
                          'rule': 'logits = W[x]; p = softmax(logits); loss = mean(-log p[y]); W[x] -= lr * (p - onehot(y)) / n, summed over the batch'}

# ---- lab-attention: scores = Q K^T / sqrt(d); causal mask hides later tokens ----
Q = np.array([[1, 0], [0, 1], [1, 1]], float)
K = np.array([[1, 0], [1, 1], [0, 1]], float)
V = np.array([[1, 2], [3, 4], [5, 6]], float)
sc = Q @ K.T / math.sqrt(2)


def rows_softmax(S):
    S = S - S.max(1, keepdims=True)
    E = np.exp(S)
    return E / E.sum(1, keepdims=True)


w_full = rows_softmax(sc)
masked = np.where(np.tril(np.ones((3, 3))) == 1, sc, -np.inf)
w_causal = rows_softmax(masked)
out['lab-attention'] = {'Q': r(Q), 'K': r(K), 'V': r(V), 'scores': r(sc), 'weights': r(w_full), 'out': r(w_full @ V),
                        'causal': {'weights': r(w_causal), 'out': r(w_causal @ V)}}

# ---- lab-diffusion: abar[t] for t = 1..T ----
T = 1000
lin = np.linspace(1e-4, 0.02, T)
ab_lin = np.cumprod(1 - lin)
s = 0.008
fcos = lambda t: math.cos(((t / T) + s) / (1 + s) * math.pi / 2) ** 2
ab_cos_raw = np.array([fcos(t) / fcos(0) for t in range(T + 1)])
beta_cos = np.clip(1 - ab_cos_raw[1:] / ab_cos_raw[:-1], 0, 0.999)
ab_cos = np.cumprod(1 - beta_cos)
ts = [1, 250, 500, 750, 1000]
out['lab-diffusion'] = {'T': T, 't': ts,
                        'linear': {'beta_first': 1e-4, 'beta_last': 0.02, 'abar': [float(f'{ab_lin[t - 1]:.8g}') for t in ts]},
                        'cosine': {'s': s, 'beta_max': 0.999, 'abar': [float(f'{ab_cos[t - 1]:.8g}') for t in ts]},
                        'noisy': {'x0': 0.8, 'eps': -0.5, 'abar': 0.5, 'x': r(math.sqrt(0.5) * 0.8 + math.sqrt(0.5) * -0.5)},
                        'rule': 'x_t = sqrt(abar_t) * x_0 + sqrt(1 - abar_t) * eps'}

# ---- lab-nn-playground: 2 inputs -> 2 tanh units -> 1 sigmoid output; loss = mean binary cross-entropy ----
W1 = np.array([[0.5, -0.3], [0.8, 0.2]])
b1 = np.array([0.1, -0.1])
W2 = np.array([1.0, -1.5])
b2 = 0.05
Xn = np.array([[1.0, 2.0], [-1.0, 0.5]])
yn = np.array([1.0, 0.0])


def nn_pass(W1, b1, W2, b2):
    H = np.tanh(Xn @ W1.T + b1)
    pz = 1 / (1 + np.exp(-(H @ W2 + b2)))
    loss = float(-np.mean(yn * np.log(pz) + (1 - yn) * np.log(1 - pz)))
    dz = (pz - yn) / len(yn)
    dpre = np.outer(dz, W2) * (1 - H * H)
    return H, pz, loss, {'W1': dpre.T @ Xn, 'b1': dpre.sum(0), 'W2': H.T @ dz, 'b2': float(dz.sum())}


Hn, pn, ln, gn = nn_pass(W1, b1, W2, b2)
lrn = 0.5
_, _, ln2, _ = nn_pass(W1 - lrn * gn['W1'], b1 - lrn * gn['b1'], W2 - lrn * gn['W2'], b2 - lrn * gn['b2'])
out['lab-nn-playground'] = {'net': {'W1': r(W1), 'b1': r(b1), 'W2': r(W2), 'b2': b2, 'activation': 'tanh'},
                            'X': r(Xn), 'y': r(yn), 'hidden': r(Hn), 'p': r(pn), 'loss': r(ln),
                            'grads': {k: r(v) for k, v in gn.items()}, 'lr': lrn, 'loss_after_one_step': r(ln2),
                            'rule': 'h = tanh(W1 x + b1); p = sigmoid(W2 . h + b2); loss = mean(-(y log p + (1-y) log(1-p))); W1[j][i] is the weight from input i to hidden unit j'}

# ---- lab-pixels ----
out['lab-pixels'] = {'gray': [0, 128, 255, 255], 'mean': 159.5, 'min': 0, 'max': 255, 'threshold': {'t': 128, 'out': [0, 1, 1, 1]},
                     'rule_threshold': '1 when value >= t'}

path = os.path.join(ROOT, 'tests', 'fixtures', 'labs-reference.json')
os.makedirs(os.path.dirname(path), exist_ok=True)
with open(path, 'w', encoding='utf-8') as fh:
    json.dump(out, fh, ensure_ascii=False, indent=1)
    fh.write('\n')
print(f'{len(out)} labs with reference numbers -> {os.path.relpath(path, ROOT)}')
for k in ('lab-line-fit', 'lab-kmeans', 'lab-softmax', 'lab-tokenizer', 'lab-bigram', 'lab-first-model', 'lab-attention', 'lab-diffusion', 'lab-optimizers'):
    print(k, json.dumps(out[k], ensure_ascii=False)[:700])
