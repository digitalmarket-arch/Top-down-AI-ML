# Research notes (web research done on 2026-12-23)

These notes are the course's fact base for things that change: prices, quotas, versions, licences, availability.
Confidence labels come from the research. Treat `medium` and `low` as unconfirmed: say so to the learner and
tell them where to check. Never state a rupee price or a free quota as permanent.


## tools-costs-india

The whole course can run at zero rupees on an ordinary laptop: Google Colab (free T4, Gemini built in, new Learn Mode tutor) as the daily notebook, Kaggle Notebooks (two T4s, about 30 GPU hours a week) for longer training, Anki with FSRS for retention, free ChatGPT Study Mode / Gemini Guided Learning / Claude (asked to act as a Socratic tutor) as tutors, Gemini Notebook (formerly NotebookLM) for Hindi audio overviews, and Streamlit Community Cloud plus GitHub for deployment. No local GPU is needed.

Several things older guides state are now wrong: Hugging Face no longer gives free CPU Spaces for Gradio/Docker apps (2026), SageMaker Studio Lab closed to new users (30 Jul 2026), Kaggle reportedly retired the P100 (Sep 2026), Coursera removed free audit (Aug 2025), the Jio-Gemini and free ChatGPT Go offers have ended, Claude now has rupee pricing, and Colab compute is bundled into Google AI plans.

Best paid value: one ₹399/month AI plan (Google AI Plus or ChatGPT Go, both rupee-priced), pay-as-you-go Colab units only in heavy-training months (about ₹950 per 100 units, estimate), and about ₹4,900 one-time on three books. Typical spend: ₹399 to ₹800 a month.

Hindi access is real but uneven: YouTube auto-dubbing now covers Hindi with Expressive Speech; ChatGPT Study Mode supports 11 Indian languages; Coursera's AI dubbing does not include Hindi. Khanmigo learner accounts are US-only.

Not everything could be confirmed: Google does not publish a rupee price for Colab Pro, the AnkiMobile India price was not found, and several quotas come from third-party trackers. All prices were checked on 23 Dec 2026 via search results only, so re-check each at the checkout page.

### Key recommendations

- Spine toolchain at zero cost: Colab (daily work) + Kaggle (long GPU runs, backup) + GitHub (save everything) + Anki with FSRS switched on + one free AI tutor in its learning mode. Set all accounts up in week 1, including Kaggle phone verification.
- Do not buy a GPU laptop. Any laptop with 8 GB RAM (16 GB is comfortable), an SSD, Chrome and stable broadband is enough; free cloud T4s have 16 GB VRAM, more than most gaming laptops under about Rs 1 lakh.
- Do not plan deployment around free Hugging Face Gradio CPU Spaces: they now need PRO (US$9/month). Use Streamlit Community Cloud as the free default, Gradio share links (1 week) for quick demos from Colab, and at most 2 free ZeroGPU Spaces for model demos.
- Paid upgrades in order of value: (1) one Rs 399/month AI plan - Google AI Plus or ChatGPT Go; (2) Colab pay-as-you-go units only when a project needs them; (3) three printed books, about Rs 4,900 one-time (Geron PyTorch edition, StatQuest Illustrated Guide, Make It Stick).
- Prefer rupee-priced plans paid by UPI or through Play/App Store billing. Avoid foreign-currency recurring card subscriptions where possible; under RBI e-mandate rules renewals often fail, and RuPay cards cannot set up mandates on Stripe-billed services.
- Teach checkpointing early (save models to Google Drive / Kaggle outputs). Free Colab GPUs are not guaranteed and sessions disconnect; Kaggle is the fallback when Colab refuses a GPU.
- Use Colab's Learn Mode and the chat tutors' study modes by default so the AI guides instead of writing the code; this protects the 'deep understanding' goal for a zero-coding beginner.
- For English-only lectures, use YouTube's Hindi auto-dub audio track or auto-translated captions as a first pass, then rewatch key parts in English; technical terms should stay in English in the learner's notes and Anki cards.
- Have the learner write their own Anki cards (one idea per card) rather than import shared ML decks; shared decks found were niche or unvetted.
- Skip reseller 'cheap Colab Pro / Coursera Plus' shared-account sites; they are unaffiliated and risk account loss.
- Re-verify five volatile facts when the course starts: Colab Pro rupee price, whether Google AI Plus in India includes Colab units, HF Spaces free rules, Kaggle weekly quota, and Coursera pricing.

### Questions and answers

- Q: 1a. Recommended zero-rupee toolchain for the whole course
  A [high]: Notebooks: Google Colab free (T4, Gemini + Learn Mode) daily; Kaggle Notebooks (2x T4, ~30 h/week, 12 h sessions) for long runs; Lightning AI free credits as third option. Code: GitHub. Retention: Anki desktop + AnkiDroid + AnkiWeb sync, FSRS enabled manually. Tutors: free ChatGPT Study Mode, Gemini Guided Learning, Claude asked to act as a Socratic tutor; Gemini Notebook (formerly NotebookLM) for Hindi audio overviews. Deploy: Streamlit Community Cloud, Gradio share links, GitHub Pages, up to 2 ZeroGPU Spaces. Books: Chollet 3rd edition free online.
- Q: 1b. The 2-3 paid upgrades with most value per rupee, and total monthly INR cost
  A [medium]: (1) One AI plan at Rs 399/month: Google AI Plus (Gemini limits, NotebookLM, reportedly 50 Colab units) or ChatGPT Go (UPI). (2) Colab pay-as-you-go: US$9.99 per 100 units, roughly Rs 950 (estimate), only in heavy-training months. (3) Books once: Geron ~Rs 3,078 + StatQuest ~Rs 1,377 + Make It Stick ~Rs 404 = ~Rs 4,900. Monthly: Rs 399 lean; ~Rs 800 with both AI plans; ~Rs 1,750 in a heavy-GPU month. Claude Pro (~Rs 2,000-2,399) and Math Academy (~Rs 4,650) are optional extras.
- Q: 2a. Pain points for Indian users: payments and tax, with workarounds
  A [medium]: RBI's E-mandate Framework (21 Apr 2026) makes recurring foreign card charges fail without a registered mandate; Stripe supports mandates only on Visa/Mastercard, so RuPay fails. Workarounds: choose rupee-priced plans (ChatGPT Go/Plus accept UPI; Google and Claude bill in INR), pay via Play/App Store, or use prepaid top-ups (Colab pay-as-you-go, JarvisLabs, E2E wallets). 18% GST applies: ChatGPT and Google prices are reported inclusive; Claude reports conflict; Indian GPU clouds quote prices excluding GST.
- Q: 2b. Pain points: phone verification, regional availability, GPU availability
  A [medium]: Kaggle needs phone verification for GPU; use a normal carrier SIM (VoIP numbers fail) and retry later if the SMS stalls. Lightning AI also verifies phone. Colab free GPUs are not guaranteed and throttle after heavy use: checkpoint to Drive and fall back to Kaggle. Not available to this learner: Khanmigo learner accounts (US only), free Colab Pro for students (US only), Coursera AI dubbing in Hindi, SageMaker Studio Lab (closed to new users), India student Google offers (college email needed).
- Q: 3a. What changed in the last 12 months that older guides get wrong: compute and hosting
  A [medium]: Hugging Face: free accounts can no longer create Gradio/Docker CPU Spaces (quota 0, HTTP 402; enforced ~Jul 2026, docs updated 29 Sep 2026). SageMaker Studio Lab closed to new users 30 Jul 2026. Kaggle reportedly retired the P100 on 15 Sep 2026 (T4 x2 only). Colab units are bundled into Google AI plans (22 Sep 2026) and Colab gained Learn Mode (8 Apr 2026). JarvisLabs repriced on 5 Oct 2026 and dropped A5000/A6000; E2E repriced 1 Jul 2026. Streamlit apps now sleep after 12 hours.
- Q: 3b. What changed: AI plans, offers, courses, language access
  A [medium]: Claude got rupee pricing (Jul 2026). Free ChatGPT Go year ended 21 Jan 2026; the Jio Google AI Pro offer closed (Oct-Nov 2026). Google AI Plus is Rs 399 (intro Rs 199 gone). Coursera free audit ended Aug 2025: only the first module previews free. YouTube auto-dubbing went to all users with 27 languages and Hindi Expressive Speech (Feb 2026). Geron's book is now a PyTorch edition; Chollet's 3rd edition is free online. AWS free tier is now US$100-200 credits for 6 months.
- Q: Laptop guidance: minimum specs, local GPU, Apple Silicon
  A [medium]: With cloud notebooks the laptop is only a browser: 8 GB RAM minimum, 16 GB comfortable, SSD, current Chrome, stable broadband. A local GPU is not worth buying for learning; free T4s offer 16 GB VRAM. Apple Silicon is fine: PyTorch runs on the MPS backend for small models, some operations are unsupported and need CPU fallback, and current MacBook Airs ship with 16 GB. Keep course code on Colab so results match the lessons. This is partly judgement; 2026 benchmarks were not found.
- Q: Which AI tutors have genuinely useful Hindi/Hinglish capability
  A [low]: ChatGPT Study Mode officially launched with 11 Indian languages and is free. Google says Gemini and NotebookLM work in about 10 Indian languages and India is the top Guided Learning user. Claude supports Hindi (text and voice). No head-to-head Hinglish tutoring benchmark was found; 2026 research (Indi-RomCoM) reports models follow romanized, code-mixed instructions less reliably. Practical advice: let the learner test one explanation prompt on all three free tiers in week 1, and keep technical terms in English.

### Time-sensitive facts

- [medium] Colab free tier has dynamic, unpublished usage limits and no guaranteed GPU; third-party guides report a T4 with sessions up to about 12 hours. (as of 2026-12-23)
- [medium] Colab Pro is US$9.99/month for 100 compute units, Pro+ US$49.99/month (500-600 units), pay-as-you-go US$9.99 per 100 units. No official rupee price is published; an Indian vendor estimates Pro at about Rs 950. (as of 2026-12-23)
- [medium] Since 22 Sep 2026 paid Google AI plans include Colab compute units: reported as AI Plus 50, AI Pro 200, AI Ultra 1,000 or 2,000 per month; not available on trials. (as of 2026-12-23)
- [high] Colab Learn Mode (Gemini as a step-by-step coding tutor) launched 8 Apr 2026 and is reported available to all Colab users. (as of 2026-12-23)
- [medium] Kaggle gives about 30 GPU hours/week (sometimes more), 2x T4 16 GB, 12-hour sessions, phone verification required; the P100 was reportedly retired on 15 Sep 2026. (as of 2026-12-23)
- [low] Lightning AI free plan: about 15 credits/month (roughly 22 T4 hours on-demand), one Studio, phone verification; amount not confirmed on an official page. (as of 2026-12-23)
- [high] Hugging Face free accounts have a cpu-basic quota of 0 for Gradio/Docker Spaces (HTTP 402); static Spaces remain free. Enforced from about Jul 2026; docs PR approved 29 Sep 2026. (as of 2026-12-23)
- [medium] Hugging Face ZeroGPU: free accounts about 5 GPU-minutes/day and at most 2 ZeroGPU Spaces; PRO is US$9/month with about 40 minutes/day. (as of 2026-12-23)
- [high] Amazon SageMaker Studio Lab closed to new customers effective 30 Jul 2026. (as of 2026-12-23)
- [high] Modal Starter plan: US$0 plus US$30/month in free compute credits, no rollover. (as of 2026-12-23)
- [high] Cloud free credits: Google Cloud US$300 for 90 days; AWS US$100 at sign-up plus up to US$100 earned, 6-month free plan (accounts after 15 Jul 2025); Azure US$200 for 30 days, card required. (as of 2026-12-23)
- [medium] E2E Networks: T4 from Rs 30/hr and H100 on-demand Rs 362/hr, excluding 18% GST; Rs 2,000 trial credits after ID verification; pricing revised 1 Jul 2026. (as of 2026-12-23)
- [medium] JarvisLabs India: L4 Rs 41/hr, A30 Rs 39/hr, A100 80 GB Rs 141/hr, H100 Rs 330/hr plus GST, per-minute billing; new rates from 5 Oct 2026. (as of 2026-12-23)
- [medium] Indicative global GPU prices (Aug-Sep 2026): RTX 4090 about US$0.34/hr on Runpod community, US$0.29-0.50 on Vast.ai; A100 80 GB US$1.39-2.19 on Runpod. (as of 2026-09-30)
- [medium] ChatGPT in India: Go Rs 399/month, Plus Rs 1,999/month, reported GST-inclusive; UPI accepted for Go and Plus. The free 12-month Go promotion ended 21 Jan 2026. (as of 2026-12-23)
- [high] ChatGPT Study Mode is available on the Free plan and launched with support for 11 Indian languages including Hindi. (as of 2026-12-23)
- [medium] Claude rupee pricing (from Jul 2026): Pro about Rs 2,000/month billed annually, Rs 2,033-2,399 billed monthly (reports differ, including on GST); Max Rs 11,999 and Rs 23,999/month. (as of 2026-12-23)
- [medium] Claude's Learning style has been available to all users since Aug 2025; styles were reported in mid-2026 to be moving to skills, so do not send the learner to a style menu. (as of 2026-12-23)
- [medium] Google AI Plus is Rs 399/month and Google AI Pro Rs 1,950/month in India (third-party check of Google's page on 15 Dec 2026); the Rs 199 intro offer is no longer shown. (as of 2026-12-15)
- [medium] The Jio free Google AI Pro offer is closed to new claims (redemption ended 29 Oct 2026; sign-ups reported ended 16 Nov 2026). The free AI Plus year for verified Indian college students closes 31 Dec 2026. (as of 2026-12-23)
- [medium] NotebookLM (renamed Gemini Notebook in July 2026) Audio Overviews support Hindi (since Apr 2025); the free tier is listed at 3 audio and 3 video overviews per day. (as of 2026-12-23)
- [medium] Khanmigo learner/parent plans are US-only at US$4/month or US$44/year; no India pricing. (as of 2026-12-23)
- [high] YouTube auto-dubbing covers 27 languages for all users (Feb 2026); Hindi is one of eight Expressive Speech languages. Viewer selects Settings > Audio track. (as of 2026-12-23)
- [medium] Coursera ended free audit in Aug 2025; the first module of most courses is a free preview. Coursera Plus in India is Rs 2,099/month or Rs 13,999/year. Financial-aid review takes up to 16 days. (as of 2026-12-23)
- [medium] Coursera AI dubbing is offered in Spanish, French, German, Indonesian and Brazilian Portuguese on 130+ courses; Hindi is not included. (as of 2026-12-23)
- [medium] DeepLearning.AI course videos are free to view on its own platform; Pro (labs, quizzes, certificates) has a 7-day trial. Current price not confirmed. (as of 2026-12-23)
- [low] edX audit access is free but temporary and excludes graded assignments; third-party guides say audit windows have shortened. No official 2026 change found. (as of 2026-12-23)
- [medium] Math Academy costs US$49/month or US$499/year with no free tier (secondary sources). (as of 2026-12-23)
- [medium] Book prices in India: Geron PyTorch edition MRP Rs 3,600 (about Rs 3,078); StatQuest Illustrated Guide MRP Rs 1,450 (about Rs 1,377); Make It Stick paperback MRP Rs 599 (about Rs 404); Raschka's Build a Large Language Model (From Scratch) about Rs 3,990-4,201 (import). (as of 2026-12-23)
- [high] Deep Learning with Python, Third Edition (Chollet and Watson, Sep 2025) is free to read online at its official site. (as of 2026-12-23)
- [medium] AnkiMobile is a one-time US$24.99 on the US App Store (India rupee price not found; no family sharing in India). AnkiDroid is free and ships FSRS-6 (v2.23). FSRS is built into Anki but is not the default scheduler. (as of 2026-12-23)
- [medium] Mochi Pro is US$5/month (free tier without sync); RemNote Pro is about US$8/month billed yearly. (as of 2026-12-23)
- [high] Streamlit Community Cloud apps sleep after 12 hours without traffic. Render free web services spin down after 15 minutes idle with 750 free instance hours/month. Gradio share links last 1 week (72 hours in older guides). (as of 2026-12-23)
- [high] RBI's Digital Payments E-mandate Framework, 2026 (21 Apr 2026) governs recurring card and UPI charges including cross-border; Stripe registers mandates only on Visa and Mastercard. (as of 2026-12-23)
- [low] Rupee conversions in this report use about Rs 95 per US dollar, inferred from vendor price pairs seen today (for example Rs 330.48 = US$3.49); not an official rate. (as of 2026-12-23)

### Rejected and why

- Amazon SageMaker Studio Lab: Closed to new customers from 30 Jul 2026 per AWS documentation; a new learner cannot sign up.
- Khanmigo: Learner and parent accounts are US-only (US$4/month); no India pricing. Use free ChatGPT/Gemini/Claude learning modes instead.
- Colab Pro+: US$49.99/month (about Rs 4,750) is far beyond what any project in a learner course needs; pay-as-you-go units are enough.
- Reseller 'cheap' Colab Pro / Coursera Plus / shared-account sites (AcademicTools, DesiBundle and similar): Unaffiliated resellers of shared or grey-market accounts; terms-of-service and account-loss risk. Fails the trusted-only bar.
- Buying a GPU laptop or desktop for the course: Free cloud T4s (16 GB VRAM) beat most laptop GPUs; the money and setup time do nothing for learning speed.
- Google Cloud / AWS / Azure free credits as the learner's main compute: Need a card, carry surprise-bill risk and are complex consoles (GCP US$300/90 days; AWS US$100-200/6 months; Azure US$200/30 days). Revisit only for an advanced deployment module.
- Paperspace Gradient free tier: 2026 comparisons report free machines are almost never available without the US$8/month plan.
- Coursera AI dubbing as a Hindi route: Dubbing covers Spanish, French, German, Indonesian and Brazilian Portuguese only; Hindi gets machine-translated subtitles, not audio.
- Brilliant Premium: Rupee price not published (about US$150/year by third-party estimate); pleasant but shallow relative to the deep-understanding goal. Not needed alongside free 3Blue1Brown/Khan Academy.
- RemNote: Capable, but about US$8/month for Pro and heavier than needed; Anki is free with a better-studied scheduler.
- Render free tier as the default host: Works (750 hours/month, spins down after 15 minutes, about 1-minute cold start) but adds web-service complexity; Streamlit Community Cloud is simpler for ML demos.
- Lambda Cloud: No consumer-class GPUs and higher prices (A100 about US$1.79-3.19/hr); nothing a learner needs that Indian clouds or Runpod do not offer cheaper.
- Pre-made shared Anki decks for ML: Decks found (MLRF, glossary decks) are niche or unvetted; evidence and community consensus favour self-made cards.
- Free 'deploy on Hugging Face Spaces' tutorials written before mid-2026: New Gradio/Docker CPU Spaces on free accounts now fail with HTTP 402; instructions are out of date.

### Open questions (not settled by research)

- What is the official rupee price of Colab Pro and pay-as-you-go units in India, and does checkout accept UPI? Google shows it only when logged in.
- Does the Rs 399 Google AI Plus plan in India actually include the 50 Colab compute units? Reported globally, not confirmed for India.
- Is Kaggle's P100 retirement and current weekly quota as reported? Only third-party blogs were found; the learner's Kaggle settings page will show the real quota.
- Will Hugging Face keep free cpu-basic Spaces gated? The policy changed quietly in 2026 and the pricing page reportedly still contradicts the docs.
- AnkiMobile price on the India App Store was not found (US price US$24.99). Only matters if the learner uses an iPhone.
- Learner's devices are unknown: laptop RAM/OS, Android or iPhone, and which bank cards (Visa/Mastercard vs RuPay) they hold. These decide payment routes.
- Does the learner already hold a claimed Jio Google AI Pro or free ChatGPT Go year? If so the paid-plan recommendation changes until it expires.
- Is Claude Pro's monthly rupee price GST-inclusive, and is UPI accepted? July 2026 reports conflict.
- Current DeepLearning.AI Pro price and Brilliant's rupee price were not found; single-course Coursera price in rupees also not found.
- No head-to-head evidence on which tutor explains best in Hinglish; a week-1 trial by the learner is the practical test.
- How to switch on auto-translated Hindi captions on YouTube was not confirmed today (only the audio-track steps were).
- Lightning AI's exact free monthly credit and edX's current audit window could not be confirmed from official pages.

## hinglish-core

Hinglish has one credible spine: CampusX (Nitish Singh). It is the only Hindi/Hinglish source that covers classical ML, deep learning through the transformer architecture, PyTorch, and LLM apps (LangChain, LangGraph, RAG, MCP, LLM evals) with intuition, maths and code, and it is still active in 2026. Everything else in Hindi is shallower, exam-style, older, or marketing-led.

Honest comparison with English: CampusX is roughly as good as (and on data prep, deeper than) Andrew Ng for classical ML, and good for DL theory. It is clearly weaker in two places that matter for this learner: (1) no Hindi resource builds a GPT/LLM from scratch in code (I found none; the CampusX DL series stops at transformer architecture theory), so Karpathy, Raschka or Vizuara (English, Indian instructor) are needed there; (2) no Hindi resource teaches top-down like fast.ai. CampusX is bottom-up, but its videos are self-contained and can be re-sequenced project-first.

Official Hindi versions of top English material are thin. 3Blue1Brown has an official "Hindi Audio Translations" playlist that includes the neural-network and transformer chapters, and is the best find. Coursera offers Hindi as AI-translated text only; its AI dubbing does not include Hindi. YouTube auto-dub now covers Hindi for everyone but is robotic and unreliable on technical terms. Google's ML Crash Course and Microsoft's "for Beginners" repos have machine-translated Hindi text.

Caveats: YouTube was not reachable, so video counts come from third-party trackers and several are unconfirmed. Independent Reddit evidence is thin and partly second-hand; one r/learnmachinelearning commenter rated the CampusX DL playlist below its ML playlist. I could not listen to any dub, so dub-quality judgements rest on press and reviews.

### Key recommendations

- Use CampusX as the Hinglish explanation layer for every stage, but do not follow its playlists in order: drive the course with projects and pull in CampusX videos as 'now understand what you just built'.
- For the 'build my own model' capstone, plan on English: Karpathy Zero to Hero and/or Raschka's LLMs-from-scratch, with Vizuara's 43-lecture series as the slower, Indian-English walk-through. No Hindi equivalent was found.
- Pair each English from-scratch build with the matching CampusX theory block (100 Days of Deep Learning lectures ~68-83 on attention and transformers) and the 3Blue1Brown Hindi audio chapters, so concepts are met first in Hinglish.
- Teach PyTorch (CampusX PyTorch playlist), not Keras. Treat the Keras/TensorFlow code in 100 Days of Deep Learning (recorded from 2022) as watch-only theory and redo the exercises in PyTorch.
- Sample 100 Days of Machine Learning rather than completing it: Day 13 end-to-end toy project first, then data-prep and algorithm videos on demand. Finishing 100+ videos linearly conflicts with the speed goal.
- Treat LangChain/LangGraph code as perishable: the CampusX playlists target LangChain v0.3-era APIs. Always check against current docs and the campusx-official GitHub repos before coding.
- Do not rely on Coursera Hindi dubs (none exist) or YouTube auto-dubbed Hindi as a primary track. Use original English audio with subtitles, and auto-dub only as a comprehension aid.
- Do not buy DSMP 2.0 (Rs 10,600) or any cohort up front. The free playlists cover the same teaching; revisit paid options only if doubt support becomes the bottleneck.
- Have the designer verify on YouTube before finalising: exact video counts and dates for 100 Days of ML and the PyTorch playlist, and which 3Blue1Brown videos actually carry the Hindi track.

### Questions and answers

- Q: 1(a) Classical ML fundamentals: best Hindi/Hinglish resource and comparison with the best English
  A [medium]: CampusX 100 Days of Machine Learning. It teaches intuition, maths and code, and spends far more time on data prep and feature engineering than Andrew Ng's ML Specialization; a notes site summarising Reddit feedback says learners found it deeper. Ng is gentler, shorter, better structured, with graded labs, and StatQuest is clearer per concept. Verdict: Hinglish is genuinely as good here, but much longer; use selectively.
- Q: 1(b) Deep learning fundamentals (backprop, CNNs, RNNs): best Hinglish and comparison
  A [medium]: CampusX 100 Days of Deep Learning (84 lectures: perceptron, MLP, backprop, optimisers, CNN, RNN/LSTM/GRU, attention, transformers). Good theory with derivations, but code is Keras-era and one r/learnmachinelearning commenter rated it below the ML playlist. English is stronger: Karpathy's micrograd/makemore builds backprop in code, 3Blue1Brown gives the best intuition (Hindi audio exists), fast.ai is project-first. Verdict: Hinglish is adequate for theory, weaker for from-scratch building.
- Q: 1(c) Attention / transformers / LLM internals: best Hinglish and comparison
  A [medium]: For theory, the last ~15 lectures of CampusX 100 Days of Deep Learning (self-attention, multi-head attention, encoder, ending at 'Transformer Decoder Architecture'). For building, no Hindi 'GPT/LLM from scratch' series was found in several searches. English is clearly better: Karpathy 'Let's build GPT', Raschka's LLMs-from-scratch, and Vizuara's 43-lecture series (English, Indian instructor). This is the largest Hinglish gap.
- Q: 1(d) Building LLM apps (RAG, agents): best Hinglish and comparison
  A [medium]: CampusX 'Generative AI using LangChain' (18 numbered lessons; a tracker lists 21 videos, 21h52m) and 'Agentic AI using LangGraph' (notes numbered 0-21, including MCP client, RAG, human-in-the-loop), plus separate RAG, MCP and 2026 LLM Evals playlists. This is where Hinglish is genuinely competitive with English (DeepLearning.AI short courses, official docs): current, code-first, conceptual. Risk: fast-moving library versions.
- Q: 1(e) PyTorch: best Hinglish and comparison
  A [medium]: CampusX PyTorch playlist: intro, tensors, autograd, training pipeline, nn module, Dataset/DataLoader, ANN, GPU training, Optuna, CNN, transfer learning, RNN, LSTM. A learner write-up calls it deep, conceptual and hands-on. It is a sound Hinglish equivalent of the official PyTorch tutorials or Daniel Bourke's course for basics, but shorter and with no transformer build. Exact video count and dates unconfirmed.
- Q: 2. Status of each major playlist (videos, years, finished/abandoned, gaps, outdated versions)
  A [medium]: 100 Days of ML: began March 2021, repo last pushed Oct 2023; count unconfirmed (about 130 from memory). 100 Days of DL: 84 lectures, from 2022; ends at transformer decoder architecture; the announced generative-models section appears undelivered; Keras code. PyTorch: about 15 topics, count and year unconfirmed. LangChain: 18 core lessons, v0.3-era. LangGraph: 18-22+ videos. Vizuara LLM: 43 lectures, complete. Codebasics DL: about 49 videos, TensorFlow 2. Krish Naik Hindi: 484 videos, slowing.
- Q: 3. Which top English resources have official Hindi dubs/subtitles, and how good are they?
  A [medium]: 3Blue1Brown: official 'Hindi Audio Translations' playlist (40 or 82 videos, sources conflict) including neural-network, transformer and attention chapters. Coursera: Hindi is AI-translated text only; AI dubbing covers Spanish, French, German, Portuguese, not Hindi. YouTube auto-dub: Hindi available to all creators since Feb 2026, but robotic and weak on jargon. Google MLCC and Microsoft 'for Beginners': machine-translated Hindi text. Karpathy, StatQuest, fast.ai: no official Hindi found. I could not audit any dub myself.
- Q: 4. Which popular Hindi channels should a quality-focused learner avoid or use sparingly, and why?
  A [low]: Avoid as a spine: exam-cram channels (5 Minutes Engineering, Gate Smashers) and 'one-shot' videos, which give definitions without building; CodeWithHarry's ML content (old playlist; paid data-science course only about 4 hours); mass ed-tech cohorts (PW Skills, GUVI, WsCube, Apna College), for which I found no independent quality evidence. Use sparingly: Krish Naik (broad, fast, project demos; a Reddit user said his course left them without a clear view) and Codebasics Hindi (older, basic).
- Q: 5. Is there any Hindi/Hinglish top-down, project-first resource? If not, how to re-sequence?
  A [medium]: None found; fast.ai has no Hindi version. Re-sequence CampusX: (1) ML: intro videos, then Day 13 'End to End Toy Project', then data-prep and algorithm videos on demand. (2) DL: PyTorch playlist 'training pipeline' and 'Building an ANN' first, then the backprop and optimiser lectures from 100 Days of DL. (3) LLM: build a LangChain RAG chatbot, then the attention/transformer lectures, then an English from-scratch GPT build.

### Time-sensitive facts

- [medium] CampusX DSMP 2.0 is listed at Rs 10,600 (self-paced, 500+ hours, 3-year validity); the CampusX 'Learner plan' offers DSMP plus 27 other courses for Rs 9,999. (as of 2026-12-23)
- [medium] CampusX sells notes for the LangGraph playlist at Rs 399 including GST; notes for the LangChain and LangGraph playlists were last updated April 2026. (as of 2026-12-23)
- [medium] CampusX 100 Days of Deep Learning has 84 lectures, ending with 'Transformer Decoder Architecture' (Lecture 83). (as of 2026-12-23)
- [medium] CampusX 'Generative AI using LangChain' is tracked at 21 videos totalling 21h52m (18 numbered core lessons) and targets LangChain v0.3-era APIs. (as of 2026-12-23)
- [low] CampusX 'Agentic AI using LangGraph' is listed by one aggregator at 18 videos (15h17m), while official notes number videos 0-21; the series has grown. (as of 2026-12-23)
- [low] CampusX launched an 'LLM Evaluations' playlist (reported June 2026) and a Claude Code agentic-coding playlist (reported March 2026); dates come from third-party metadata. (as of 2026-12-23)
- [medium] The official CampusX 100-days-of-machine-learning GitHub repo was created 2021-03-30 and last pushed 2023-10-20 (about 3.1k stars, 2.7k forks). (as of 2026-12-23)
- [medium] 3Blue1Brown has an official 'Hindi Audio Translations' playlist; one source shows 40 videos and a GitHub index shows 82. (as of 2026-12-23)
- [medium] Coursera AI-dubbed courses are offered in Spanish, French, German and Brazilian Portuguese; Hindi is not among the dubbing languages. Hindi is available as AI text translation for 4,000+ courses. (as of 2026-12-23)
- [medium] YouTube auto-dubbing was opened to all creators in February 2026 with 27 languages, Hindi included. (as of 2026-12-23)
- [medium] Vizuara's 'Building LLMs from scratch' series has 43 lectures. (as of 2026-12-23)
- [medium] Krish Naik Hindi channel: about 176K subscribers and 484 videos, with views slowing. (as of 2026-07)
- [high] IIT Madras SWAYAM Plus launched six free 'AI for All' courses in Hindi on 22 January 2026; registration for that cycle closed 26 January 2026. (as of 2026-12-23)
- [low] ChaiCode 'GenAI with Python for Developers 1.0' was listed at Rs 4,999 for 5 weeks and 'GenAI with JS - Batch 1' at Rs 8,999 for 6 weeks (past batches; current prices unconfirmed). (as of 2026-12-23)
- [medium] Coursera Machine Learning Specialization certificate access is priced at USD 49 per month per the Stanford Online listing; INR price not confirmed. (as of 2026-12-23)

### Rejected and why

- Coursera Hindi audio dubs of Andrew Ng's courses: They do not exist as far as I could confirm: Coursera's AI dubbing covers Spanish, French, German and Brazilian Portuguese. Hindi is AI-translated text and subtitles only.
- YouTube auto-dubbed Hindi as a primary learning track (Karpathy, StatQuest and others): Available to all creators since February 2026, but reviewers describe robotic voices and mistranslated terminology; Hindi was reported as experimental quality in 2025. Whether specific channels enable it is unconfirmed. Use as an aid only.
- CodeWithHarry ML playlist and 'Ultimate Job Ready Data Science Course': The free ML playlist is old and introductory; the paid course listed only 39 lectures (3h53m) as of April 2025. Good for learning Python, not for deep ML understanding.
- 5 Minutes Engineering / Gate Smashers: University-exam cram style: definitions and solved exam questions, no building, no code depth. Not searched in depth today; judgement from prior knowledge.
- 'Complete ML/AI in one shot' Hindi videos (5-hour semester-exam style): Compress a subject into exam notes; incompatible with deep understanding and long-term retention.
- PW Skills, GUVI, WsCube Tech, Apna College, Sheryians, Great Learning Hindi (ML/AI courses and cohorts): No independent practitioner evidence of depth surfaced; the search results were dominated by their own marketing and listicles. Not individually audited, so this is 'not proven' rather than 'proven bad'.
- Codebasics 'Deep Learning With Tensorflow 2.0, Keras and Python': English, about 49 videos from around 2020 in TensorFlow 2/Keras. Clear but dated; PyTorch-based options are a better fit for building a model in 2026.
- Udemy Hindi LangChain/GenAI courses and third-party '60-day GenAI' cohorts: Small rating samples, unknown instructors and no independent reviews, while CampusX covers the same ground free.
- Resellers of CampusX DSMP (for example the 'Course Heist' listing at Rs 199): Not an authorised seller; the price is far below the official Rs 10,600. Likely pirated content.
- Affiliate and ed-tech 'Top 10 AI courses in India' listicles (Scaler, GUVI, Masai, Logicmojo and similar): Self-promotional rankings; not used as evidence of quality.
- Hugging Face LLM course in Hindi: A Hindi translation effort existed for the older course, but no live Hindi pages for the current LLM course were confirmed. Use the English version.

### Open questions (not settled by research)

- Exact video count, total hours and upload-date range of CampusX 100 Days of Machine Learning (about 130 videos from memory; not confirmed today) and whether its algorithm videos sit in the same playlist or a separate one.
- Exact playlist URL, video count and recording year of the CampusX PyTorch playlist, and the playlist URL for Agentic AI using LangGraph.
- When the CampusX 100 Days of Deep Learning transformer lectures were uploaded, and whether any lecture implements a transformer in code.
- Which specific 3Blue1Brown videos carry the Hindi audio track (all neural-network chapters including backpropagation?), whether the voice is human or AI, and how natural the Hindi maths vocabulary sounds to this learner.
- Whether Karpathy's and StatQuest's videos currently expose a YouTube auto-dubbed Hindi track, and how usable it is; needs a hands-on check.
- Whether a credible Hindi 'GPT/LLM from scratch in PyTorch' series exists on smaller channels; none surfaced in web search, but YouTube itself was not searchable.
- Whether the learner is comfortable with English audio plus subtitles for the capstone, since the from-scratch build stage has no Hinglish option.
- Current price, activity and syllabus currency of PadhAI One, and whether any NPTEL deep-learning course is offered with Hindi audio or subtitles.
- Independent, first-hand community reviews (Reddit threads) of CampusX's newer GenAI playlists; today's evidence was mostly aggregator pages and learner repos.

## python-foundations

No Hinglish Python course matches the best English ones on the thing that matters most for a non-coder: graded practice. The best design is hybrid: Hinglish video for explanation, English interactive tools for doing. All of it should run in Colab or Kaggle notebooks with zero installation.

For explanation, three free Hinglish courses are current (all 2024) and credible: CodeWithHarry's 11-hour one-shot, Apna College's 9-lecture series, and Chai aur Python for a later depth pass. For practice, Kaggle Learn (Intro to Programming, then Python, about 10 official hours) is the fastest route to "enough Python", with futurecoder and Python Tutor as beginner-safe support. CS50P remains the best full English course and should be the rigour layer after the first project, not a gate before it.

fast.ai, Karpathy and Google all assume prior Python, so this learner needs a bridge. My estimate is 20-30 focused hours of core Python before the first self-written ML project, with NumPy, pandas and matplotlib learnt just-in-time (CampusX's free DSMP sessions are the best Hinglish option).

The AI-assistant evidence is consistent across studies: delegating code to AI raises practice performance but lowers unaided skill (Anthropic RCT 2026; Bastani, PNAS 2025), while tutor-style use with guardrails does not. The course should enforce "AI as tutor, never as author" for the first ~100 hours, using Colab Learn Mode or ChatGPT Study Mode.

Three caveats:
- I could not retrieve Reddit or Hacker News threads, so community sentiment on the Hindi creators is unverified; their ranking rests on currency, format and my own judgement.
- pandas 3.0 (January 2026) breaks idioms taught in older tutorials.
- Several YouTube URLs could not be confirmed directly and are marked as such.

### Key recommendations

- Run everything in Google Colab (or Kaggle notebooks) from day 1: no local Python, VS Code or Git installation in month 1. Setup friction is a classic early quit point, and all recommended Hinglish courses teach in local VS Code, so tell the learner to type along in Colab instead.
- Do not gate the first project behind a Python course. Day 1-3: run and modify a prepared notebook (change inputs, break it, fix it). Then start the Python core sprint in parallel.
- Python core sprint (20-30 h over 2-3 weeks): Kaggle Learn Intro to Programming, then Kaggle Learn Python, as the graded spine. Pair each topic with the matching Hinglish chapter from ONE chosen course (CodeWithHarry 2024 one-shot or Apna College 2024). Let the learner sample 20 minutes of each and commit to one.
- Minimum before the first self-written ML project: variables and types, strings, lists, dicts, if/else, for/while loops, functions, imports, reading tracebacks, notebook mechanics. Defer OOP, decorators, generators, file handling, virtual environments, Git CLI and DSA to just-in-time.
- Teach NumPy, pandas and matplotlib just-in-time inside projects: Google's NumPy and pandas UltraQuick Colabs first (about 1-2 h), then Kaggle Learn Pandas, with CampusX DSMP sessions 13-24 as the Hinglish deep explanation. Add a one-page 'pandas 3 changes' note (always use .loc; no chained assignment).
- Use CS50P as the rigour layer in months 2-4 (one lecture plus problem set per week, alongside ML projects). Its check50 autograder and hard problem sets build independent problem-solving that no Hinglish course provides. Offer the Helsinki MOOC as the alternative if the learner prefers reading to lectures.
- AI policy for the first ~100 coding hours: (1) attempt first with a 15-minute struggle timer; (2) AI only in tutor mode (Colab Learn Mode, ChatGPT Study Mode) for hints and explanations, never full solutions; (3) type every line, never paste; (4) predict output before running; (5) read the traceback and state a hypothesis before asking; (6) weekly closed-book, no-AI rebuild of a small program.
- Separate 'learning mode' from 'agency production mode'. The founder may vibe-code for business tasks, but course exercises and projects follow the tutor-only policy until closed-book checkpoints are passed. Explain why, citing the Anthropic and Bastani results, so the rule feels reasoned and not arbitrary.
- Build in retention and anti-quit mechanics: a fixed daily 45-60 minute slot, a watch-to-do ratio of about 1:2, one spine resource (no hopping), Python Tutor for every confusing loop or function, a public learning log, and a peer or cohort (apply to Stanford Code in Place in March 2027 if timing fits).
- Git and GitHub: week 1 only needs a GitHub account and Colab's 'Save a copy in GitHub'. Do GitHub Skills 'Introduction to GitHub' (under 1 h) around week 3-4, and Chai aur Git (Hinglish) only when the learner starts working locally.
- Use the learner's interests as practice material: Devanagari and Sanskrit strings for string, loop and dict exercises (Unicode works natively in Python 3), and agency data (leads, ad spend CSVs) for pandas. This personal relevance is my suggestion, loosely supported by Kizilcec 2020, where value-relevance interventions helped some learner groups.

### Questions and answers

- Q: 1a. Best free Hinglish Python course for a true non-coder in 2026?
  A [medium]: No single winner; three are credible and current. CodeWithHarry's 'Python Tutorial For Beginners in Hindi | Complete Python Course' (June 2024, 10h54m, chapter practice sets and notes) is the default. Apna College's 9-lecture 2024 series is the same scope in more digestible roughly 1-hour chunks. Chai aur Python (2024) goes deeper on internals but suits a second pass. All use local VS Code and none has auto-graded exercises, so pair with Kaggle Learn.
- Q: 1b. Best English Python course, and honest comparison with the Hinglish options?
  A [high]: CS50P (Harvard, David Malan) is the best full course: 10 weeks, 3-9 h/week, problem sets with automated checking, and a guardrailed AI duck. It beats every Hinglish option on exercises and rigour, but it is harder, in fast English, and recorded in 2022 (core Python is unchanged). Kaggle Learn is faster and notebook-native but shallow. The Helsinki MOOC 2026 is the best text-based alternative. Hinglish courses win on comfort and pace of explanation only.
- Q: 2a. Minimum Python before the first ML project, and what can be just-in-time?
  A [medium]: To run and modify a first project: nothing beyond notebook mechanics. To write one: variables, types, strings, lists, dicts, conditionals, loops, functions, imports, reading tracebacks. That is the scope of Kaggle's Intro to Programming plus Python courses. Just-in-time later: NumPy, pandas, matplotlib, comprehensions, classes (needed for PyTorch nn.Module), file I/O, Git, environments. Skip DSA, decorators, and web or database topics.
- Q: 2b. What do fast.ai, Kaggle, Karpathy and Google say about prerequisites?
  A [high]: fast.ai: 'know how to code (a year of experience is enough), preferably in Python', plus high-school maths. Karpathy's Zero to Hero: 'solid programming (Python), intro-level math'; lecture 1 assumes basic Python and vague high-school calculus. Google MLCC: some Python recommended; its NumPy and pandas UltraQuick Colabs give 'all the information you need'. Kaggle's Python course targets people with some coding; Intro to Programming is for none. All assume more than this learner has, so a bridge is needed.
- Q: 2c. Hours estimate for a true beginner?
  A [medium]: My estimate, not a measured figure: 20-30 focused hours for core Python. Kaggle states about 5 h each for Intro to Programming and Python; I assume true non-coders need about double, plus Hinglish video time. Add 8-12 h for first-pass NumPy, pandas and matplotlib. Real comfort arrives around 80-120 cumulative hours; CS50P alone is officially 30-90 h. At 1 h/day, expect the first self-written ML notebook in week 3-4.
- Q: 3. Best resources for NumPy, pandas, matplotlib and notebook basics (Hinglish first)?
  A [medium]: Hinglish: CampusX DSMP 2022-23 free sessions, 13-15 (NumPy), 16-22 (pandas), 23-24 (matplotlib). Deep, but about 2 h each and pre-pandas 3. English: Google's NumPy and pandas UltraQuick Colabs (fastest), Kaggle Learn Pandas and Data Visualization (about 4 h each, graded), Corey Schafer's playlists (clear but dated), McKinney's free book as reference. Notebook basics: I found no reputable Hinglish Colab primer; use Colab's own welcome notebook and write a one-page guide.
- Q: 4. Best practice platforms with instant feedback for beginners?
  A [medium]: Month 1: Kaggle Learn exercises (auto-checked in notebooks), futurecoder (free, in-browser, beginner-friendly tracebacks), Python Tutor (step-through visualisation, used by millions), CodingBat (tiny drills). Months 2-4: CS50P problem sets with check50, or Helsinki MOOC auto-tests; Exercism (over 100 exercises grouped by concept, free human mentoring of variable speed). Avoid HackerRank and Codewars at first: reviewers say they assume coding mechanics and suit assessment and kata practice.
- Q: 5a. What does the research say about beginners using AI coding assistants?
  A [high]: Delegation harms learning; tutoring-style use does not. Anthropic RCT (2026, n=52): AI group scored 50% vs 67% on a quiz, worst on debugging; those asking conceptual questions did fine. Bastani (PNAS 2025, about 1,000 students): plain GPT gave +48% practice but -17% on the unaided exam; guardrailed tutor showed no harm. Prather (ICER 2024): struggling novices gain an illusion of competence. Kestin (2025): a well-designed AI tutor doubled learning gains. Kazemitabaar (CHI 2023): no retention penalty in a structured setting.
- Q: 5b. Expert practice and recommended AI policy?
  A [high]: CS50 allows only its guardrailed duck and classes ChatGPT, Claude, Copilot and Gemini code completion as dishonest. Jeremy Howard calls vibe coding 'a slot machine' and teaches small, understood steps (Solveit). Policy: AI as tutor, never author, for about 100 hours. Attempt first (15 minutes); hints and explanations only via Learn or Study modes; type, never paste; explain every line; read tracebacks before asking; weekly closed-book no-AI rebuild. Relax gradually once checkpoints are passed.
- Q: 6. Why do non-coders quit in the first month, and what counters it?
  A [medium]: Rigorous evidence is thin and mostly practitioner opinion. Supported findings: difficulty and disengagement predict abandonment, help-seeking predicts persistence (Yan, Lee and Ko 2017); dropouts report more relatedness frustration and lower initial knowledge (Heliyon 2023); plan-making nudges lift early engagement but fade (Kizilcec, PNAS 2020). Counters: zero-install Colab, project payoff in week 1, one spine, instant-feedback exercises, visible error-handling help, a fixed daily slot, ongoing peer or cohort accountability, and closed-book checks against false confidence.

### Time-sensitive facts

- [high] Google Colab launched Learn Mode (Gemini as a step-by-step coding tutor that does not write the code) plus per-notebook Custom Instructions, available to Colab users including the free tier. (as of Announced about 8 April 2026; checked 2026-12-23)
- [high] pandas 3.0.0 was released on 21 January 2026: Copy-on-Write is the only mode (chained assignment no longer works) and strings use a new default str dtype. Tutorials made before 2026 may show idioms that warn or fail. (as of 2026-12-23)
- [medium] CodeWithHarry's 'Python Tutorial For Beginners in Hindi | Complete Python Course' was published 16 June 2024, runs 10:53:55, and has about 25 million views. (as of 2026-12-23)
- [medium] CS50P is free to take; Harvard lists it as 10 weeks at 3-9 hours/week. The paid verified certificate is reported at USD 219 by some sources and USD 299 on Harvard Online. INR price not confirmed. (as of 2026-12-23)
- [medium] Kaggle Learn estimates about 5 hours each for Intro to Programming and Python; third-party guides give about 4 hours each for Pandas and Data Visualization. All are free with certificates. (as of 2026-12-23)
- [medium] Kaggle notebooks give a floating free GPU quota of roughly 30 hours/week (shown in account settings) with 12-hour sessions; phone verification is required and no card is needed. (as of Secondary sources citing Kaggle docs as read September 2026)
- [low] Colab free-tier limits are unpublished and vary; the FAQ maximum runtime is reported as up to 12 hours depending on availability. Pro is reported at USD 19.99/month. (as of 2026-12-23 (secondary sources))
- [high] Replit's free Starter plan is no longer available to new users as of November 2026; eligible new users get a 3-day Core trial instead. (as of 2026-12-23)
- [high] The University of Helsinki Python Programming MOOC 2026 is free and 'open until the end of the year 2026'. A 2027 instance is not yet confirmed. (as of 2026-12-23)
- [medium] Stanford Code in Place 2026: learner applications 1 March to 8 April, classes from 20 April 2026. 2027 dates are not yet posted. (as of 2026-12-23)
- [high] Anthropic's RCT (published 29 January 2026, 52 mostly junior developers): the AI-assisted group averaged 50% on a comprehension quiz vs 67% for hand-coders, with the largest gap on debugging. (as of 2026-12-23)
- [high] Bastani et al. (PNAS vol. 122, 2025): plain GPT-4 access raised practice performance 48% but lowered unaided exam scores 17%; a guardrailed 'GPT Tutor' raised practice 127% with no exam harm. (as of 2026-12-23)
- [medium] ChatGPT Study Mode (launched July 2025) is reported as available on all plans including Free. Gemini Guided Learning (August 2025) is free with usage limits. Free-tier availability of Claude's Learning Mode could not be confirmed. (as of 2026-12-23 (secondary sources))
- [high] CS50 policy: using AI tools other than CS50's own duck (ChatGPT, Claude, Copilot, Gemini named) to suggest or complete code is classed as academically dishonest unless a course explicitly allows it. (as of 2026-12-23)
- [medium] Automate the Boring Stuff with Python, 3rd edition, was published in 2025 (No Starch lists April 2025) under a Creative Commons licence. Which edition the free website serves was not confirmed. (as of 2026-12-23)
- [medium] DeepLearning.AI lists 'AI Python for Beginners' as free for a limited time during its learning-platform beta; the certificate requires the PRO plan. (as of 2026-12-23)
- [medium] freeCodeCamp launched a new free Python certification (5 projects plus a 50-question exam) in late 2025. (as of 2026-12-23)
- [high] Exercism's Python track lists over 100 exercises grouped by concept, with automated analysis and human mentoring, all free. (as of 2026-12-23)

### Rejected and why

- CampusX '100 Days of Python Programming' playlist: Appears unfinished: a third-party listing shows about 40 videos (15.5 h) and the companion repository's day folders stop early. Use the CampusX DSMP free sessions instead. Completion status not confirmed on YouTube.
- HackerRank (Python domain) in month 1: 2026 comparisons say it suits assessment practice and assumes comfort with coding mechanics (stdin/stdout format). Likely to frustrate a non-coder. Fine after about 50 hours.
- Codewars in month 1: Kata are aimed at learners who already know the basics and encourage clever one-liners over clear fundamentals. Revisit later for fun practice.
- Replit as the coding environment (including following 100 Days of Code on Replit): Replit's docs say the free Starter plan is no longer available to new users as of November 2026, and the product now centres on AI agents that write the code. Use Colab.
- freeCodeCamp Python certification / Scientific Computing with Python: The new Python certification (late 2025) is real and free but long (5 projects plus a 50-question exam) and web-developer oriented. The older track is reportedly no longer updated. Not the fastest route to ML Python.
- Codebasics Python Hindi playlist: Exists per Codebasics' own roadmaps, but those references date from 2020-2021 and I could not confirm any update. Superseded by the 2024 Hinglish courses for basics and CampusX for data libraries.
- NPTEL 'The Joy of Computing using Python' (IIT Ropar): Credible and free, but semester-scheduled, lecture-heavy and not notebook or ML oriented. A 2026-27 run could not be confirmed. Slower than the alternatives.
- Telusko and WsCube Tech Python courses: Not verified today. From my background knowledge, Telusko's main series is English and long, and WsCube is marketing-heavy with upsells. Neither adds anything over the selected options.
- Google's Python Class: From my background knowledge (not re-verified): written for people who already program, and dated. Wrong level for a non-coder.
- Paid Hindi Python courses and bootcamps (Udemy, CodeWithHarry's paid bootcamp, CampusX DSMP membership, Chai Code Udemy courses): No evidence they teach beginner Python better than the free options. The free-first rule applies; revisit paid options only for later ML stages.
- Unrestricted ChatGPT, Copilot or Gemini code generation ('vibe coding') as a learning method: RCT and field evidence (Anthropic 2026; Bastani, PNAS 2025; Prather, ICER 2024) show lower unaided skill and an illusion of competence when novices delegate code. Allowed only in tutor modes during the fundamentals phase.
- MIT 'Your Brain on ChatGPT' as the main evidence for the AI policy: A small, non-peer-reviewed preprint on essay writing (54 participants, 18 in the crossover). Do not rest the policy on it; the coding-specific RCTs are stronger.
- fast.ai forum recommendations (DataCamp, Learn Python the Hard Way) as the Python bridge: These come from the 2019 course page. They are dated, and DataCamp is paid. Kaggle Learn and CS50P are better current bridges.

### Open questions (not settled by research)

- How comfortable is the learner with spoken technical English at lecture speed? This decides whether CS50P (lectures) or the Helsinki MOOC (text), or neither, is the rigour layer, and how much Hinglish video is needed.
- How many hours per day or week can the founder reliably commit? The 20-30 hour Python sprint is 3-4 weeks at 1 h/day or about 10 days at 3 h/day.
- Which pandas and NumPy versions do Colab and Kaggle runtimes ship today (pandas 2.x or 3.x)? This decides how much pre-2026 tutorial code will break. Check with pd.__version__ in a fresh notebook.
- Community sentiment was not retrievable: the search tool returned no Reddit or Hacker News threads on CodeWithHarry, Apna College, Chai aur Code or CampusX. A human should spot-check r/developersIndia and r/learnpython before the Hinglish picks are finalised.
- Direct YouTube URLs, exact video counts and durations need a manual check for: the CodeWithHarry 2024 one-shot, the Chai aur Python playlist, the Chai aur Git videos, the Apna College lecture count, and which CampusX DSMP sessions are free.
- Is there a reputable Hinglish Colab or Jupyter basics video? None was found. The course may need its own one-page primer or a short screen recording.
- Has Kaggle updated its Pandas micro-course exercises for pandas 3.0?
- Does CS50 offer a Hindi audio track or community Hindi subtitles for CS50P? Nothing official was found.
- Code in Place 2027 dates and whether section times suit Indian time zones (check codeinplace.stanford.edu in early 2027).
- Is the learner 18+ with a Google account in a supported region (required for Gemini in Colab), and is Claude's Learning Mode available on the plan the learner uses?
- Laptop operating system and RAM: this only matters after month 1, when local VS Code and Git are introduced.

## global-gold-standard

No single global resource fits a zero-coding learner from day one, so the course needs a staged spine. All three "gold standards" are still usable in December 2026, with caveats.

fast.ai Practical Deep Learning Part 1 is still the 2022 recording and has not been refreshed. fast.ai's effort has moved to the paid Solveit platform and course. The fastai library is actively maintained (2.8.x releases through December 2026), and Lesson 1 runs after small documented fixes. It is the best match for top-down learning, but it assumes some coding.

Karpathy's Zero to Hero is the best route to "build my own model and understand every line". It needs solid Python and derivative intuition, so it belongs in the middle of the course. He released nanochat (October 2025) and microgpt (February 2026), then joined Anthropic in May 2026. Eureka Labs is paused and LLM101n was never released.

Andrew Ng's Machine Learning Specialization is the gentlest structured option. It is bottom-up, about 94 hours, and no longer free to audit on Coursera. His Deep Learning Specialization still teaches TensorFlow, so I would skip it.

Recommended shape:
- **Days 1-3:** no-code wins (Teachable Machine, TensorFlow Playground) plus 3Blue1Brown and Karpathy's "Deep Dive into LLMs".
- **Weeks 1-10:** Python alongside fast.ai Part 1.
- **Middle:** Zero to Hero and microgpt, to hand-build a GPT.
- **Advanced:** Raschka, the Hugging Face LLM Course, fast.ai Part 2, nanochat and Stanford CS336.

I found no first-hand 2025-26 Reddit or Hacker News threads. The "practitioner consensus" below comes from secondary guides and one 2023 Hacker News thread, so treat it as medium confidence. USD-to-INR figures are approximate; I did not check today's rate.

### Key recommendations

- Use a 'whole game first' spine: no-code model on day 1 (Teachable Machine), then fast.ai Lessons 1-2 (own image classifier, deployed) inside the first 2 weeks, even though the learner cannot yet write code. They run and modify notebook cells while Python is learned in parallel.
- Run a Python on-ramp (Kaggle Learn 'Intro to Programming' and 'Python', or the Hinglish Python resource another research domain selects) concurrently with fast.ai Lessons 1-2, not before them. fast.ai assumes 'some coding experience', so Lessons 3-8 should wait until basic Python is in place.
- Make Karpathy's Zero to Hero the 'build my own model' core in the middle of the course (micrograd, then makemore, then GPT, then tokenizer). Gate it behind solid Python plus 3Blue1Brown calculus and backprop intuition. Require the learner to retype every line and redo each build from memory.
- Personal capstone: train a character-level GPT on Devanagari or Sanskrit text (the learner's hobby) on free Colab or Kaggle. Use Karpathy's GPT video code, with microgpt (200 lines, pure Python) as a line-by-line 'I understand all of it' checkpoint.
- Pair every concept with one visual and one interactive before any maths: 3Blue1Brown for the picture, StatQuest for the step-by-step arithmetic, then TensorFlow Playground, CNN Explainer, Transformer Explainer or bbycroft to poke at it. This supports retention.
- Teach PyTorch only. Skip Andrew Ng's Deep Learning Specialization (still TensorFlow in 2026) and treat Keras/TensorFlow books as optional reading.
- Use Andrew Ng's Machine Learning Specialization and Google ML Crash Course selectively, to fill classical-ML gaps after fast.ai (regression, trees, evaluation, overfitting). Do not make them the starting spine: they are bottom-up and Coursera's free audit is gone.
- Pre-patch the fast.ai notebooks for the learner: Lesson 1 needs the 'ddgs' package in place of 'duckduckgo_search', and possibly 'numpy<2'. Prefer Kaggle notebooks over Colab for fast.ai. Test each notebook just before the learner reaches it.
- Do not wait for LLM101n or a new fast.ai deep learning course. Neither exists as of December 2026.
- Advanced stage, in order: Raschka's LLM-from-scratch book and videos, Hugging Face LLM Course (fine-tuning), Karpathy 'Let's reproduce GPT-2', fast.ai Part 2 (diffusion from scratch), then Stanford CS336 or CS231n. Budget about USD 100 (roughly Rs 8,500-9,000) for one nanochat run on rented GPUs.

### Questions and answers

- Q: 1. Currency check: latest editions, what is new in 2025-2026, what is deprecated, broken or abandoned
  A [medium]: fast.ai: Part 1 is still the 2022 recording and Part 2 is 2022-23; there is no newer deep learning course. The fastai library is maintained (2.8.15 on PyPI, Dec 2026). Lesson 1 needs the ddgs rename fix and sometimes numpy<2. The new fast.ai offering is the paid Solveit course and platform (public launch Nov 16, 2026).
Karpathy: nanochat (Oct 2025) and microgpt (Feb 12, 2026); joined Anthropic May 19, 2026; Eureka Labs paused; LLM101n unreleased.
3Blue1Brown: transformer chapters 5-7 (2024), LLM short (Nov 2024), Welch Labs diffusion guest video (Jul 2025).
Andrew Ng: Machine Learning Specialization still current, about 94 hours. Deep Learning Specialization still TensorFlow. Coursera audit replaced by first-module preview (Aug 2025).
Google ML Crash Course relaunched Nov 2024 with an LLM module.
Books: Geron PyTorch edition (Oct 2025), Chollet 3rd edition (late 2025), Raschka LLM book (Sep 2024).
Stanford: CS231n Spring 2025 public; CS336 Spring 2026 lectures on YouTube.
Hugging Face: NLP Course renamed LLM Course (2025); Deep RL course reported in low-maintenance mode.
- Q: 2. Best first project experience for a non-coder, and best resource for each later stage
  A [medium]: First days: Teachable Machine (train an image, sound or pose classifier in the browser, no code), then fast.ai Lesson 1's 'Is it a bird?' Kaggle notebook, run and edited cell by cell. That gives a real deep learning model in week 1.
Orientation: Karpathy 'Deep Dive into LLMs like ChatGPT' and 3Blue1Brown.
Foundations (weeks 2-10): fast.ai Part 1, with Kaggle Learn for Python and Google ML Crash Course or Ng's specialization for classical-ML gaps.
Build your own model: Karpathy Zero to Hero plus microgpt; Raschka's book as a structured companion.
Applied LLMs: Hugging Face LLM Course.
Advanced: 'Let's reproduce GPT-2', nanochat, fast.ai Part 2 (diffusion), CS336, CS231n, and Prince's 'Understanding Deep Learning' for theory.
- Q: 3. What prerequisites does each really assume? Which are too hard at the start but ideal later?
  A [medium]: No prerequisites: Teachable Machine, TensorFlow Playground, 3Blue1Brown, StatQuest, Karpathy 'Deep Dive' (general audience).
Light: Kaggle Learn (starts from zero programming). Ng's specialization needs variables, loops, functions and school algebra. Google ML Crash Course recommends algebra, some linear algebra and statistics, plus Python/NumPy/pandas prework.
fast.ai Part 1: 'some coding experience' (older editions said one year) and school maths. A non-coder can run Lessons 1-2 but will stall from Lesson 3 without Python.
Too hard at the start, ideal later: Zero to Hero (solid Python, derivatives), Raschka (Python fluency), Hugging Face LLM Course, fast.ai Part 2 ('reasonably confident deep learning practitioner'), nanochat, CS336, CS231n, Prince, Geron (labelled intermediate to advanced).
- Q: 4. What do practitioners recommend in 2025-2026 as the best path, and where do they disagree?
  A [low]: I found no first-hand 2025-26 Reddit or Hacker News threads, so this rests on secondary guides and a 2023 Hacker News thread.
Ng-first: safest for weak maths and no coding; structured, graded, gradual. Against: slow to a working project, bottom-up, now paid, TensorFlow in the deep learning follow-on.
fast.ai-first: working model in lesson 1, motivation, whole-game teaching; Part 2 later rebuilds everything bottom-up. Against: assumes coding, 2022 recording with version drift, teaches the fastai wrapper before PyTorch, little LLM-era content.
Karpathy-first: clearest explanation of internals, everything from scratch. Against: needs Python and calculus, no assignments or structure.
Common ground: sequence them (applied first, internals second) and finish one resource instead of collecting many. For this learner, fast.ai-first with a Python on-ramp fits best.
- Q: 5. Best interactive/visual explainers per core concept
  A [high]: Gradient descent: 3Blue1Brown neural network chapters, TensorFlow Playground (watch loss fall while changing learning rate and layers), StatQuest.
Backpropagation: 3Blue1Brown backprop chapters (including 'Backpropagation calculus'), then Karpathy's micrograd video, where it is built by hand.
CNNs: CNN Explainer (Polo Club), StatQuest neural networks part 8, Teachable Machine for the feel.
Embeddings: 3Blue1Brown chapter 5 (transformers intro, word vectors), Transformer Explainer.
Attention and transformers: 3Blue1Brown chapters 5-7, Transformer Explainer (live GPT-2), bbycroft LLM Visualization (3D nano-gpt walkthrough), StatQuest transformer video.
Diffusion: Welch Labs guest video on 3Blue1Brown (Jul 2025), Diffusion Explainer (Polo Club).
Classical ML (trees, bias-variance, ROC): MLU-Explain.
I could not check Distill today; it is in open questions.

### Time-sensitive facts

- [medium] fast.ai Practical Deep Learning Part 1 is still the 2022 edition; no newer deep learning course from fast.ai was found. (as of 2026-12-23)
- [medium] fastai library is actively maintained: version 2.8.15 listed on PyPI dated December 21, 2026 (GitHub tag 2.8.14). (as of 2026-12-23)
- [medium] fast.ai Lesson 1 'Is it a bird?' needs the renamed 'ddgs' package instead of 'duckduckgo_search'; some users also need numpy<2. A Kaggle lesson notebook was reported updated 2025-11-25. (as of 2026-12-23)
- [low] Solveit platform publicly launched November 16, 2026; free to join, pay-as-you-go. The course cohort price is reported variously as USD 200, 400 and 500 (roughly Rs 17,000-45,000, approximate); 2026 price unconfirmed. (as of 2026-12-23)
- [high] Andrej Karpathy joined Anthropic's pretraining team on May 19, 2026; Eureka Labs is paused and LLM101n remains unreleased. (as of 2026-12-23)
- [medium] Karpathy released microgpt (a GPT in about 200 lines of dependency-free Python) on February 12, 2026. (as of 2026-12-23)
- [high] nanochat (October 2025) reference run costs about USD 100: roughly 4 hours on an 8xH100 node at about USD 24/hour. (as of 2026-12-23)
- [high] Coursera replaced free course auditing with a free preview of the first module in August 2025; financial aid still exists. (as of 2026-12-23)
- [low] Coursera India: programmes start at Rs 1,699/month (press release); Coursera Plus about Rs 2,099/month or Rs 13,999/year, with frequent half-price promotions (third-party pages). (as of 2026-12-23)
- [medium] Machine Learning Specialization lists about 94 hours; DeepLearning.AI page shows 'Updated Sep 2, 2026'; graded assignments sit behind DeepLearning.AI's Pro membership. (as of 2026-12-23)
- [medium] Deep Learning Specialization still uses TensorFlow; no PyTorch conversion found. DeepLearning.AI launched a separate 'PyTorch for Deep Learning' Professional Certificate on November 3, 2025. (as of 2026-12-23)
- [high] Google Machine Learning Crash Course was fully relaunched on November 19, 2024, adding an LLM module. (as of 2026-12-23)
- [high] Geron's 'Hands-On Machine Learning with Scikit-Learn and PyTorch' was published October 2025 (878 pages). (as of 2026-12-23)
- [medium] Raschka's 'Build a Large Language Model (From Scratch)' is listed at about Rs 3,990 on Flipkart; companion video course is 17 h 15 min. (as of 2026-12-23)
- [medium] 3Blue1Brown: transformer chapters 5-7 published 2024; 'Large Language Models explained briefly' November 20, 2024; Welch Labs diffusion guest video July 25, 2025. No newer numbered chapter found. (as of 2026-12-23)
- [medium] Stanford CS336 Spring 2026 recordings are being posted to YouTube; CS231n Spring 2025 lectures were reported public (first release since 2017). (as of 2026-12-23)
- [medium] Kaggle notebook sessions are capped at 12 hours (9 for TPU); the weekly GPU quota is commonly reported as about 30 hours but is not in official docs. Colab's free tier has no guaranteed GPU or published quota. (as of 2026-12-23)
- [high] Kaggle and Google's AI Agents Intensive ran November 2025 and again June 15-19, 2026; content is available as free self-paced Kaggle Learn Guides. (as of 2026-12-23)
- [medium] MIT 6.S191's next in-person edition is listed for January 4-8, 2027. (as of 2026-12-23)
- [high] Hugging Face renamed its NLP Course to the LLM Course in 2025, adding chapters on fine-tuning LLMs and reasoning models. (as of 2026-12-23)

### Rejected and why

- Deep Learning Specialization (Andrew Ng, Coursera): Still TensorFlow-based in 2026 (assignments refactored to TensorFlow 2; transformer update to Course 5 described as pending). Bottom-up and paid. PyTorch is the working standard, so it would split the learner's attention.
- Eureka Labs LLM101n: Does not exist as a course. The repo says it is still being developed, and Eureka Labs was paused when Karpathy joined Anthropic in May 2026. Do not plan around it.
- How to Solve It With Code / Solveit (fast.ai, Answer.AI) as a starting point: Paid cohort course (USD 200-500 reported, unconfirmed for 2026) about problem-solving with code and AI, not an ML curriculum. Beginner fit unproven; mixed reactions to price on Hacker News. Possibly worth revisiting as a coding on-ramp.
- Google AI Essentials and OpenAI/Anthropic academies as ML learning: They teach using AI tools, not building or understanding models. Google AI Essentials is subscription-priced. Useful for agency productivity, but outside this course's goal.
- Microsoft ML for Beginners / AI for Beginners: Solid free curricula, but text-heavy, classical-ML-first with scikit-learn and no deep learning in the ML track. Kaggle Learn plus fast.ai covers the same ground with a faster payoff. AI for Beginners content not verified today.
- Hugging Face Deep RL Course: Reported in low-maintenance mode with a broken unit and leaderboard (third-party 2026 guide). Reinforcement learning is also off the critical path for this learner.
- Full Stack Deep Learning: I found no evidence of activity or updates in 2026. Its production focus also comes too late in this learner's path to justify including a possibly stale course.
- Stanford CS229 and CS224N: Maths-heavy and bottom-up. Recent offerings are restricted to Stanford affiliates; only older recordings (2018-2023) are confirmed public. CS336 and CS231n 2025 are better advanced picks.
- DataTalks.Club ML Zoomcamp: Free and active (2026 cohort launched), but aimed at ML engineering and deployment for people who already program. Start date and certificate rules unconfirmed. Optional later, not part of the fundamentals spine.
- Trask 'Grokking Deep Learning', Nielsen 'Neural Networks and Deep Learning', nnfs.io, Rashid 'Make Your Own Neural Network': From-scratch NumPy-era books, superseded for this purpose by 3Blue1Brown plus Karpathy's micrograd. Trask is labelled intermediate-advanced; Rashid is confirmed only as a 2016 first edition; Nielsen and nnfs.io were not verified today.
- Bishop 'Deep Learning: Foundations and Concepts' and d2l.ai as core texts: Neither could be verified today (free-online status and current version unconfirmed). Both are dense textbook-style resources; Prince's book fills the theory-reference slot with confirmed free access.
- Stanford CME295 (Transformers and LLMs): Reported as nine lectures recorded in autumn 2025, but public video availability was not confirmed today, and it overlaps with Karpathy, Raschka and the Hugging Face course. Keep as an optional lecture series if confirmed.

### Open questions (not settled by research)

- Do the fast.ai Part 1 notebooks for Lessons 2-8 (not just Lesson 1) run cleanly on current Kaggle and Colab images? I could only confirm Lesson 1 fixes from forum posts; someone should test-run each notebook.
- Is the full fastbook text still free to read online (GitHub notebooks), and is a second edition planned? Not confirmed today.
- What is the current price and beginner suitability of the Solveit course for someone with zero coding? It might be a strong coding on-ramp, but I found no first-hand evidence.
- Can nanochat be trained at a meaningfully smaller scale on a free Colab or Kaggle GPU? The official reference run needs rented 8xH100 hardware.
- I could not retrieve first-hand 2025-26 Reddit or Hacker News threads on fast.ai vs Ng vs Karpathy; the consensus described comes from secondary guides. Worth a direct check if the decision is close.
- Do 3Blue1Brown, Karpathy or StatQuest videos have usable Hindi audio tracks or subtitles? Not checked; relevant to the Hinglish preference.
- Are the Raschka companion videos fully free on YouTube, or only via Manning and O'Reilly? Results were ambiguous.
- Is Chollet's third edition free to read online, and what are India prices for the Geron, Chollet, Prince and StatQuest print books? Unconfirmed.
- Is the Stanford CME295 lecture series public on YouTube, and what is the status of Distill, Elements of AI, d2l.ai and Bishop's free online edition? None could be verified today.
- The USD-to-INR conversions here are rough (about Rs 85-90 per dollar assumed); today's rate was not checked.

## maths-just-in-time

Maths should be a thin, diagnostic-driven layer running alongside projects, never a maths-first block. Evidence from fast.ai (Howard/Thomas), Karpathy, Andrew Ng and Parr/Howard supports on-demand maths; the strongest counter-view (Justin Skycak, Math Academy) is that unautomated prerequisites cause people to stall, so on-demand maths must still include deliberate practice and spaced review, not just videos.

Total need is modest: roughly 60-95 hours of maths to reach "I can derive backprop and follow a transformer", plus 60-90 hours for research-level reading. Eigenvectors/SVD, integration techniques, formal proofs, hypothesis tests and KL/ELBO can safely wait.

Honest language finding: no Hinglish resource matches 3Blue1Brown (visual intuition), Khan Academy (mastery practice) or StatQuest (statistics). The best Hindi routes are (a) 3Blue1Brown's official Hindi audio translations (playlist exists; exact coverage of each series unconfirmed), (b) Khan Academy's Hindi site for school maths (Class 10 and 12 confirmed), and (c) CampusX "Maths for Machine Learning" (Hinglish, about 23 videos, roughly three years old) as a second pass. Krish Naik's Hindi statistics playlist is only a backup.

Recommended pattern per project: feel the need in code, watch one short visual explanation, compute a tiny example by hand, re-implement in NumPy, explain it aloud in Hinglish, add 5 retrieval cards. Khan Academy is the free practice engine; Math Academy (about Rs 4,500/month, English) is the only paid item worth considering, and only if the learner will do 30-45 minutes daily.

I could not open any site directly; playlist counts, prices and Hindi-track coverage come from search snippets and need a five-minute manual check.

### Key recommendations

- Run a 60-90 minute diagnostic in week 0 (Khan Academy 'Get ready for Algebra 2/Precalculus' Course Challenges or the Hindi Class 10 course, plus a 25-item custom checklist). Tag each gap to the stage that needs it; repair only stage-(i) gaps now, capped at 10-15 hours, in parallel with project 1.
- Attach a 'maths debrief' to every project using a fixed loop: need seen in code -> one short visual video -> hand calculation on tiny numbers -> NumPy re-implementation -> explain aloud in Hinglish -> 5 retrieval cards into a spaced-repetition deck.
- Use a two-pass language strategy: English best-in-class for the core intuition (3Blue1Brown, StatQuest) with the official Hindi audio track or subtitles where they exist, then CampusX (Hinglish) as reinforcement. Keep technical terms in English and give the Hindi term once (derivative = अवकलज).
- Make four non-negotiable depth milestones: (1) gradient descent on a line by hand, (2) full backprop of a 2-layer network on paper with numbers, (3) softmax + cross-entropy gradient derived by hand, (4) one attention head computed by hand on a 3-token example.
- Use Khan Academy exercises as the default free practice engine. Offer Math Academy as an optional paid upgrade only if the learner commits to 30-45 minutes daily; do not make it a prerequisite gate for projects.
- Add a 10-question prerequisite check at each stage gate (before neural nets, before transformers, before research reading) so gaps are found before they block a project.
- Publish an explicit 'not yet' list so the learner does not feel behind: integration techniques, epsilon-delta limits, hand row-reduction and determinants, eigen/SVD, trig identities, hypothesis tests, Lagrange multipliers, Hessians, KL/ELBO, measure theory.
- If the learner wants one structured maths course, use DeepLearning.AI 'Mathematics for Machine Learning and Data Science' interleaved week-by-week with projects, never as a 60-90 hour block up-front.
- Schedule a consolidation week after each stage: redo the hand derivations from memory, then read the matching chapter of a reference (Parr/Howard for matrix calculus; the MML book only from stage iv).

### Questions and answers

- Q: 1(i). Maths needed for first projects and classical ML
  A [high]: Reading notation (subscripts, sigma sums, f(x)); fractions, percentages, exponents, logs; functions and graphs; straight line y = mx + c and slope; mean, median, variance, standard deviation, histograms, correlation; data as tables = matrices, rows as vectors, shapes; dot product, Euclidean distance, cosine similarity; basic and conditional probability (for precision/recall, naive Bayes); loss as a number to minimise (MSE); gradient descent as 'walk downhill'; sigmoid and log-loss; overfitting as a statistical idea.
- Q: 1(ii). Maths needed for neural nets and backprop from scratch
  A [high]: Derivative as rate of change; power, product and chain rules; partial derivatives and the gradient vector; chain rule on a computation graph (local gradient x upstream gradient); matrix multiplication with shape rules, transpose, broadcasting; the linear layer Wx + b; derivatives of ReLU, tanh, sigmoid; exp/log identities; softmax; cross-entropy as negative log-likelihood; maximum likelihood idea; SGD, learning rate, momentum; Gaussian, mean and variance for initialisation; numerical gradient checking.
- Q: 1(iii). Maths needed for transformers and LLMs
  A [high]: Embeddings as vectors; dot product as similarity; batched matrix multiplication and 3-4D tensor shapes; softmax with temperature; attention as a softmax-weighted average (scaled dot product, why divide by sqrt(d)); probability chain rule p(next token | previous); cross-entropy and perplexity; sampling (top-k, top-p); layer norm (mean/variance); residual connections; sin/cos positional encodings; Adam as moving averages; log-sum-exp stability; matrix rank and low-rank factorisation (for LoRA); parameter counting.
- Q: 1(iv). Maths needed for advanced work and research reading
  A [high]: Linear algebra: norms, orthogonality, projections, eigenvalues/eigenvectors, SVD, PCA, positive-definite matrices. Calculus: Jacobians, Hessians, Taylor expansion, matrix calculus. Optimisation: convexity, Lagrange multipliers, second-order methods. Probability: random variables, expectation, covariance, common distributions, multivariate Gaussian, Bayes, MLE/MAP. Information theory: entropy, KL divergence, mutual information. Then ELBO/variational inference, Monte Carlo sampling, and basic SDEs for diffusion. Statistics for evaluation: confidence intervals, significance tests.
- Q: 2a. Best resource for school-level refresh (algebra, functions, graphs, logs)
  A [medium]: Hindi: Khan Academy Hindi site (Class 10 and Class 12 courses confirmed, plus a Class 6-10 foundation/bridge course) with NCERT Hindi-medium textbooks as reference. English: Khan Academy 'Get ready for' courses and NCERT-aligned Class 11 course (14 units, including limits/derivatives, statistics, probability). Comparison: same pedagogy and mastery system; the English site has fuller coverage and exercises, and Class 11 in Hindi is unconfirmed. Use Hindi where it exists, English otherwise.
- Q: 2b. Best resource for linear algebra (vectors, dot product, matrices, shapes, later eigen/SVD)
  A [medium]: Best overall: 3Blue1Brown Essence of Linear Algebra (English), ideally with the official Hindi audio translation where available. Hinglish: CampusX 'Maths for Machine Learning' for ML-flavoured worked examples (tensors, vectors, matrix operations). Comparison: CampusX is clearer on 'where this appears in ML code' but has nothing like 3Blue1Brown's geometric intuition. Practice on Khan Academy. Strang's MIT 18.06 only at stage (iv).
- Q: 2c. Best resource for calculus (derivatives, chain rule, gradients, backprop)
  A [high]: Intuition: 3Blue1Brown Essence of Calculus, then its neural-network chapters on gradient descent and backpropagation calculus. In-context mastery: Karpathy's micrograd lecture (needs only 'intro-level math, e.g. derivative'). Step-by-step arithmetic: StatQuest neural-network videos (chain rule, softmax and cross-entropy derivatives). Hinglish: CampusX playlists as second pass. Later: Parr and Howard's matrix calculus paper. No Hinglish source reaches Karpathy's depth on backprop.
- Q: 2d. Best resource for probability and statistics
  A [medium]: Best: StatQuest (English, slow, visual, one idea per video) plus Seeing Theory for interactive intuition; Khan Academy for exercises. Hinglish: Krish Naik's Hindi statistics playlist or CampusX statistics sessions (descriptive stats, normal distribution, CLT, confidence intervals, hypothesis testing). Comparison: the Hindi options are job-interview oriented and less careful conceptually; use them for comfort, StatQuest for correctness. Harvard Stat 110 and MIT 18.05 only at stage (iv).
- Q: 2e. Best resource for softmax, cross-entropy, entropy and KL divergence
  A [medium]: StatQuest's neural-network sequence covers softmax, cross-entropy and their derivatives numerically. For the 'why', Chris Olah's Visual Information Theory essay (entropy as code length, cross-entropy, KL). Serrano.Academy is a friendly English alternative. I found no Hinglish resource of comparable quality for information theory; plan this cluster in English.
- Q: 3. Quick diagnostic approach to place the learner
  A [medium]: Step 1 (30-40 min): Khan Academy Course Challenge for 'Get ready for Algebra 2' or 'Get ready for Precalculus' (free; Hindi Class 10 course as the Hindi alternative). Step 2 (30 min): a custom 25-item check mapped to stage (i) needs: fractions, exponents, logs, solving linear equations, plotting y = 2x + 1, f(3) notation, sigma sums, mean/SD, dice probability. Step 3: explain three answers aloud. Optional paid: Math Academy's adaptive diagnostic. Repair only gaps needed for the next stage.
- Q: 4a. Strongest arguments for learning maths on-demand
  A [high]: fast.ai: university maths is not required; calculus and linear algebra are introduced as needed, following Perkins' 'whole game' idea that teaching all elements first is a disease. Karpathy lists only 'intro-level math (derivative, gaussian)' for Zero to Hero. Parr and Howard say matrix calculus is not needed before starting practical deep learning. Andrew Ng: prioritise; as techniques mature, shallower maths suffices. Katanforoosh: start in ML and work backward. Motivation and relevance stay high.
- Q: 4b. Strongest arguments for learning maths up-front
  A [medium]: Justin Skycak (Math Academy): unlike software, ML sits on a large body of foundational knowledge, so get it in place first and map prerequisite gaps; with single-variable calculus the ML maths is about 70 hours. Karpathy: backprop is a leaky abstraction, so you must truly understand it. Ng: maths improves debugging. Reviews of Imperial's course show learners stalling when prerequisites are weak. Note Skycak also says most 'maths for ML' textbooks are overkill for engineers.
- Q: 4c. Synthesis for this learner
  A [medium]: Both camps agree on what matters: derivatives and chain rule, vectors and matrices, basic probability, practised until fluent. They differ on timing. For a zero-coding founder who asked for project-first, use on-demand timing with up-front rigour: a capped 10-15 hour repair of school gaps, then each topic taught right after the project that needs it, with hand calculation, practice sets and spaced review. This is my inference from the sources, not a quoted consensus.
- Q: 5a. Estimated hours per topic cluster for this learner
  A [medium]: My estimates (active study, not video length): school refresh 10-25 h (diagnostic-dependent); descriptive statistics and basic probability 8-12 h; vectors, dot product, matrices, shapes 10-15 h; derivatives, chain rule, gradient descent 12-18 h; backprop by hand, softmax, cross-entropy 10-15 h; transformer maths 8-12 h. Total to stage (iii): about 60-95 h. Advanced: eigen/SVD/PCA 12-15 h, probability theory 20-30 h, information theory 5-8 h, matrix calculus 8-12 h, optimisation 8-10 h. Benchmarks: Math Academy about 70 h; DeepLearning.AI 60-94 h.
- Q: 5b. Topics safely skippable until advanced stages
  A [medium]: Integration techniques (keep only 'area/average' intuition); epsilon-delta limits and proofs; hand row-reduction, determinants and inverses; eigenvalues/SVD (until PCA or LoRA); trig identities (only sin/cos shapes needed); complex numbers, conic sections, 3D geometry; differential equations (until diffusion); hypothesis tests, ANOVA, chi-square (until model evaluation); Lagrange multipliers, Hessians, convexity theory; KL/ELBO; combinatorics beyond counting basics; measure theory (skip entirely unless doing theory research).

### Time-sensitive facts

- [medium] Math Academy costs USD 49/month as 'special beta pricing'; the site says the regular price will be USD 79-99/month. A third-party listing mentions a 30-day money-back guarantee. (as of 2026-12-23 (search snippet of homepage))
- [medium] USD/INR was about 92.15 on 17 Dec 2026 (after a 96.78 peak in October), so USD 49 is roughly Rs 4,500. (as of 2026-12-17)
- [low] Coursera Plus in India is reported at Rs 2,099/month or Rs 13,999/year, with promotional annual prices of about Rs 6,999-7,499 seen in 2026. Sources are third-party blogs and disagree; check at checkout. (as of 2026-12 (blogs citing a 6 Dec 2026 check))
- [low] DeepLearning.AI's maths specialization page was updated 29 Sep 2026; video lessons are reported free on DeepLearning.AI's own platform, with Pro at about USD 25/month billed annually or USD 30 monthly for graded work and certificate; the Coursera route is listed at USD 49/month. (as of 2026-11-16 (third-party check))
- [medium] 3Blue1Brown's main YouTube channel has a 'Hindi Audio Translations' playlist; the channel page snapshot shows 40 videos while a GitHub index lists 82, including Essence of Linear Algebra and Essence of Calculus videos. A separate '3Blue1Brown - Hindi' channel also exists. (as of 2026-12-23)
- [medium] YouTube auto-dubbing was opened to all creators in 27 languages in February 2026, with English-to-Hindi supported; viewers can switch audio tracks. Quality for maths content is unverified. (as of 2026-02-05)
- [medium] CampusX 'Maths for Machine Learning' playlist has 23 videos according to a third-party notes site's count; the playlist page itself is about three years old. (as of 2026-12-08)
- [medium] Seeing Theory is archived at its Brown University URL; code has not been updated since 2019 but the site remains functional. (as of 2026-12-23)
- [medium] Khan Academy's Hindi site offers Class 10 (India) maths with 14 units and Class 12 maths with 13 units; a Hindi Class 11 course was not found. (as of 2026-12-23)
- [low] Brilliant does not publish prices in its help centre; a third-party review estimates about USD 150/year or USD 25/month, and no India-specific rupee price was found. (as of 2026)
- [medium] Class Central estimates about 60 hours for DeepLearning.AI's maths specialization and 40 hours for Imperial's; DeepLearning.AI's own page lists 94h29m. (as of 2026)
- [high] Karpathy's Zero to Hero page lists prerequisites as solid programming (Python) and intro-level maths (e.g. derivative, gaussian). (as of 2026-12-23)

### Rejected and why

- fast.ai Computational Linear Algebra (Rachel Thomas, 2017): Numerical linear algebra for people who already know linear algebra and Python; fast.ai itself says it assumes more background than Practical Deep Learning. Wrong level and focus for this learner.
- Brilliant: No published INR price (third-party estimate about USD 150/year); bite-sized puzzles are pleasant but neither as deep as Math Academy nor as free and curriculum-mapped as Khan Academy. Not needed.
- Dr. Gajendra Purohit (Hindi higher mathematics channel): Genuinely Hindi and popular, but aimed at GATE, CSIR NET and IIT JAM exam preparation: procedure-heavy university maths, not intuition for ML. Poor fit for project-first learning.
- Mathematics of Machine Learning (Tivadar Danka, Packt 2025): 730 pages; only a handful of ratings found (3 of 5 from 6 on Packt) and no independent assessment of quality. Not proven enough for a no-compromise list; reconsider at stage (iv).
- Udemy 'maths for machine learning' courses (various): Many near-identical listings surfaced with no independent reputation evidence; free alternatives above are stronger and better attested.
- 'Complete Machine Learning and Deep Learning Mathematics in Hindi 2023' and similar unnamed Hindi/Urdu maths playlists: Channel identity and quality could not be established from results. Does not meet the 'reputed and trusted' bar.
- Coursera Hindi machine translations as a Hinglish substitute: Coursera translated about 4,000 courses into Hindi in 2024, but reports do not confirm spoken Hindi audio, and AI dubbing was announced for other languages. Machine-translated text is not the Hinglish teaching the learner wants.
- Any maths-first block (full MML book, full Imperial or DeepLearning.AI specialization, or MIT 18.06) before the first project: Contradicts the learner's top-down brief and the on-demand evidence; high dropout risk for someone with rusty school maths and no coding yet.
- Krish Naik 'Complete Statistics for Data Science in 6 hours' (English): Compressed marathon format aimed at interview preparation; StatQuest covers the same ground in English with far more care, so this adds nothing.

### Open questions (not settled by research)

- What is the learner's actual maths history (stopped at Class 10 or took maths in 11-12? which medium?) and weekly hours available? This changes the school-refresh estimate from about 10 to 25+ hours.
- How comfortable is the learner listening to fast spoken English? This decides whether 3Blue1Brown/StatQuest/Karpathy are first-pass or second-pass resources.
- Which chapters of Essence of Linear Algebra, Essence of Calculus and the neural-network series actually have official Hindi audio? Needs a manual check on YouTube; search results conflict (40 vs 82 videos).
- Is the '3Blue1Brown - Hindi' channel run by 3Blue1Brown or a third party? Confirm via a link from the main channel.
- Exact contents and completeness of CampusX 'Maths for Machine Learning' (does it cover derivatives/chain rule and probability, or only linear algebra?), and which free CampusX playlist holds the statistics sessions.
- Would the learner pay about Rs 4,500/month for Math Academy for several months? If not, Khan Academy remains the practice engine.
- Current India checkout prices for Coursera and DeepLearning.AI Pro, and whether DeepLearning.AI's videos are still free without Pro.
- I found no direct Reddit or r/developersIndia threads today; community evidence for Hindi maths resources rests on blog roundups and should be treated as weaker than the evidence for the English resources.

## llm-and-advanced

For "I trained a small net" to "I built and understand my own GPT", the best spine is still Karpathy (Zero to Hero GPT, tokenizer and GPT-2 videos, plus the Feb 2026 microgpt file), with Raschka's book as the slower written second pass and source of the fine-tuning chapters. Vizuara's 43-lecture series is a gentler-paced backup in English, not Hinglish. CS336 is graduate-level and belongs after the capstone. I found no reputable Hinglish build-a-GPT-from-scratch course; Hinglish (CampusX) is strongest for the applied layer (LangChain/LangGraph, RAG, MCP).

Free compute is enough for the core goal: reported free-T4 runs train 10-50M-parameter GPTs on TinyStories-scale data in about 40 minutes to 2.2 hours. A GPT-2-class run needs paid GPUs: nanochat's README now quotes about $48 (roughly ₹4,500) on demand and about $15 on spot.

A Hindi and/or Sanskrit capstone is feasible and has precedents: Regional-TinyStories (Hindi, 2M stories, 5-157M-parameter models) and Sansar (Sanskrit models trained from scratch; the smallest took 51 minutes on an RTX 3060). Devanagari tokenization is the main technical trap and also the best teaching opportunity.

For the applied layer in 2026: Unsloth notebooks for QLoRA, the Hugging Face LLM and Agents courses, LLM Zoomcamp, Chip Huyen's "AI Engineering", Anthropic's "Building effective agents" and Hamel Husain's eval material. Pre-v1 LangChain tutorials and vector-only "naive RAG" are outdated.

Limits: no pages could be opened, so everything rests on search snippets. Video counts, some prices and several licences remain unconfirmed and are flagged. The seminal-paper explainers and RL resources in answer 5 are from memory.

### Key recommendations

- Spine for the build-your-own-GPT phase: 3Blue1Brown transformer chapters (intuition) -> microgpt read-through -> Karpathy 'Let's build GPT' (code along in Colab) -> 'Let's build the GPT Tokenizer' -> Raschka book chapters 2-5 as a slower written second pass, then chapters 6-7 for fine-tuning.
- Keep it top-down: the first session of this phase should train Karpathy's character-level GPT on a Devanagari text file the learner chooses (for example Gita or Ramayana verses) and generate text. Explanation of attention comes after that.
- Size the capstone for the free T4: a 10-50M-parameter GPT, 256-512 token context, a few hundred million training tokens, 1-3 hours per run. Use fp16 autocast with GradScaler (one T4 report notes no bf16), and save checkpoints to Drive or Kaggle output because sessions disconnect.
- Capstone in three rungs: (1) character/akshara-level GPT on a small Sanskrit or Hindi text; (2) own BPE tokenizer plus a 10-50M GPT on Hindi Regional-TinyStories or the open Sansar Sanskrit corpus; (3) QLoRA fine-tune of a small open model for Sanskrit-to-English on Itihasa, then compare it with the from-scratch model.
- Make the tokenizer a taught experiment, not a default: compare character-level, byte-level BPE (minbpe) and SentencePiece at about 8k vocabulary on the same Devanagari text. Measure tokens per word and check for tokens that start with a matra or virama. Normalise to NFC first.
- Do not reuse the GPT-2 tokenizer or its regex pre-tokenizer for Devanagari; search results report it fragments Hindi/Sanskrit text and roughly doubles token counts versus a Hindi-trained BPE.
- Hold out evaluation text before training the tokenizer and model, as the Sansar and GranthaLLM projects do. Report validation loss or bits per byte plus graded samples.
- Treat a paid run as an optional graduation exercise, not a requirement: budget roughly ₹1,500-5,000 for one nanochat-style or GPT-2-class run, and only after the same code has run end to end at small scale on free compute.
- For fine-tuning, start from an Unsloth notebook with a 1-4B model in 4-bit QLoRA on the free T4. Check the model card for Hindi/Sanskrit coverage and run a 50-example test before choosing; independent small-model Hindi comparisons were not found.
- Applied track order: direct LLM API calls -> RAG with hybrid search and a reranker -> evals and error analysis -> tools/agents -> deployment. Teach the Anthropic 'start simple' pattern before any framework.
- Currency rule for any LangChain material: it must use LangChain v1 (create_agent, langchain-classic for legacy chains). Skip tutorials built on LLMChain, initialize_agent or AgentExecutor.
- Use CampusX (Hinglish) as the main explainer for LangChain/LangGraph/RAG/MCP, but pair each topic with the current official docs because parts of those playlists may predate LangChain v1.
- For retention, have the learner re-implement from a blank file: bigram model, self-attention block, BPE training loop and the training loop, each at least twice with spacing. Raschka's exercises and Karpathy's video exercises supply the prompts.
- Place CS336, ARENA and the diffusion courses after the capstone as chosen specialisations, not as part of the core path.

### Questions and answers

- Q: 1. Best sequence from 'I trained a small neural net' to 'I built, trained and understand my own small GPT'; Karpathy vs Raschka vs Vizuara vs CS336; what is new in 2025-2026?
  A [high]: Sequence: 3Blue1Brown transformer chapters -> microgpt (whole algorithm in about 200 lines) -> Karpathy makemore videos -> 'Let's build GPT' -> 'Let's build the GPT Tokenizer' (minbpe) -> Raschka book as second pass and for fine-tuning -> TinyStories-scale training run with evaluation -> optional GPT-2 reproduction or nanochat run on paid GPUs.

Karpathy: best explanations and the most project-first, but fast, English, and assumes Python fluency. Raschka: slower, complete, laptop-friendly, best for retention and as a reference; costs about ₹4,000 (code is free). Vizuara: 43 free lectures at a gentle pace, in English; my recollection is that it closely follows Raschka's book, so it is a video substitute for the book rather than a third perspective. CS336: graduate-level with little scaffolding; 2026 roadmaps consistently put it last.

New: nanochat (Oct 2025, full pipeline to a chat UI), microgpt (Feb 2026), Raschka's 'Build a Reasoning Model' (2026), CS336 Spring 2026, CME295 lectures and textbook, Gemma 4 under Apache 2.0 (Apr 2026). Karpathy joined Anthropic in May 2026 and Eureka Labs is reported paused, so LLM101n should not be planned around.
- Q: 2. What can realistically be trained on free compute, and what does a modest paid run cost in INR?
  A [medium]: Free T4 (community reports, not benchmarks): a 2.7M character-level GPT in about 10 minutes; a 10.65M-parameter model on TinyStories in 38.6 minutes; a 51M GPT-2-style model on about 328M tokens in about 2.2 hours (41-47k tokens/s). QLoRA fine-tuning of 1-8B models in 4-bit fits the T4's roughly 15 GB. Colab publishes no fixed limits (sessions at most 12 hours, GPU access varies). Kaggle is widely reported at about 30 GPU-hours a week on T4 x2 or P100; the GPU session cap is reported as 9 or 12 hours.

Not realistic free: GPT-2 (124M) on about 10B tokens. My estimate is well over 100 T4-hours.

Paid, at about ₹92.5 per US dollar: nanochat speedrun about $48 on demand (about ₹4,450), about $15 spot (about ₹1,400); the original $100 figure is about ₹9,250. Sansar's 700M Sanskrit model cost about $52 (about ₹4,800). Hourly: JarvisLabs H100 ₹330, A100 40GB ₹84, L4 ₹41; E2E H100 ₹362 plus GST; Runpod H100 $1.99-2.89 and RTX 4090 $0.34-0.69; Vast.ai H100 about $1.49-2.21; Lambda H100 $3.29-4.29. INR conversions are mine.
- Q: 3. Best resources for fine-tuning, RAG, agents, evals and deployment in 2026, and what is outdated?
  A [medium]: Fine-tuning: Unsloth notebooks (free T4, current models including Gemma 4 and Qwen3), Hugging Face LLM Course fine-tuning chapters, Raschka chapters 6-7 for the mechanics. RAG and deployment: LLM Zoomcamp 2026 (free, self-paced; agentic RAG, vector search, evaluation, monitoring). Agents: Anthropic 'Building effective agents', then the Hugging Face Agents Course (smolagents, LlamaIndex, LangGraph); CampusX LangGraph/RAG/MCP playlists for Hinglish. Evals: Hamel Husain and Shreya Shankar (free email series and FAQ; O'Reilly book 'Evals for AI Engineers', Oct 2026). Overall frame: Chip Huyen, 'AI Engineering'.

Outdated: LangChain tutorials using LLMChain, initialize_agent, AgentExecutor or langgraph.prebuilt.create_react_agent (v1 uses create_agent; legacy code moved to langchain-classic). Vector-only 'naive RAG' (2026 write-ups treat hybrid BM25 plus dense retrieval with a reranker as the baseline; this rests on developer blogs). Fine-tuning tutorials built around Llama-2-era models.

Deployment caveat: forum posts in 2026 report free Hugging Face accounts being refused Gradio/Docker Spaces on CPU Basic; unconfirmed officially. Ollama/GGUF for local serving was not checked today.
- Q: 4. Feasibility and best approach for a Hindi and/or Sanskrit capstone (datasets, tokenization, pitfalls, example projects)
  A [medium]: Feasible on free compute.

Hindi from scratch: Regional-TinyStories (2M synthetic plus translated stories; licence shown only as 'Community', so check the card). The paper trained 5-157M-parameter models on a nanoGPT-based architecture.

Sanskrit from scratch: Sansar corpus (about 252M words in Devanagari, mixed CC/Apache/MIT licences per config). Sansar's 27M-parameter model trained in 51 minutes on an RTX 3060. Other data: Sangraha Sanskrit (about 1.33B verified tokens, CC BY 4.0), Digital Corpus of Sanskrit (about 4.8M tagged words, CC BY), GRETIL (per-text terms; Sansar says it cannot redistribute it), sanskritdocuments.org (terms unconfirmed).

Fine-tuning: Itihasa (93,000 shloka pairs, Apache-2.0 label) with QLoRA on a 1-4B model; yanil-03/sanskrit-llm does this with Llama-3.2-1B. IndicTrans2 supports Sanskrit and ships LoRA scripts.

Tokenization: train your own; candidates are character-level, byte-level BPE, and SentencePiece at about 8k vocabulary (the Sansar baseline). Pitfalls: English-dominated tokenizer training text, tokens that begin with combining vowel signs, pre-tokenizer regexes that split on combining marks, Sanskrit sandhi and long compounds, and memorised famous texts inflating scores. Sansar's SLP1 transliteration is a useful comparison experiment.
- Q: 5. Curated advanced map after the capstone: research depth, applied AI engineering for an agency, vision/diffusion, with seminal papers and explainers
  A [medium]: (a) Research depth: Stanford CS336 with its five assignments; CME295 for a broad LLM survey; Raschka 'Build a Reasoning Model'; ARENA plus Neel Nanda's guide for interpretability. RL (from memory, not checked today): Sutton and Barto, David Silver's lectures, Hugging Face Deep RL course.

(b) Agency track: Chip Huyen 'AI Engineering', LLM Zoomcamp, Hugging Face Agents Course, Anthropic 'Building effective agents', Hamel Husain on evals, CampusX in Hinglish.

(c) Vision/diffusion: fast.ai Part 2 (Stable Diffusion from scratch, 2022-23), MIT 6.S184 2026 (flow matching, maths-heavy), Hugging Face Diffusion Course for hands-on Diffusers work.

Papers with explainers (pairings from memory): Attention Is All You Need -> Alammar's Illustrated Transformer; GPT-2 -> Karpathy's reproduction video; BERT -> Illustrated BERT; LoRA and QLoRA -> Raschka's LoRA articles; TinyStories -> Regional-TinyStories paper; RAG (Lewis et al. 2020) -> LLM Zoomcamp; ReAct -> Lilian Weng's agents post; DDPM -> Lilian Weng's diffusion post; A Mathematical Framework for Transformer Circuits -> ARENA chapter 1; Chinchilla scaling laws -> CS336. Yannic Kilcher's paper walkthroughs were not checked today.

### Time-sensitive facts

- [high] nanochat's README quotes about $48 for a GPT-2-capability run (about 2 hours on an 8xH100 node at about $24/hour) and about $15 on a spot instance. Older guides still cite about 4 hours and $100. (as of 2026-12-23 (README as indexed))
- [medium] The nanochat time-to-GPT-2 leaderboard's latest entry seen is 1.65 hours, dated 14 March 2026. (as of 2026-03-14)
- [medium] nanochat's depth-12 configuration is described as an about-5-minute pretraining run on the 8-GPU node; on a single GPU the code runs about 8 times slower. (as of 2026-12-23)
- [medium] USD/INR traded near 92.15 on 17 December 2026 (90-day range about 92.3-96.8). INR conversions in this report use about ₹92.5 per dollar. (as of 2026-12-17)
- [medium] JarvisLabs India pricing: H100 ₹330/hour, H200 ₹435/hour, A100 80GB ₹141/hour, A100 40GB ₹84/hour, L4 ₹41/hour. A third-party comparison quotes a lower H100 figure of about ₹218. (as of 2026 (page as indexed))
- [medium] E2E Networks lists H100 on demand at ₹362/hour, excluding 18% GST. (as of September 2026 pricing feed)
- [medium] Runpod lists H100 PCIe at $2.89/hour (Secure) or from $1.99/hour (Community), and RTX 4090 at about $0.34-0.69/hour. (as of 2026 (page as indexed))
- [medium] Vast.ai H100 typically about $1.49-2.21/hour and RTX 4090 about $0.34-0.50/hour; Lambda H100 about $3.29-4.29/hour. (as of August 2026)
- [medium] Google does not publish fixed Colab free-tier limits: sessions run at most 12 hours and GPU availability fluctuates. The free GPU is typically a T4 with about 15 GB. (as of 2026)
- [low] Kaggle's free GPU quota is commonly reported as about 30 hours a week (T4 x2 or P100). The GPU session cap is reported as either 9 or 12 hours. No official Kaggle page was seen. (as of 2026)
- [medium] Colab Pro is $9.99/month with 100 compute units; pay-as-you-go is $9.99 per 100 units. The India INR price was not found. (as of 2026)
- [medium] On a free Colab T4, a 10.65M-parameter nanoGPT-style model trained on TinyStories in 38.6 minutes, using fp16 autocast. (as of 2026 (undated repo))
- [medium] A 51.2M-parameter GPT-2-style model trained on a free T4 in about 2.2 hours over about 328M tokens at 41-47k tokens/s. (as of 2026 (undated model card))
- [medium] Sansar's 27.1M-parameter Sanskrit model trained in 51 minutes on an RTX 3060; the 704M model cost about $52 in spot GPU time (40.3 hours at $1.30/hour). (as of 2026)
- [high] Karpathy joined Anthropic's pretraining team (announced 19 May 2026); Eureka Labs' work, including LLM101n, is reported as paused. (as of 2026-05-19)
- [high] Gemma 4 was released in April 2026 under Apache 2.0 in sizes including E2B and E4B; Unsloth is named among supporting tools. The model card is reported to list 140+ languages. (as of 2026-04)
- [high] LangChain v1: create_agent (langchain.agents) replaces langgraph.prebuilt.create_react_agent; legacy chains such as LLMChain moved to the langchain-classic package. (as of 2026-12-23 (docs as indexed))
- [medium] LLM Zoomcamp's 2026 cohort ran 8 June to 17 September 2026; materials remain free and self-paced; the next cohort is expected around May-June 2027. (as of 2026-12-23)
- [medium] 'Build a Large Language Model (From Scratch)' is listed in India at about ₹3,990-4,201. (as of 2026-12-23)
- [medium] Chip Huyen's 'AI Engineering' Shroff/O'Reilly full-colour Indian edition has a printed price of ₹2,500 and is listed at ₹2,250-2,500. (as of 2026-12-23)
- [low] Hugging Face ZeroGPU: free accounts get about 5 minutes of GPU a day and can host up to 2 ZeroGPU Spaces. Forum users report free accounts being refused Gradio/Docker Spaces on CPU Basic. (as of 2026)
- [medium] Sangraha holds about 34.5B Hindi tokens and about 14.9B Sanskrit tokens (about 1.33B verified, the rest mostly synthetic), under CC BY 4.0. (as of 2024 release; listing seen 2026-12-23)
- [high] Sebastian Raschka's 'Build a Reasoning Model (From Scratch)' is out (440 pages); sellers list June 2026 or 11 August 2026. (as of 2026)
- [medium] ARENA 8.0 ran 25 May to 26 June 2026 and added an Alignment Science chapter plus new interpretability material. (as of 2026-06)

### Rejected and why

- LLM101n (Eureka Labs): Never released as a course. Karpathy joined Anthropic in May 2026 and coverage reports Eureka Labs' work as paused. Do not plan around it.
- Stanford CS336 as the first pass or spine: Graduate-level: expects calculus, linear algebra, probability and a prior ML course, with little scaffolding. Kept as a post-capstone resource only.
- Pre-v1 LangChain tutorials (LLMChain, initialize_agent, AgentExecutor, langgraph.prebuilt.create_react_agent): LangChain v1 moved legacy chains to langchain-classic and replaced the agent prebuilt with create_agent. Old tutorials teach APIs that are deprecated or relocated.
- Vizuara 'Enterprise SLM from Scratch' (Maven) as a required step: Paid live cohort, compute not included, price unconfirmed. The free playlist and Regional-TinyStories materials cover what this learner needs.
- Raschka's paid video course (Substack/Manning/O'Reilly): Appears paywalled and is described by the author as an optional second pass. The book plus free code repo is sufficient.
- Sarvam 30B, 105B and sarvam-m as fine-tuning targets: Too large for a free T4. Sanskrit support and licence of the smaller Sarvam models were not confirmed. Reasonable to revisit via API for agency work.
- Udemy LangChain/agentic-AI bootcamps: Dozens of near-identical listings surfaced with no independent quality evidence. Free official courses cover the same ground.
- Community re-uploads of Hindi TinyStories (OmAlve/TinyStories-Hindi, vishnu2308/TinyStories-50k-Hindi): Unofficial copies with unknown provenance. Use the Regional-TinyStories release tied to the peer-reviewed paper.
- Bulk-scraping GRETIL or sanskritdocuments.org for a model to be published: GRETIL terms are per text and the Sansar project states it cannot redistribute them; sanskritdocuments.org terms are unconfirmed. Use openly licensed corpora instead.
- DeepLearning.AI short courses as a spine: Short and often vendor-led. A reviewer describes Andrew Ng's Agentic AI course as conceptual rather than project-heavy. Use individual courses as supplements only.
- Made With ML and Full Stack Deep Learning: Not checked today. From memory both were last substantially updated around 2022-2023; LLM Zoomcamp and Chip Huyen's book cover the same needs more currently.
- GPT-2's tokenizer for the Hindi/Sanskrit capstone: Reported to fragment Devanagari and roughly double token counts versus a Hindi-trained BPE. Training an own tokenizer is also part of the learning goal.
- Reproducing GPT-2 (124M) on free Colab/Kaggle: By my estimate it needs well over 100 T4-hours for about 10B tokens, beyond free quotas. Do a 10-50M model free, or pay for one run.

### Open questions (not settled by research)

- How comfortable is the learner with fast spoken technical English? Karpathy's videos are the best spine, but if they are too fast, Vizuara or Raschka's book must carry more of the load.
- Is there any budget for one paid training run (roughly ₹1,500-5,000)? This decides whether a nanochat-style or GPT-2-class run is in the plan.
- Capstone language: Hindi stories (easier, cleaner data), Sanskrit (more personal, harder tokenization and evaluation), or both in sequence?
- Regional-TinyStories licence: the dataset page shows only 'Community'. The dataset card or GitHub repo needs to be read before a trained model is published.
- The Vizuara playlist's current video count, total hours, and how closely it follows Raschka's book could not be confirmed from YouTube.
- Do the 3Blue1Brown transformer chapters now have an official Hindi audio track? Hindi was a planned language but no release was confirmed.
- How much of the CampusX LangChain and LangGraph playlists has been updated for LangChain v1, and does CampusX's transformer-theory material (100 Days of Deep Learning) cover attention in the depth I recall?
- Which small model handles Hindi and Sanskrit best for fine-tuning on a T4 (Gemma 4 E2B/E4B, Qwen3 small sizes, Llama 3.2 1B/3B)? No independent comparison was found; a small test set is needed.
- Is Hugging Face Spaces still usable free for a Gradio demo in late 2026? Forum complaints suggest restrictions, but no official statement was seen.
- Colab Pro's price in INR, and Kaggle's exact current GPU quota and session cap, need checking on the official pages.
- Terms of use for sanskritdocuments.org and per-text terms for GRETIL were not retrieved.
- Current status of Hugging Face's Deep RL and Diffusion courses, smol-course, CS224N 2026 recordings and Stanford CS25 was not confirmed today.
- MCP's 2026 state and the best current MCP learning resource were not researched beyond a CampusX playlist mention.

## project-ladder-datasets

A 14-project ladder is feasible entirely on free Colab/Kaggle, roughly 230-300 learner-hours (hour figures are my estimates, not measured). Two recurring "spiral" datasets carry it: the UCI Devanagari Handwritten Character Dataset (92,000 images, 46 classes, CC BY 4.0) for vision (fastai in week 1, then NumPy from scratch, then a PyTorch CNN), and the Sanskrit side of Itihasa (93,000 shlokas, Apache-2.0) for text (makemore, BPE tokenizer, mini-GPT, LoRA translation). For agency work, UCI Bank Marketing (CC BY 4.0) is the cleanest tabular start and has a built-in leakage lesson (the duration column). The best spines are English: fast.ai Lesson 1 for the first week and Karpathy's Zero to Hero for from-scratch builds. I found no Hinglish equivalent of either; CampusX is the Hinglish concept support.

Three things I found today change the design. (1) fast.ai's official Lesson 1 notebook was reported broken in April 2026, so a community working copy must be pinned and tested. (2) Hugging Face now gives free accounts a cpu-basic quota of 0 for new Gradio/Docker Spaces, so "deploy free on Spaces" needs PRO (USD 9/month) or an alternative such as Streamlit Community Cloud. (3) sanskritdocuments.org prohibits AI ingestion without permission, and GRETIL is frozen with no single licence.

Not confirmed: licences for the X Education lead-scoring data, the Kaggle Indian food set, SentiMix and Regional TinyStories; Teachable Machine's status (third-party pages only).

### Key recommendations

- Week 1: Teachable Machine on day 1 (zero code), then fast.ai Lesson 1 on Kaggle with the learner's own Indian categories, then the 46-class Devanagari set. Pin and test a working notebook before the course starts; the official one was reported broken in April 2026.
- Reuse two datasets across the ladder so each concept is met three times: Devanagari characters (fastai, NumPy MLP, PyTorch CNN) and Itihasa Sanskrit shlokas (makemore, BPE tokenizer, mini-GPT, LoRA translation).
- Alternate 'use' and 'build' projects: a working model with a library first, then the same task from scratch (P1 then P5/P7; P2 then P4; P12 after P11).
- Tabular track: start with UCI Bank Marketing (clean CC BY 4.0, built-in duration leakage lesson); use the X Education lead-scoring data only as a second, agency-flavoured pass with a leakage audit of Tags and Lead Quality.
- Pair each English spine with Hinglish support: fast.ai and Karpathy for the build, CampusX 100 Days of ML/DL for concept re-explanation. Do not make CampusX the spine; it is bottom-up and long.
- Do not promise free Hugging Face Spaces hosting. Plan demos as Gradio inside Colab/Kaggle, Streamlit Community Cloud, or a Static Space, and treat HF PRO (USD 9/month) as an optional paid upgrade.
- Every project ends with the same publish checklist: public notebook, GitHub README (problem, data and licence, result, what failed), a model or dataset card, and a short Hinglish write-up.
- Licence rule for text: train on original Sanskrit (public domain) from licensed distributions (Itihasa, Sangraha, Wikipedia); never ship scraped modern translations; avoid sanskritdocuments.org for training.
- Validation rule from Project 2 onward: trust your own cross-validation, never the public leaderboard. Titanic and House Prices have public answer keys.
- Put the 'own model' milestone at P11 (a 5-15M parameter GPT on Sanskrit or Hindi TinyStories, pushed to the HF Hub with a model card), before any LLM fine-tuning or RAG work.
- Before P13/P14, write a 30-50 question golden set and do manual error analysis (Hamel Husain's method) rather than adopting an eval framework first.

### Questions and answers

- Q: Q1 ladder - P1 'Mera pehla classifier' (week 1)
  A [high]: Day 1: Teachable Machine with phone photos. Then fast.ai Lesson 1 on Kaggle with own Indian categories, then fastai fine-tuning on Devanagari characters (UCI, 92,000 images, CC BY 4.0). Unlocks: labels, train/validation split, transfer learning, epochs, loss vs accuracy, confusion matrix, overfitting. Hours: 10-14. Compute: free Kaggle/Colab T4. Stretch: 20-class Indian food classifier with top-losses error analysis and a Gradio demo.
- Q: Q1 ladder - P2 Campaign conversion / lead scoring
  A [high]: Data: UCI Bank Marketing (45,211 rows, CC BY 4.0); second pass on X Education leads (9,240 x 37, licence unconfirmed) or UCI Online Shoppers (12,330 sessions). Walkthrough: Kaggle Learn Intro and Intermediate ML; CampusX 100 Days of ML (Hinglish). Unlocks: Python/pandas basics, features and target, baseline, trees to gradient boosting, precision/recall/AUC, class imbalance, leakage. Hours: 18-25. Compute: CPU. Stretch: Telco churn (7,043 rows) with a business cost curve.
- Q: Q1 ladder - P3 First Kaggle submissions
  A [medium]: Titanic (rolling Getting Started competition), then one live Playground Series episode (Season 6 ran in 2026 with synthetic tabular data, e.g. a churn episode). Unlocks: cross-validation, feature engineering, submission workflow, public-leaderboard overfitting, reading others' notebooks. Hours: 8-12. Compute: CPU. Stretch: Store Sales time-series forecasting (Favorita) to learn time-based splits, lags and seasonality.
- Q: Q1 ladder - P4 Linear and logistic regression from scratch
  A [medium]: Linear regression with gradient descent in NumPy on a tiny ad-spend vs sales table (or one House Prices feature), then logistic regression from scratch on Bank Marketing, compared with scikit-learn. Unlocks: loss function, derivative, gradient, learning rate, vectorisation, sigmoid, cross-entropy, regularisation. Walkthrough: CampusX 100 Days of ML (exact gradient-descent videos not confirmed today). Hours: 12-16. Compute: CPU. Stretch: mini-batch SGD and a feature-scaling experiment.
- Q: Q1 ladder - P5 Neural net from scratch (NumPy): MNIST, then Devanagari
  A [medium]: Follow Samson Zhang's two-layer NumPy network on Kaggle Digit Recognizer (42,000 x 785 CSV), then run the same code on the Devanagari CSV (92,000 x 1,025, 46 classes). Unlocks: matrix multiplication, forward pass, ReLU/softmax, backprop and chain rule, initialisation. Hinglish support: CampusX backpropagation three-part series. Hours: 15-20. Compute: CPU. Stretch: extra hidden layer and momentum; target over 90% on Devanagari.
- Q: Q1 ladder - P6 micrograd (own autograd engine)
  A [high]: Karpathy's Zero to Hero lecture 1: build a scalar autograd engine and a tiny MLP. Unlocks: computational graph, backprop as recursive chain rule, what loss.backward() does, the bridge to PyTorch tensors. Hours: 10-14. Compute: CPU. Stretch: redo P4 with the learner's own engine, then read Karpathy's microgpt (February 2026, about 200-243 lines of pure Python) as a preview of P11.
- Q: Q1 ladder - P7 CNN in PyTorch on Devanagari
  A [medium]: Write a small CNN and training loop in PyTorch; compare with the P5 MLP and the week-1 transfer-learning model. UCI reports a best test accuracy of 98.47%. Unlocks: convolution, pooling, batchnorm, dropout, augmentation, GPU training, learning-rate schedules. Hours: 12-16. Compute: free T4. Stretch: PlantVillage as a dataset-bias case study (models can exploit the lab background).
- Q: Q1 ladder - P8 Embeddings for agency work
  A [medium]: (a) RFM customer segmentation with KMeans on UCI Online Retail II (1,067,371 rows, CC BY 4.0); (b) SEO keyword clustering with sentence-transformers plus KMeans or HDBSCAN on the learner's own keyword export; (c) Hindi review sentiment on AI4Bharat IndicSentiment. Unlocks: unsupervised learning, embeddings, cosine similarity, PCA/UMAP, cluster evaluation. Hours: 15-20. Compute: CPU or T4. Stretch: Hinglish sentiment on SentiMix (licence unconfirmed).
- Q: Q1 ladder - P9 makemore on Indian names and Sanskrit
  A [medium]: Karpathy makemore parts 1-3 (4-5 optional): bigram, then MLP, on romanised Indian names (e.g. swami93/indian-names-1.5M, licence unchecked), then on Devanagari Sanskrit lines from Itihasa. Unlocks: language modelling, negative log-likelihood, sampling, embedding tables, train/dev/test, batchnorm, initialisation. Hours: 25-35. Compute: CPU or T4. Stretch: a brand-name or baby-name generator demo for the agency.
- Q: Q1 ladder - P10 BPE tokenizer for Devanagari
  A [medium]: Do the minbpe exercise on Hindi or Sanskrit Wikipedia (163k and 12.2k rows) or Itihasa; compare byte-level, code-point and akshara (grapheme) tokenization. Unlocks: Unicode and UTF-8, BPE merges, vocabulary-size trade-offs, why Indic text costs more tokens. Walkthrough: Karpathy's 'Let's build the GPT Tokenizer' plus AmitXShukla/LLM step-04. Hours: 8-12. Compute: CPU. Stretch: train SentencePiece and compare compression.
- Q: Q1 ladder - P11 Own mini-GPT on Sanskrit or Hindi (the 'my own model' milestone)
  A [medium]: Karpathy's 'Let's build GPT' (or Raschka's book chapters) trained on Itihasa Sanskrit shlokas or Hindi Regional TinyStories; about 5-15M parameters. Unlocks: self-attention, positional embeddings, residuals, layernorm, context length, temperature and top-k, loss curves. Hours: 25-35. Compute: free T4, roughly 1-3 hours training (my estimate, untested). Stretch: add Sangraha Sanskrit (about 30 MB), push to HF Hub with an honest model card.
- Q: Q1 ladder - P12 LoRA fine-tune of a small open model
  A [medium]: Fine-tune a small model (Gemma 3 270M/1B class via an Unsloth notebook) for Sanskrit to English on Itihasa, or Hindi instructions on smangrul/hindi_instruct_v1 (MIT). Unlocks: pretraining vs fine-tuning, chat templates, SFT, LoRA/QLoRA, quantisation, held-out evaluation. Walkthrough: HF LLM Course chapter 11. Hours: 12-18. Compute: free T4. Stretch: a Hinglish ad-copy style tuner trained on self-written examples.
- Q: Q1 ladder - P13 RAG chatbot plus evaluation harness
  A [medium]: Gita Q&A (Sanskrit verses plus a public-domain or self-made translation) or the agency's SOP/FAQ; multilingual embeddings (BGE-M3 or multilingual-e5), a vector store, Gradio UI; a 30-50 question golden set with manual error analysis. Unlocks: chunking, retrieval, grounding, hallucination, prompt design, evals. Walkthrough: CampusX Generative AI using LangChain (Hinglish); Hamel Husain's evals FAQ. Hours: 20-25. Compute: CPU plus an LLM API or small local model. Stretch: reranker and verse-number citations.
- Q: Q1 ladder - P14 Capstone: agency lead-desk agent
  A [medium]: Inbound enquiry, then the P2 scoring model called as a tool, then RAG over SOPs, then a drafted Hinglish reply and CRM row, with a human approval step. Unlocks: tool calling, agent loops, guardrails, cost and latency, end-to-end evaluation. Walkthrough: HF Agents Course (smolagents); CampusX Agentic AI using LangGraph (Hinglish). Hours: 30-40. Compute: CPU plus an LLM API. Stretch: swap in the learner's own LoRA model from P12 and publish a case study.
- Q: Q2. Which first project gives the best 'wow' plus learning for a non-coder in week 1, and why?
  A [medium]: An image classifier on the learner's own categories, then on Devanagari characters. Teachable Machine on day 1 shows the data-train-test loop with no code; fast.ai Lesson 1 then gets a strong model from about ten lines, and errors are visible, which motivates validation and overfitting. Devanagari ties to the Sanskrit hobby and returns in P5 and P7. A chatbot-API first project has more wow but teaches little about models. Test the notebook first; the official one broke in April 2026.
- Q: Q3. Portfolio and proof-of-skill advice for an agency founder
  A [medium]: One GitHub repo per project with a README covering problem, data and licence, result, and what failed. Public Kaggle notebooks for P2-P5. HF Hub model and dataset cards for P11-P12. Live demos via Streamlit Community Cloud or paid HF Spaces. A short Hinglish write-up per project framed as a client case study with a business metric. Never publish client data. This is practitioner convention; I did not find hard evidence on what clients value.
- Q: Q4. Pitfalls: licences, religious-text copyright, leakage traps
  A [medium]: Licences: sanskritdocuments.org forbids AI ingestion and commercial reuse without permission; GRETIL has no single licence; some Hindi instruct sets are NC or ND. Translations: Sanskrit originals are public domain, modern translations usually are not, and an MIT tag on a scraped Gita set does not clear translator rights. Leakage: Bank Marketing 'duration'; lead-scoring 'Tags' and 'Lead Quality' (my inference, verify); Titanic and House Prices answer keys are public; PlantVillage backgrounds; random splits on time-ordered data.

### Time-sensitive facts

- [medium] Hugging Face: free users and orgs now have a cpu-basic quota of 0; creating, duplicating or moving a Gradio or Docker Space on cpu-basic fails with HTTP 402 without a subscription. Static Spaces remain free; existing Spaces are unaffected. (as of 2026 (documentation pull request and staff forum reply; no formal announcement found))
- [medium] Hugging Face PRO is listed by a third-party summary at USD 9 per month (very roughly Rs 750-800; exchange rate not checked today). The official pricing page still shows CPU Basic (2 vCPU, 16 GB) as free, which conflicts with the gating reports. (as of 2026-12)
- [medium] ZeroGPU: docs say accounts in good standing (verified email, older than 30 days) can host up to 2 ZeroGPU Spaces free, Gradio only, with a small daily quota. (as of 2026)
- [medium] The official fast.ai Lesson 1 'Is it a bird?' notebook was reported somewhat broken on 1 April 2026; a community working version was updated on 2025-11-25. (as of 2026-04)
- [medium] No 2026 edition of Practical Deep Learning for Coders was found; the 2022 rewrite is the latest. fast.ai's newer teaching effort is 'How To Solve It With Code' (announced November 2024). (as of 2026-12)
- [low] Kaggle notebooks give roughly 30 GPU hours per week; session length is reported as 9 or 12 hours by different unofficial sources. (as of 2026 (unofficial guides))
- [high] Google Colab does not publish free-tier limits and does not guarantee a particular GPU model; limits vary over time. (as of 2026-12)
- [medium] Streamlit Community Cloud free tier: unlimited public apps deployed from GitHub; apps hibernate after 12 hours without traffic; per-app memory is reported as about 1 GB or 2.7 GB by different sources. (as of 2026)
- [medium] Karpathy released microgpt, a single-file pure-Python GPT of about 200-243 lines, around 12 February 2026; nanochat was released in October 2025. No evidence found that the LLM101n course has shipped. (as of 2026-12)
- [medium] Kaggle Playground Series Season 6 ran in 2026 (S6E2 heart disease with a 28 February 2026 deadline; a March churn episode; an S6E8 dataset mirror exists). (as of 2026)
- [high] GRETIL is a closed project: the old site reflects the register as of 28 June 2019, the current register is on TextGrid, and a 'Final Developments' notice was posted in July 2025. (as of 2025-07)
- [medium] sanskritdocuments.org pages state texts are for personal study and research, not commercial reuse; one section prohibits automated scraping or ingestion for AI models without prior written permission. (as of 2026-12)
- [high] UCI lists CC BY 4.0 for Devanagari Handwritten Character (92,000 images), Bank Marketing (45,211 rows), Online Shoppers (12,330) and Online Retail II (1,067,371). (as of 2026-12)
- [high] Itihasa on Hugging Face is tagged Apache-2.0 with splits of 75,162 train, 6,149 validation and 11,722 test. (as of 2026-12)
- [medium] AI4Bharat Sangraha is CC BY 4.0; a file listing shows Sanskrit at about 30.1 MB and Hindi at about 42.7 GB (from a pull-request branch, may differ on main). (as of 2026-12)
- [medium] wikimedia/wikipedia 20231101 snapshot: Hindi about 163k rows, Sanskrit about 12.2k rows; licence CC BY-SA 3.0 plus GFDL. (as of 2023-11 snapshot, seen 2026-12)
- [medium] IndicCorp v2 has 20.9B tokens across 24 languages and is CC0 per its Hugging Face README, but one AIKosh listing shows CC BY-SA 4.0. (as of 2026-12)
- [medium] Unsloth's notebook catalogue lists free-Colab fine-tuning notebooks for Gemma 3 (including 270M), Gemma 3n and Qwen3, with newer Gemma 4 and Qwen3.5 additions; large-model notebooks exceed the free 15 GB VRAM. (as of 2026)
- [medium] Hugging Face Agents Course is free and its certificate requires scoring above 30% on the final GAIA-subset challenge. (as of 2026 (unit structure not re-confirmed))

### Rejected and why

- sanskritdocuments.org as model training data: Site terms limit files to personal study and research, bar commercial reuse without permission, and one section explicitly prohibits scraping or ingestion for AI models without written permission.
- GRETIL bulk download as a redistributable corpus: No single licence found; texts come from many contributors so rights vary per file. The project is closed and frozen (register as of 2019, now on TextGrid). Acceptable to read, risky to republish derived datasets or models.
- Scraped Gita/Ramayana datasets that bundle modern translations: Sanskrit originals are public domain, but modern translations are usually copyrighted, and an MIT or Unlicense tag from the uploader does not clear the translator's rights.
- Avazu (and similar) full ad click-through datasets as a beginner project: About 40.4 million rows of hashed categorical features: too heavy for a non-coder on free tiers and hard to interpret. Competition data licence not confirmed. Use Bank Marketing or Online Shoppers instead.
- PlantVillage as a 'real-world' crop disease project: Lab images on uniform backgrounds; papers show models exploit the background and perform poorly on field photos. Keep only as a dataset-bias case study.
- Hindi instruction sets with NC or ND licences (guneetsk99/hindi_instruction_set_187K, rohansolo/BB_HindiHinglishV2): CC BY-NC-ND 4.0 and CC BY-NC 4.0 respectively; unsuitable for anything an agency might later commercialise. Prefer MIT or Apache-licensed sets.
- The official fast.ai Lesson 1 Kaggle notebook used as-is: Forum reports in April 2026 say it is broken; pinning fastai 2.7.10 is only a partial fix. Use the community 'working version' and test it before the course starts.
- Karpathy's nanochat as a learner project: Default run needs roughly four hours on an 8xH100 node at about USD 100 (very roughly Rs 8,500-9,000; exchange rate not checked today). It does not fit free Colab/Kaggle. Fine as reading after Project 11.
- Vizuara 'Building LLMs from scratch' playlist as a spine: Starts from basics and is free, but the praise I found is LinkedIn posts and Vizuara's own pages; no independent community review turned up. Optional supplement only.
- Chasing Titanic or House Prices leaderboard rank: Answer keys are public (a perfect-score House Prices submission file is openly hosted), so top scores are meaningless. Use these competitions for workflow only.
- Free Hugging Face Spaces as the guaranteed deployment route: Free accounts now have a cpu-basic quota of 0 for new Gradio and Docker Spaces, so this needs a paid plan. Only Static Spaces remain free.

### Open questions (not settled by research)

- How many hours per week can the learner commit? The ladder is roughly 230-300 hours by my estimate, which is 6-7 months at 10 hours a week.
- Will the learner pay for Hugging Face PRO (USD 9/month) for live demos, or should the course standardise on Streamlit Community Cloud and Static Spaces?
- Does a currently working fast.ai Lesson 1 notebook run end to end on Kaggle today? I could not open it; it must be tested before week 1.
- Is Teachable Machine still officially live? Only third-party 2026 pages confirmed it.
- Licences not confirmed: Kaggle Indian Food Images (80 classes), X Education lead scoring, Kaggle Devanagari CSV mirror, Regional TinyStories, SemEval SentiMix, swami93/indian-names-1.5M, AI4Bharat IndicSentiment (secondary sources say CC0).
- Are 'Tags' and 'Lead Quality' in the X Education data really filled after sales contact? This is my inference from column names.
- No Hinglish walkthrough of micrograd, makemore or a from-scratch GPT at Karpathy's level was found. Is there one, or should the course supply its own Hinglish notes?
- Which specific CampusX videos cover gradient descent from scratch, and do the deep learning videos use Keras rather than PyTorch? Not confirmed today.
- Can a 5-15M parameter GPT on Itihasa or Hindi TinyStories train to readable output within one free T4 session? My 1-3 hour figure is an untested estimate.
- Which Gita translation is safely public domain for a published RAG demo? Each translator's status needs checking before release.
- Karpathy Zero to Hero: current video count and total length were not confirmed (one third-party page gave figures that look wrong).

## india-programmes-community

Default assumption tested and upheld: no paid Indian programme is needed for this learner's goal. Big ed-tech programmes (Scaler about Rs 3.99 lakh, upGrad/IIIT-B Rs 3.4 lakh, Great Learning Rs 2.5-3.5 lakh, Simplilearn/IIT Kanpur Rs 1.53 lakh) sell job-switch credentials, and refund/placement complaints are documented. Creator-led courses (Rs 5,000-18,000) are honest but mostly add structure to content their makers already give away. Only two are worth shortlisting as optional extras: CampusX DSMP 2.0 (Rs 10,600, Hinglish) and Vizuara's paid Build LLM from Scratch (Rs 10,000).

NPTEL is credible but bottom-up, fixed-pace and exam-driven, so it should be a depth module and optional certificate, not the spine. The Jan 2027 cycle is open now: free enrolment until 25 Jan 2027, exam registration until 12 Feb 2027, about Rs 1,000 per in-person proctored exam. Best later picks are Deep Learning (IIT Ropar) and Introduction to LLMs (IIT Delhi/Bombay). Government literacy courses (YUVA AI for All, SWAYAM Plus AI for All) are Hindi-friendly but shallow.

The strongest free find is Google DeepMind's AI Research Foundations (56 hours on building, training and fine-tuning language models), launched for India in July 2026.

For accountability, use Kaggle (monthly Playground Series), DataTalks.Club Zoomcamps (free cohorts with deadlines; ML Zoomcamp started 14 Sept 2026, next likely Sept 2027) and Google x Kaggle 5-day intensives. Hinglish creator Discords could not be verified.

For client credibility a public portfolio beats any certificate; a cheap vendor exam is the optional add-on. The 2025-26 free ChatGPT Go, Gemini Pro and Perplexity offers are closed to new sign-ups. Reddit threads did not surface in searches, so community-sentiment evidence is thin.

### Key recommendations

- Build the course spine entirely from free resources; budget Rs 0 for tuition. State explicitly in the course that no paid Indian bootcamp is required, and name the two optional paid add-ons (CampusX DSMP 2.0 Rs 10,600; Vizuara Build LLM from Scratch Rs 10,000) only as 'if you want extra Hinglish structure / lecture support'.
- Do not use NPTEL as the starting point. Use it as (a) selected depth lectures after each project (Mitesh Khapra's Deep Learning lectures; Tanmoy Chakraborty's LLM course) and (b) one optional proctored certificate in the Jul 2027 or Jan 2028 cycle, once the learner already understands the material.
- Low-cost option now: enrolment in the NPTEL Jan 2027 cycle is free and closes 25 Jan 2027; the learner can enrol in The Joy of Computing using Python (if listed for Jan 2027) purely as a paced Python backup and decide on the Rs 1,000 exam before 12 Feb 2027. Do not make this mandatory.
- Add Google DeepMind's free AI Research Foundations (Google Skills, 56 hours) as a candidate for the 'build and train your own language model' phase; the designer should check its module list and prerequisites first.
- Build accountability from deadlines rather than from a paid cohort: one Kaggle Playground Series submission per month from about month 3; a weekly public learning log (GitHub or Kaggle notebooks); ML Zoomcamp live cohort (expected Sept 2027) as a capstone-with-peer-review milestone once the learner has several months of Python.
- Schedule one 5-day Google x Kaggle intensive as a sprint in year 1 (an AI Agents edition, if repeated in 2027, suits an agency founder; the Jan 25-29, 2027 AI Evaluation Intensive is too advanced for a zero-coding beginner).
- Use the Sanskrit hobby as a motivation hook: a later project fine-tuning or evaluating a small model on Sanskrit/Indic data, using AI4Bharat's open IndicTrans2 models and datasets on GitHub and Hugging Face.
- For client credibility, plan a portfolio (2-3 deployed demos plus write-ups) and at most one cheap, recognisable exam: Google Cloud Generative AI Leader (US$99) or Microsoft AI-901. Treat ed-tech completion certificates and the YUVA certificate as having no client value.
- Do not plan around free premium AI subscriptions: the Jio/Gemini, Airtel/Perplexity and ChatGPT Go free offers are closed to new claims. Assume free tiers of chat assistants plus free Colab/Kaggle notebooks.
- Tell the learner to check current price and refund terms on the official page before paying for anything; prices on Indian course pages changed repeatedly across the pages seen today, and reseller sites offering CampusX courses for Rs 199 are not official.

### Questions and answers

- Q: 1. Which free Indian programmes are genuinely high quality and worth weaving into a project-first self-study plan, and which are too theoretical or slow? Enrolment cycles, exam fees (INR) and language.
  A [medium]: Worth weaving in as depth modules: NPTEL Deep Learning - IIT Ropar (Khapra/Iyengar) and NPTEL Introduction to LLMs (IIT Delhi/Bombay); both give a credible IIT-branded certificate. NPTEL Introduction to Machine Learning (IIT Madras) is rigorous but maths-first and too theoretical for the early phases. The Joy of Computing using Python is a gentle paced Python backup. YUVA AI for All (about 4 hours, Hindi available) and SWAYAM Plus AI for All (Hindi versions, Rs 0-500 plus GST) are literacy-level and too shallow for this goal. NPTEL runs two cycles a year (Jan and Jul). Jan 2027: enrolment 14 Dec 2026 - 25 Jan 2027, courses start 18 Jan (second set 15 Feb), exam registration 21 Dec 2026 - 12 Feb 2027, exams 20-21 Mar 2027 for 4/8-week courses and 16 Apr 2027 for Intro ML. Learning is free; the optional in-person proctored exam is about Rs 1,000 per course (some sources say Rs 500-1,000). Score is reported as 25% assignments plus 75% exam. Teaching is in English; Hindi subtitles/transcripts/dubs exist for some courses, and a Hindi ML course from IIIT Delhi exists but may not be running. IIT Madras BS degree public lectures could not be confirmed.
- Q: 2. Paid bootcamps/courses: honest assessment (price, refund terms, placement controversies, review patterns). Is any paid Indian programme clearly better than the best free resources for deep understanding?
  A [medium]: No. None is clearly better than the best free resources, so the default 'none is needed' holds. Large ed-tech: Scaler about Rs 3,99,000; upGrad/IIIT-B Executive Diploma Rs 3,40,000; Great Learning Rs 2.5-3.5 lakh; Simplilearn/IIT Kanpur about Rs 1,53,400. These sell placement and credentials, and complaint patterns are documented (upGrad petition and KnowledgeHut/INSOFE closure; Simplilearn job-guarantee refund complaints and a 7-day refund window; PW Skills placement-commitment complaints, one course listed 'no refunds after batch purchase'). Creator-led: CampusX DSMP 2.0 Rs 10,600 (CampusX One Rs 9,999/year); Krish Naik bootcamps Rs 10,000-12,000; Codebasics bootcamp 4.0 US$345 (about Rs 18,000 per a third-party listing), 30-day refund; ChaiCode GenAI cohorts Rs 4,999-6,999; Vizuara Build LLM from Scratch Rs 10,000. These are fairly priced but mainly add structure, doubt support and job-prep to free material. Independent reviews were not found for any of them; Reddit threads did not surface in searches.
- Q: 3. Best communities and accountability mechanisms for a solo Hinglish-speaking learner in India (active in 2026), and how to use them.
  A [medium]: Verified active in 2026: Kaggle (Playground Series Season 6, discussions, free notebooks); DataTalks.Club (free Zoomcamp cohorts with homework deadlines, peer-reviewed projects and a Slack reported at 79k+ members); fast.ai forums (posts as late as Nov 2026); Hugging Face course forum and Discord; Google x Kaggle 5-day intensives (353,000 registrants in June 2026); GDG Build with AI/DevFest meetups across Indian cities; The Fifth Elephant (Bangalore, July 2026, plus winter and Pune editions). How to use: monthly Kaggle submission, a public weekly log, one Zoomcamp cohort as a deadline-driven capstone, one in-person GDG event per quarter. Hinglish-specific communities are the weak spot: a public Codebasics Discord is listed, but CampusX and Krish Naik Discords could not be confirmed. Student-only contests (Amazon ML Challenge, Smart India Hackathon) do not fit a founder. PyCon India 2026 details could not be confirmed.
- Q: 4. Useful recognised certificates for credibility with agency clients, and which are worthless.
  A [medium]: Recognisable and cheap: Google Cloud Generative AI Leader (US$99 plus tax, 90 minutes, non-technical), Microsoft Azure AI Fundamentals via the new AI-901 exam (AI-900 retired 30 June 2026; one secondary source gives Rs 3,691 before tax), AWS Certified AI Practitioner (US$100 plus 18% GST). Technically meaningful later: Google Cloud Professional ML Engineer (US$200 plus tax) and NPTEL proctored certificates from IITs (about Rs 1,000 each). Free badges with some signalling value: Google Skills/DeepMind badges, Hugging Face course certificates, ML Zoomcamp certificate (live cohort only). Low or no client value: ed-tech 'completion' certificates, the YUVA AI for All certificate, and IIT 'executive certificates' sold through ed-tech partners at lakh-level prices, which are not degrees. My judgement, not something a source proved: for an agency, deployed demos and case studies outweigh all of these.
- Q: 5. Free government/industry offers in 2026 relevant to an Indian founder / small business.
  A [medium]: The headline free subscriptions are over for new users: ChatGPT Go free year (from 4 Nov 2025) now renews at Rs 399/month; Jio's Google AI Pro offer stopped new claims after 29 Oct 2026; Airtel's Perplexity Pro offer is 'mostly over'. Google's free Gemini year is for college students only. Still relevant: IndiaAI Compute Portal (subsidised GPUs around Rs 65-92 per GPU-hour, open to startups and MSMEs after registration and approval); AIKosh free datasets and models; AWS Activate (US$1,000 credits for self-funded startups with a website); Google for Startups Cloud Program (large credits, mainly for funded startups); Microsoft for Startups (amounts unconfirmed); OpenAI Academy India (free learning content, small business owners included); YUVA AI for All; Google DeepMind AI Research Foundations (free). Google.org's US$15 million MSME AI fund via The/Nudge (Oct 2026) is funding for tools, not something to sign up for yet. None of the cloud credits are needed in year 1.

### Time-sensitive facts

- [high] NPTEL Jan 2027 cycle: enrolment for 4/8/12-week courses 14 Dec 2026 - 25 Jan 2027 (5 PM IST); courses start 18 Jan 2027 (second set 15 Feb 2027); exam registration 21 Dec 2026 - 12 Feb 2027; exams for 4/8-week courses 20-21 Mar 2027. (as of 2026-12-23)
- [medium] NPTEL Introduction to Machine Learning (IIT Madras) Jan 2027 run: 18 Jan - 9 Apr 2027, enrol until 25 Jan 2027, exam 16 Apr 2027. (as of 2026-12-23)
- [medium] NPTEL optional proctored exam fee is about Rs 1,000 per course (Careers360 says Rs 500-1,000 depending on course); final score reported as 25% assignments plus 75% proctored exam. (as of 2026-12-23)
- [medium] NPTEL Introduction to LLMs (IIT Delhi/IIT Bombay) has a Jan-Apr 2027 run (noc27-cs42) marked 'Enrol now'; the Jul-Oct 2026 run enrolled 22 May - 27 Jul 2026. (as of 2026-12-23)
- [medium] CampusX DSMP 2.0 costs Rs 10,600 (3-year validity); CampusX One is Rs 9,999 for 1 year of all 28 courses or Rs 14,999 for 2 years. (as of 2026-12-23)
- [medium] Krish Naik Academy: 2.0 Ultimate Data Science & GenAI Bootcamp Rs 10,000 incl. GST (started 11 Jan 2026); 3.0 cohort Rs 12,000 incl. GST (started 6 Sept 2026). (as of 2026-12-23)
- [medium] Codebasics offers a 30-day refund on self-paced bootcamps (policy updated 27 Nov 2026); AI Engineering & Data Science Bootcamp 4.0 listed at US$345. (as of 2026-12-23)
- [medium] Vizuara 'Build LLM from Scratch [July 2026]' is listed at Rs 10,000 (against Rs 30,000), 194 hours. (as of 2026-12-23)
- [medium] Scaler Data Science & ML programme total fee is Rs 3,99,000 (12 months). (as of 2026-10)
- [medium] IIIT Bangalore / upGrad Executive Diploma in ML & AI total fee is Rs 3,40,000. (as of 2026-12-23)
- [medium] ML Zoomcamp 2026 live cohort started 14 Sept 2026 and runs to Dec/Jan; it runs once a year, so the next is expected around Sept 2027 (not announced). Certificate only via the live cohort. (as of 2026-12-23)
- [high] LLM Zoomcamp 2026 ran 8 June - 17 Sept 2026 and is closed; next cohort not announced. (as of 2026-12-23)
- [high] Google x Kaggle 5-Day AI Evaluation Intensive runs 25-29 Jan 2027, free; the AI Agents (vibe coding) intensive ran 15-19 June 2026. (as of 2026-12-23)
- [medium] ChatGPT Go's free year for India (from 4 Nov 2025) is ending and renews at Rs 399/month; Jio's free Google AI Pro stopped new claims after 29 Oct 2026; Airtel's Perplexity Pro offer is mostly over. (as of 2026-12-01)
- [high] Microsoft retired exam AI-900 on 30 June 2026 and replaced it with AI-901 for the Azure AI Fundamentals certification. (as of 2026-12-23)
- [high] Google Cloud Generative AI Leader exam registration fee is US$99 plus tax; 90 minutes, 50-60 questions. (as of 2026-12-23)
- [high] YUVA AI for All is free, a little over 4 hours, six modules, with a Government of India certificate; announced in 11 Indian languages including Hindi. (as of 2026-12-23)
- [medium] SWAYAM Plus AI for All: latest batch registration closed 10 May 2026 (AI for Aspiring Engineers Rs 500 plus GST; AI for Administrators and Prompt Engineering Rs 100 plus GST); Hindi batch of six courses closed 26 Jan 2026. No later batch found. (as of 2026-12-23)
- [medium] IndiaAI Compute Portal offers GPUs at around Rs 65 per GPU-hour on average (38,000+ GPUs onboarded); startups and MSMEs can apply after registration and approval. (as of 2026-07)
- [medium] AWS Activate Founders tier gives US$1,000 in credits to self-funded, pre-Series B startups under 10 years old with a website and a paid-plan AWS account. (as of 2026-12-23)
- [medium] fast.ai's Practical Deep Learning course has had no new edition since 2022; the forums show posts as late as 22 Nov 2026, including a thread on the course's future. (as of 2026-12-23)
- [high] The Fifth Elephant 2026 annual conference was held 31 July 2026 at NIMHANS Convention Centre, Bangalore; 2027 dates not announced. (as of 2026-12-23)
- [medium] IIT Madras BS in Data Science and Applications total fee is Rs 3,86,000 - 4,50,000. (as of 2026-12-23)

### Rejected and why

- Scaler Data Science & ML / AI & ML programmes: About Rs 3,99,000 for 12 months; built for job switchers. Mixed Blind/Trustpilot reviews, including refund complaints. Most search hits about its reputation are Scaler's own pages. Nothing in it serves deep understanding better than free material.
- upGrad / IIIT Bangalore Executive Diploma in ML & AI; upGrad IIT Kharagpur Executive PG Certificate: Rs 3,40,000 for the IIIT-B diploma; IIT KGP certificate fee not found. Credential product, bottom-up and slow. Student petition and the INSOFE/KnowledgeHut closure show a pattern of placement and refund complaints (allegations, not rulings).
- Great Learning PG programmes in AI/ML: Rs 2.5-3.5 lakh plus GST depending on listing. A reported dispute over an IIT Bombay programme being sold as a 'postgraduate programme' (later dismissed). Credential-led, not needed.
- Simplilearn (including IIT Kanpur Professional Certificate in AI & ML): About Rs 1,53,400. Multiple consumer complaints about its job-guarantee programme refunds (2022-23) and a 7-day refund window counted from purchase.
- PW Skills Data Science / GenAI courses: Cheap (EMI from Rs 2,499) but placement-oriented; Trustpilot complaints about misleading placement commitments; one PW Skills course lists no refunds after batch purchase. No evidence of depth.
- Krish Naik Academy live bootcamps (2.0/3.0 Ultimate Data Science & GenAI): Rs 10,000-12,000 for 12 months of live weekend classes. Breadth and job focus, tool-tour style; no independent reviews found; official pages show placeholder reviews. Live schedule adds pace but not depth.
- ChaiCode GenAI with Python cohorts (Hitesh Choudhary / Piyush Garg): Rs 4,999-6,999 for 5 weeks, Hinglish. Aimed at existing developers building LLM apps; does not teach how models work. Admission was closed on the listing seen. Possibly useful much later for agency app-building.
- AlmaBetter, GUVI, Coding Ninjas data science programmes: Placement-led programmes (AlmaBetter live programme Rs 88,500); isolated refund complaints for GUVI and Coding Ninjas; no evidence any offers deeper teaching than free resources.
- IIT Madras BS in Data Science and Applications (as a route for this learner): Rigorous and respected, but Rs 3.86-4.5 lakh over several years with qualifier exams and in-person quizzes; bottom-up and far too slow. Whether its lectures are publicly viewable could not be confirmed today.
- IIT Madras CODE 'Foundations of Machine Learning' executive certificate: Rs 70,000 plus GST (2025 listing) for content comparable to free NPTEL lectures.
- Vizuara high-priced bootcamps (AI Bootcamp bundle, research bootcamps): Rs 60,000 to Rs 1,25,000; research-mentorship products for a different audience; only vendor testimonials found.
- Amazon ML Challenge and Smart India Hackathon: Amazon ML Challenge is for engineering students in teams (2026 edition ran 25-27 Sept); Smart India Hackathon is student-focused (from memory, not checked today). A founder is not eligible.
- Free telecom/AI subscription bundles (Jio Google AI Pro, Airtel Perplexity Pro, ChatGPT Go free year): Closed to new sign-ups as of Dec 2026 per Business Today; cannot be planned around.
- NPTEL 'Machine Learning (ML) in Hindi' (IIIT Delhi): Only Hindi-medium NPTEL ML course found, but Class Central flags it as possibly unavailable and the last run seen was 2024; theory-led with 1997/2006 textbooks.
- Unofficial reseller sites for paid Indian courses (e.g. Course Heist): Sell CampusX DSMP for Rs 199; not official, likely pirated, no support or legitimate access.
- Ed-tech 'completion' certificates and IIT-branded executive certificates as client credentials: Completion certificates signal attendance, not skill; executive certificates cost lakhs and are not degrees. A portfolio plus one cheap vendor exam gives more for far less.

### Open questions (not settled by research)

- Reddit threads (r/developersIndia, r/learnmachinelearning) did not surface in any search today, so practitioner sentiment on CampusX, Krish Naik, Codebasics and Vizuara paid courses is unverified. The 'none is needed' conclusion rests on price/content comparison and complaint records, not on community consensus.
- Are IIT Madras BS degree lectures (Python, statistics, ML Foundations, ML Techniques) publicly viewable without enrolling? Not confirmed today.
- Do CampusX and Krish Naik run active public Discord/Telegram communities in 2026? Only a Codebasics Discord listing was found. A Hinglish peer group remains the biggest gap in the accountability plan.
- Is The Joy of Computing using Python (and Deep Learning - IIT Ropar) actually offered in the Jan 2027 NPTEL cycle, and with what exam dates? Check nptel.ac.in before 25 Jan 2027.
- What exactly is in Google DeepMind's AI Research Foundations (modules, prerequisites, coding level)? It looks like a strong fit for the 'build your own model' phase but the syllabus was not seen.
- Refund terms for CampusX DSMP 2.0 and Vizuara courses were not found.
- Official INR prices for Google, AWS and Microsoft certification exams in India were not confirmed; figures given are USD list prices or secondary-source INR numbers.
- Learner's city is unknown, so which GDG chapter or meetup is reachable cannot be specified.
- PyCon India 2026 dates and venue could not be confirmed; 2027 plans unknown.
- Will SWAYAM Plus open a new AI for All batch (including Hindi) in early 2027? No announcement found.
- Does the learner want a certificate at all? If yes, the designer should pick one target (NPTEL LLMs or Deep Learning, or a vendor exam) and place it on the timeline.

## learning-science

Top-down is right for this learner only in its guided form. Unassisted discovery loses to explicit instruction for novices (Alfieri 2011, d = -0.38) while guided/enhanced discovery wins (d = +0.30). Perkins' "whole game" is explicitly a "junior version", and fast.ai's version is a complete working example, so it is compatible with cognitive load theory if each project runs: guided whole task, then worked example, then faded completion task, then from-scratch rebuild, with short bottom-up drills whenever a prerequisite (Python basics, vectors, derivatives) blocks progress.

The two best-evidenced retention tools are retrieval practice (Rowland 2014, g = 0.50; 0.69 at delays over a day) and spacing (Cepeda 2006/2008). Both feel worse than rereading or watching, and learners misjudge them (Roediger and Karpicke 2006; Deslauriers 2019), so the course must schedule them rather than leave them to choice. Assessment must be delayed and unaided, because performance during a session is not learning (Soderstrom and Bjork 2015).

AI help is the biggest risk and the biggest opportunity. Unrestricted chat raised practice scores 48% but cut unaided exam scores 17% (Bastani 2025). Developers learning a library with AI scored 50% vs 67% on comprehension, except those who asked conceptual questions (Anthropic 2026, n = 52). A December 2026 preprint found Gemini Guided Learning helped on assisted worksheets but hurt unaided post-tests on neural-network concepts. Rule: attempt first, ask for hints and explanations, never delegate, test without AI.

Adherence evidence is weak: nudges fade (Kizilcec 2020), so rely on fixed calendar slots, a public weekly output and a real deadline. Hour, card-count and session-length figures below are my practitioner estimates, not trial results. I found no Hinglish learning-science resource of adequate quality; the course itself should state these rules in Hinglish.

### Key recommendations

- Structure every module as a 4-step loop: (1) run a complete guided project, (2) study it as a worked example with predict-then-run on each cell, (3) redo it with parts blanked out (completion task), (4) rebuild it from a blank notebook. Only then teach the theory behind it in depth.
- Project 1 must be fully guided (copy, run, modify one thing at a time). No open-ended 'figure it out' tasks until the learner can read and edit Python unaided. Unassisted discovery is the one top-down variant with negative evidence for novices.
- Switch to bottom-up the moment a prerequisite blocks progress: Python syntax, arrays/shapes, vectors and matrices, derivatives/chain rule. Teach it in a short drill block to fluency, then return to the project. Plan top-down, execute granular steps bottom-up.
- Fade guidance on a schedule (expertise reversal): by the third or fourth project in a topic the learner should start from a problem statement, not a tutorial. Add 10-20 minute 'try before you are told' attempts only once the learner has enough prior knowledge to generate a wrong-but-sensible attempt.
- Cap video at roughly one third of study time. Every video segment ends with a closed-notebook action: write 3 questions, predict an output, or re-type the code from memory. Never count watching as progress; count unaided outputs.
- Anki with FSRS at the default 90% desired retention, 10-15 minutes daily, 5-8 new cards on study days (hard cap 10). Cards are written by the learner, only after understanding, one idea per card. Card counts are a practitioner estimate.
- Card types for ML: concept 'why / what happens if' cards, compare-and-contrast cards, tensor-shape and 'predict the output' micro-code cards (3-6 lines), and recurring API idioms. Do not card whole derivations or whole programs; practise those on a blank page instead.
- Re-implement each project from memory on an expanding schedule: +2 days, +1 week, +1 month, +3 months, each time closed-book first, then diff against the original and log the gaps. Three or more spaced successful rebuilds is the target.
- Weekly review (45-60 min, fixed slot): blank-page brain dump of the week, error-log review, one 5-minute Feynman explanation recorded in Hinglish for a non-technical listener, and a self-quiz on questions written the previous week.
- Monthly checkpoint (about 2 hours): one transfer task (same technique, new dataset, or change one component and predict the effect before running), one old-project rebuild, prune or rewrite bad cards.
- AI tutor contract: attempt first for at least 10-15 minutes; ask for a hint, an explanation or a check, never the solution; type all code yourself; explain every AI-suggested line back; no code autocomplete in the first months; all checkpoints are AI-free.
- Use AI as an examiner more than as an answerer: ask it to quiz you, to find holes in your explanation, and to generate transfer variants. Verify its factual claims by running code; AI tutors still make errors.
- Keep an error log (bug or misconception, what I believed, what is true, how I found out) and convert recurring entries into cards. This is deliberate practice on the learner's actual weak points.
- Adherence design: fixed calendar slots (same time, same place), an if-then plan for missed days, a 15-minute 'minimum day' (Anki plus one predict-then-run), one public weekly post, and a real external deadline or study partner. Expect about two months before the routine feels automatic.
- Budget 7-10 hours per week for a busy founder: 4-5 build sessions of 60-90 minutes, daily 10-15 minutes of Anki, one weekly review hour. Protect 7+ hours of sleep; do not study new material when sleep-deprived.

### Questions and answers

- Q: 1a. Which techniques have the strongest evidence, with effect sizes?
  A [high]: Practice testing and distributed practice are the only two rated high utility by Dunlosky 2013. Testing vs restudy: g = 0.50 overall, 0.69 when the final test is more than a day later (Rowland 2014). Worked examples: g = 0.48 (Barbieri 2023, maths). Interleaving: g = 0.42 overall (Brunmair and Richter 2019); a 54-class maths RCT found d = 0.83 (Rohrer 2020). Self-explanation prompts: roughly g = 0.40-0.70 by prompt type (Bisra 2018). Teaching after preparing: g = 0.56 (Kobayashi 2019). Problem-solving before instruction: g = 0.36 (Sinha and Kapur 2021).
- Q: 1b. Boundary conditions: when do these techniques fail?
  A [high]: Testing: no benefit, even a loss, at 5-minute delays (81% restudy vs 75% tested; reversed to 40% vs 61% at one week); transfer is conditional (about d = 0.40, Pan and Rickard 2018). Spacing: a too-short gap hurts more than a too-long one. Interleaving: weak for text and words; needs similar-looking categories. Worked examples: benefit shrinks or reverses with expertise; added self-explanation prompts reduced it in maths. Productive failure: favoured instruction-first for grades 2-5 and domain-general skills; advantage over other preparatory activities was non-significant. Unassisted discovery: d = -0.38.
- Q: 1c. Spacing schedule, sleep, exercise and over-claimed ideas
  A [medium]: Optimal gap is about 20-40% of a one-week retention target, falling to about 5-10% for one year (Cepeda 2008), which supports expanding intervals. A night without sleep before learning impairs memory (g = 0.62; 0.46 bias-corrected), after learning g = 0.28 (0.17 corrected) (Newbury 2021). Acute exercise helps modestly before or after study, not during. Over-claimed: Bloom's 2 sigma (pooled tutoring is nearer 0.37 SD), the 10,000-hour rule (deliberate practice explained 4% of variance in education), rereading and highlighting (low utility).
- Q: 2a. Is pure top-down / discovery learning good for novices?
  A [high]: No, not in its pure form. Across 164 studies, unassisted discovery was worse than explicit instruction (d = -0.38), while discovery with feedback, worked examples and scaffolding was better than other instruction (d = +0.30). Kirschner, Sweller and Clark argue minimal guidance overloads novice working memory. Skycak makes the same point for ML: top-down play motivates but gives surface understanding, and missing prerequisites block progress. A zero-coding beginner dropped into an open project will mostly copy without learning.
- Q: 2b. How to reconcile the 'whole game' with cognitive load theory
  A [medium]: They conflict less than they appear to. Perkins asks for a simplified 'junior version' of the whole game plus deliberate work on the hard parts. fast.ai starts from a complete working system, which is a worked example of the whole task, not discovery. The 4C/ID model formalises this: whole tasks sequenced simple to complex with high support that fades, supportive theory, just-in-time procedures, and part-task drills for skills that must be automatic. Perkins' framework itself has no independent efficacy trials that I found.
- Q: 2c. Concrete design rules for a project-first course
  A [medium]: (1) Guided whole project first: run, predict, modify. (2) Same project as worked example, then completion task, then blank-notebook rebuild. (3) One new idea per step; give subgoal labels for code blocks. (4) Theory after the project, tied to what the learner just saw. (5) Go bottom-up for hierarchical prerequisites (syntax, linear algebra, calculus) and drill to fluency. (6) Fade support as skill grows. (7) Add brief struggle-first attempts only after some prior knowledge exists. (8) Interleave old project types into later practice.
- Q: 3a. What to put into spaced repetition for ML, and how many cards
  A [medium]: Card only what is understood (Wozniak rule 1), one small answer per card (rule 4), tightly scoped and consistent (Matuschak). Good ML cards: why a step exists, what breaks if it is removed, comparisons, tensor shapes, predict-the-output snippets, recurring API idioms. Keep derivations and whole programs for blank-page practice. Volume: 5-8 new cards on study days, cap 10, about 10-15 minutes of daily review at 90% desired retention. These volumes are practitioner estimates; spaced repetition for conceptual understanding has supportive but informal evidence only.
- Q: 3b. Schedule for re-implementing projects, weekly and monthly reviews
  A [medium]: Rebuild each project closed-book at +2 days, +1 week, +1 month and +3 months, then compare with the original and log gaps; this follows the Cepeda gap ratios and the successive-relearning finding that three or more spaced sessions beat one. Weekly (45-60 min): blank-page recall, error-log review, self-quiz. Monthly (about 2 hours): a transfer task on new data, one old rebuild, card pruning. The exact intervals are my application of the research, not a tested protocol.
- Q: 3c. Feynman-style teaching in Hinglish, error log, learning in public, time budget
  A [medium]: Teaching helps mainly when the learner studies expecting to teach (g = 0.48 with expectancy, about zero without; Kobayashi 2024), so announce the weekly explanation in advance. Format: a 5-minute Hinglish voice note or short post for a non-technical listener, no notes. Error log: belief, reality, how found, card if recurring. Public posting adds expectancy and accountability; evidence for it specifically is anecdotal. Weekly budget: about 1.5 hours Anki, 5-7 hours building, 1 hour review, total 7-10 hours.
- Q: 4a. What does the evidence say about AI assistants and learning?
  A [medium]: Design and usage decide the sign. Harm: plain chat +48% in practice but -17% on the unaided exam (Bastani 2025); AI-assisted library learning 50% vs 67% on comprehension (Anthropic 2026); a GPT-4o course assistant linked to 0.27-0.37 SD lower grades within courses (Maryland working paper, unreviewed); Gemini Guided Learning g = -0.86 and -1.01 on unaided post-tests (December 2026 preprint, 54 per study). Benefit: a structured tutor beat active learning by 0.63 SD (Kestin 2025); tutor-style use kept gains a week later while delegation did not (Contractor and Reyes 2026).
- Q: 4b. Evidence-based rules for using an AI tutor without harming learning
  A [medium]: Complement, do not substitute (Lehmann et al.): ask for explanations, hints and checks, not solutions. Attempt before asking. Type and explain every line yourself; novices' metacognitive problems get worse with code generation (Prather 2024). Keep all assessments AI-free, since assisted scores overstate learning. Do not assume a 'study mode' label protects you; it is untested for ChatGPT and Claude and negative in one Gemini study. Verify claims by running code: a supervised trial still logged 11 false maths statements. Low prior knowledge raises the risk.
- Q: 5. How can a solo learner tell real understanding from illusion?
  A [medium]: Never trust in-session fluency or the feeling of learning: performance during practice is a poor index of learning, and students rated passive lectures higher while learning less. Use delayed, unaided checks: (1) predict-then-run before every execution; (2) blank-notebook rebuild after a week or more; (3) explain to a novice in Hinglish without notes; (4) transfer: new dataset, or change one component and predict the effect; (5) quizzes written this week, answered next week; (6) break-and-fix debugging; (7) AI as examiner. Suggested pass bar: 80% unaided after 7+ days (my heuristic).
- Q: 6a. What makes self-learners finish?
  A [medium]: Evidence is modest. MOOC completion did not improve in six years of edX data. In 250 courses with 250,000 learners, plan-making and similar nudges lifted early engagement but not completion. Fixed pacing helps a little: one MITx course lost about 6% completion when made self-paced, and a fixed-schedule programming MOOC kept more students. If-then plans have a general effect of d = 0.65 on goal attainment. Habits took a median 66 days (18-254); one missed day did not matter. Cohort and commitment-device figures come mostly from vendors or secondary reports.
- Q: 6b. Realistic weekly hours, session length, breaks and sleep for a busy founder
  A [low]: My recommendation, not a trial result: 7-10 hours a week across 5-6 days, in 60-90 minute build sessions plus 10-15 minutes of daily cards, because spacing beats one long weekend block. No validated optimal session length exists; fixed Pomodoro breaks looked more efficient in one 87-student study and no better in a 2025 replication, so take a short break when focus drops. Sleep 7+ hours and skip new material after a lost night. Exercise before or after study, not during.

### Time-sensitive facts

- [medium] Anki's latest stable desktop release is listed as 26.11 (9 December 2026); another source cites 26.09.4. (as of 2026-12-23)
- [medium] Anki is free on desktop, AnkiWeb and Android (AnkiDroid); the iPhone app (AnkiMobile) is a one-time purchase of about US$24.99 in the US store. India App Store price not confirmed. (as of 2026-12-23)
- [high] Anki's FSRS default desired retention is 90%; the manual warns workload rises quickly above 90%. Sources conflict on whether FSRS is enabled by default for new installs. (as of 2026-12-23)
- [low] One source reports that in February 2026 Anki's author announced a gradual transition of stewardship to AnkiHub. Not independently verified. (as of 2026-12-23)
- [medium] Math Academy costs US$49 per month per student, no free trial, 30-day money-back guarantee (INR price not listed; convert at the current rate). (as of 2026-10-08)
- [high] The Math Academy Way is free as PDF/EPUB from the author's site; the copy found is a working draft updated 27 December 2024. (as of 2026-12-23)
- [medium] Make It Stick paperback sells for roughly ₹350-600 in India (Flipkart tracker average ₹352; list price ₹599). (as of 2026-09)
- [medium] Learning How to Learn on Coursera is free to access with a paid certificate; a third-party listing shows Hindi among subtitle languages. (as of 2026-12-23)
- [low] ChatGPT study mode is reported available on all plans including Free; Gemini Guided Learning is reported available to free accounts; Claude's learning mode status on the free plan is unclear (reported to survive as an installable 'learn' skill). (as of 2026-12-23)
- [medium] "Your Brain on ChatGPT" remains an arXiv preprint (v2 dated 31 December 2025); no peer-reviewed publication found. (as of 2026-12-23)
- [medium] Eedi and Google DeepMind published a 1,179-student UK RCT on 29 October 2026: supervised AI tutor matched human tutors in-lesson; no clear gain reported on an independent maths test. (as of 2026-12-23)
- [medium] A University of Maryland randomised trial (EdWorkingPaper 26-1598, 2,379 undergraduates, GPT-4o course assistant) reports 0.27-0.37 SD lower grades within courses; not peer reviewed. (as of 2026-12-23)
- [medium] Contractor and Reyes (arXiv 2607.08849, revised October 2026): AI access raised unaided test scores about 0.21-0.27 SD; gains persisted a week later for tutor-style use and faded for delegation. (as of 2026-12-23)

### Rejected and why

- Pure discovery / unguided 'just build something' as the starting method: Unassisted discovery underperforms explicit instruction (d = -0.38, 164 studies). For a zero-coding novice it produces copying and overload. Keep top-down, but guided.
- "Your Brain on ChatGPT" (MIT Media Lab) as design evidence: Still a preprint as of its December 2025 revision; 54 participants, 18 in the key session; a published comment estimates about 159 were needed. Authors themselves reject the 'AI makes you dumb' reading. Use Bastani and the Anthropic RCT instead.
- Bloom's 2-sigma result as a target or promise: The original mixed tutoring with a stricter mastery criterion; later syntheses put tutoring nearer 0.33-0.37 SD. Do not promise two-sigma gains from mastery learning or AI tutors.
- Pooled 'ChatGPT improves learning' meta-analyses (g about 0.67 to 1.1): Dominated by short quasi-experiments with assisted outcomes and extreme heterogeneity; one widely cited one (Wang and Fan 2025) is reported retracted. Not a basis for trusting unrestricted AI use.
- Vendor and blog comparisons of ChatGPT Study Mode, Gemini Guided Learning and Claude learning mode: No controlled outcome data; some are vendor-linked scorecards. The only direct study found (Gemini, December 2026) showed lower unaided post-test scores.
- Rereading, highlighting and summarising notes as main study methods: Rated low utility by Dunlosky 2013. They create fluency without retention.
- Fixed Pomodoro timing as an evidence-based rule: One 87-student study favoured it; a 2025 replication found faster fatigue and no productivity gain. Treat breaks as personal preference.
- Ultralearning (Scott Young) as a course spine: Useful ideas (directness, drill, retrieval) but a popular book built on anecdotes by a non-researcher; could not confirm details beyond secondary summaries today. Optional motivation reading only.
- The 10,000-hour rule and the 21-day habit rule: Deliberate practice explained about 4% of variance in education outcomes (Macnamara 2014); habit formation took a median 66 days with a range of 18 to 254 (Lally 2010).
- Reminder emails or a one-time study plan as the adherence mechanism: In 250 MOOCs with 250,000 learners these raised early engagement but not completion.

### Open questions (not settled by research)

- How many hours per week can the learner really protect, and at what time of day? The 7-10 hour budget is my assumption.
- Phone platform: on iPhone the Anki app is paid (India price unconfirmed); on Android it is free.
- Which AI assistant and plan does the learner use? Tutor-mode availability and behaviour differ and change often; none has solid outcome evidence.
- Is the learner willing to post weekly in public (Hinglish), or would a private study partner or mentor be a better accountability device?
- No high-quality Hinglish resource on learning science was found in this pass (not searched exhaustively). Should the course include its own short Hinglish 'how to study' primer?
- Exact pooled effect in Adesope et al. 2017 (secondary sources give 0.51 to 0.70) and the Kulik 1990 mastery-learning figure were not confirmed today.
- Nielsen's specific time-per-card estimates and any recommended daily new-card count could not be confirmed; card volumes here are practitioner estimates to be tuned after two weeks of real data.
- Evidence for spaced repetition on conceptual and coding knowledge (as opposed to facts) is informal (Matuschak's Quantum Country notes); the retention system should be reviewed after the first month.
- Hindi subtitle availability for Learning How to Learn should be checked on the Coursera page itself, and INR prices for The Programmer's Brain and Making Learning Whole were not found.
