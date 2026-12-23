# AI साधना: शून्य से अपने GPT तक, और उसके आगे

**पूरा course plan** (स्थिति: 23 दिसंबर 2026)

यह plan आपके लिए बना है: भारत में digital agency शुरू कर रहे founder, coding का कोई अनुभव नहीं, रोज़ लगभग 1 घंटा, और चार लक्ष्य: अपना ChatGPT जैसा model खुद बनाना, agency और clients के लिए AI, image/vision models, और research के स्तर की गहराई।

यह document नक्शा है: क्या सीखना है, किस क्रम में, किससे, कितने समय में, और याद कैसे रहेगा। हर दिन के छोटे कदम (क्या खोलना है, क्या type करना है) website के modules में होंगे; website की योजना खंड 15 में है। जो शब्द नए लगें, उनका सादा मतलब परिशिष्ट A में है।

## 1. एक नज़र में

| बात | जवाब |
|---|---|
| Course | {{N_MODULES}} modules: {{N_PHASES}} phases, और बीच-बीच में {{N_SPRINTS}} छोटे agency sprints |
| तरीका | Top-down: हर module में पहले चलता हुआ project, फिर उसके पीछे की समझ, फिर खाली notebook से खुद दोबारा बनाना |
| पहला model | पहले ही दिन, बिना code के |
| पहला image classifier (fast.ai के सहारे) | सुझाई रफ़्तार पर {{P1M1_B}} में |
| बिना मदद के, खाली notebook से अपना classifier | Phase 1 के आख़िर में: सुझाई रफ़्तार पर {{P1_B}} |
| अपना GPT, हर line समझकर | Phase 4 के आख़िर में: सुझाई रफ़्तार पर {{CORE_B}}; सिर्फ़ 1 घंटा रोज़ पर {{CORE_A}} |
| पहली बार सीखने के घंटे | अपने GPT तक {{H_CORE}}; पूरा course {{H_TOTAL}} |
| खर्च | ₹0 में पूरा हो सकता है। वैकल्पिक: एक AI plan, लगभग ₹399 महीना |
| भाषा | जहाँ अच्छा Hinglish स्रोत है वहाँ Hinglish। जहाँ English साफ़ तौर पर बेहतर है (जैसे GPT खुद बनाना) वहाँ English, Hinglish सहारे के साथ |

"सुझाई रफ़्तार" का मतलब है: रोज़ 1 घंटा, और weekend पर 2 घंटे का एक अलग block। क्यों, यह खंड 2 और 3 में है।

## 2. सीधी बात: चार चीज़ें जो शुरू करने से पहले जान लीजिए

**1. "जल्दी", "1 घंटा रोज़" और "चारों लक्ष्य" एक साथ नहीं चल सकते।** अपने GPT तक पहली बार सीखने का काम ही {{H_CORE}} घंटे का है। सिर्फ़ 1 घंटा रोज़ पर इसमें {{CORE_A}} लगेंगे, और चारों लक्ष्यों तक {{ALL_A}}। शुरू में मैंने आपसे 1 घंटा रोज़ पर "18 से 24 महीने" कहा था। पूरा हिसाब लगाने पर, दोहराने का समय जोड़कर, यह उससे ज़्यादा निकला; वह अंदाज़ा कम था। मेरा सुझाव: रोज़ के 1 घंटे के साथ weekend पर 2 घंटे जोड़िए। तब अपना GPT {{CORE_B}} में बनता है। हफ़्ते के ये 9 घंटे एक व्यस्त founder के लिए निभाने लायक़ हैं; यह मेरा अंदाज़ा है, कोई नापा हुआ नतीजा नहीं।

**2. रास्ता लंबा है, पर नतीजे जल्दी-जल्दी आते हैं।** पहला model पहले दिन। Agency के काम की पहली चीज़ तीसरे हफ़्ते के आसपास (sprint 1)। fast.ai के सहारे पहला image classifier {{P1M1_B}} में, और बिना मदद के अपना classifier {{P1_B}} में। हर phase के आख़िर में हाथ में एक ठोस सबूत होता है जिसे आप किसी को दिखा सकते हैं।

**3. पूरा course Hinglish में नहीं हो सकता।** खोज में यह निकला: Hinglish में गहराई वाला एक ही भरोसेमंद स्रोत-परिवार है, CampusX। Python के लिए अच्छे Hinglish courses हैं। पर दो जगह English का कोई Hinglish जोड़ नहीं मिला: fast.ai जैसा top-down course, और Karpathy जैसा "GPT को code में खुद बनाओ"। इसलिए बनाने वाले हिस्से English स्रोतों से होंगे, और समझाने वाली परत Hinglish में: website के अपने notes, CampusX, और 3Blue1Brown के official Hindi audio।

**4. AI से code लिखवाना सीखने का सबसे बड़ा ख़तरा है।** दो अध्ययन यही दिखाते हैं। Bastani (2025): खुली ChatGPT के साथ अभ्यास के अंक 48% बढ़े, पर बिना AI की परीक्षा में 17% गिरे। Anthropic (2026): AI की मदद से नई library सीखने वालों ने समझ की जाँच में 50% पाए, बिना AI वालों ने 67%। इसलिए इस course में AI "गुरु" है, "लेखक" नहीं। नियम खंड 6 में हैं।

## 3. कितना समय लगेगा

समय ऐसे गिना गया है:

- **Module के घंटे** = उस module को पहली बार सीखने का समय (पाँचों कदम, खंड 4)। पूरे course में {{H_TOTAL}} घंटे।
- **दोहराने का समय** = हर module का मुख्य काम खाली notebook से चार बार और बनाना (हर बार {{REBUILD_MIN}} से {{REBUILD_MAX}} मिनट माना है, module के आकार के हिसाब से), और एक हफ़्ते बाद वही quiz दोबारा ({{QUIZ_REPEAT}} मिनट)। पूरे course में यह लगभग {{H_EXTRA_TOTAL}} घंटे और जोड़ता है, यानी क़रीब {{PCT_EXTRA}}%।
- **हर पढ़ाई के दिन के तय {{DAILY_FIXED}} मिनट**: 10 मिनट revision cards और 5 मिनट डायरी। हफ़्ते में एक बार {{WEEKLY_REVIEW}} मिनट का review।
- इन सबके बाद modules के काम के लिए "सिर्फ़ 1 घंटा रोज़" में हफ़्ते के {{WORK_A}} घंटे बचते हैं; weekend के 2 घंटे जोड़ने पर {{WORK_B}} घंटे।

{{TIMELINE}}

इस तालिका को ऐसे पढ़िए:

- ये अनुमान हैं, वादे नहीं। Module के घंटे मेरा अंदाज़ा हैं; किसी को 30% कम लगेगा, किसी को 30% ज़्यादा।
- दोहराने का समय ऊपर की तरफ़ गिना है (चारों बार पूरा समय)। असल में तीसरी-चौथी बार काम तेज़ होता है।
- तालिका का समय वह है जब उस पड़ाव का आख़िरी module पहली बार पूरा होता है। उसके कुछ "दोबारा बनाना" उसके बाद के हफ़्तों में लौटते हैं।
- बीमारी, काम का दबाव और छुट्टियाँ इसमें नहीं हैं। साल में 4 से 6 हफ़्ते का ढीलापन मानकर चलिए।
- Website आपकी असली रफ़्तार देखकर ये तारीख़ें खुद निकालेगी और बदलती रहेगी।

**रफ़्तार बढ़ाने के सही तरीके:** weekend block जोड़ना; रोज़ का समय और जगह तय रखना; video कम और हाथ का काम ज़्यादा।

**ग़लत तरीके:** दोहराना छोड़ देना (समय बचता दिखता है, पर कुछ महीनों में सब धुँधला हो जाता है; और आपने लंबे समय तक याद रखना माँगा है); AI से code लिखवाना; एक साथ कई courses चलाना।

**दो फ़ैसले जो आपके हैं (website बनने से पहले बदलना आसान है, बाद में मुश्किल)**

1. **अपने GPT के बाद का क्रम।** Phase 0 से 4 एक ही सीधा रास्ता है और अपने GPT पर ख़त्म होता है। उसके बाद मैंने agency (Phase 5), फिर vision (Phase 6), फिर research (Phase 7) रखा है, क्योंकि agency का काम सबसे जल्दी कमाई से जुड़ता है। Vision या research पहले चाहिए हो तो यह क्रम बदला जा सकता है।
2. **"GPT सबसे पहले" वाला छोटा रास्ता।** Trees और boosting, feature engineering, और CNN वाले चार modules (कुल 50 घंटे) अपने GPT के बाद किए जा सकते हैं। इससे GPT लगभग 2 से 3 महीने पहले बन जाएगा (यह मोटा अंदाज़ा है)। मैं इसकी सलाह नहीं देता: ये वही modules हैं जो agency के लिए सबसे जल्दी काम आते हैं (lead scoring, client को model समझाना), और Phase 2 और 3 के checkpoints इन्हीं पर टिके हैं, जिन्हें दोबारा लिखना पड़ेगा। पर अगर आपके लिए GPT की तारीख़ सबसे ऊपर है, तो यह रास्ता खुला है।

## 4. हर module कैसे चलता है: पाँच कदम

हर module इसी क्रम में चलता है। एक "कदम" एक बैठक का काम है (5 से 50 मिनट)।

1. **चलाओ।** एक पूरा, चलता हुआ project पहले ही चलाइए। अभी हर line समझना ज़रूरी नहीं। जब पूरा खेल पहले दिख जाता है, तो बाद का हर विचार किसी देखी हुई चीज़ से जुड़ता है।
2. **समझो।** वही project खोलकर पढ़िए। हर हिस्सा चलाने से पहले अंदाज़ा लगाइए कि क्या निकलेगा, फिर चलाकर देखिए। Concepts और उतना गणित, जितना इस project को चाहिए, यहीं आते हैं।
3. **भरो।** वही काम आधा बना हुआ मिलता है; ख़ाली जगहें आप भरते हैं।
4. **खुद बनाओ।** खाली notebook से, बिना AI के, पूरा काम दोबारा।
5. **पक्का करो।** Quiz, किसी ऐसे व्यक्ति के लिए अपने शब्दों में व्याख्या जो coding नहीं जानता, और revision cards।

**यह "बस कूद पड़ो" वाला top-down नहीं है।** शोध साफ़ है: बिना मदद के खुद खोजकर सीखना नए सीखने वालों के लिए सीधे सिखाने से कमज़ोर निकलता है (164 अध्ययनों का विश्लेषण, Alfieri 2011), जबकि मदद के साथ खोजना बेहतर निकलता है। इसलिए यहाँ पहला project पूरी तरह हाथ पकड़कर चलता है, और मदद धीरे-धीरे हटती है। जब कोई नींव रास्ता रोकती है (Python का syntax, vectors, derivative), तो वहीं रुककर उसका छोटा, सीधा अभ्यास होता है, फिर project पर वापसी।

**Video का नियम:** video कुल समय के एक-तिहाई से ज़्यादा नहीं। Video का हर टुकड़ा देखने के बाद notebook बंद करके कुछ करना होता है: अंदाज़ा लगाना, तीन सवाल लिखना, या code याद से दोबारा type करना।

**Checkpoint:** हर phase के आख़िर में एक checkpoint है: नया data, खाली notebook, तय समय, AI के बिना। Checkpoint पास करके ही अगला phase शुरू कीजिए। न हो पाए तो जो हिस्सा छूटा है वही दोहराइए; यह असफलता नहीं, system का काम है।

## 5. रोज़ और हफ़्ते का ढाँचा

**रोज़ के 60 मिनट**

| मिनट | काम |
|---|---|
| 10 | Revision cards: जो आज लौटे हैं |
| 45 | नया काम: module का अगला कदम, या आज का "दोबारा बनाना" |
| 5 | डायरी: तीन lines (क्या किया, क्या समझ आया, कहाँ अटके) |

**छोटा दिन (15 मिनट):** जिस दिन समय न हो, उस दिन सिर्फ़ cards (10 मिनट) और डायरी (5 मिनट)। मन हो तो एक छोटा कदम भी, पर वह ज़रूरी नहीं। नियम एक ही है: कोई दिन शून्य न जाए।

**हफ़्ते में एक बार ({{WEEKLY_REVIEW}} मिनट):** खाली पन्ने पर बिना देखे हफ़्ते भर का सार; error log पढ़ना; 5 मिनट बोलकर समझाना (Hinglish में, phone पर record करके); अगले हफ़्ते के दिन तय करना।

**Weekend block (सुझाव, 2 घंटे):** जो "दोबारा बनाना" इस हफ़्ते लौटे हैं, और वह काम जो एक बैठक में अच्छा होता है (जैसे model की training चलाना)।

**आदत के लिए:** एक ही समय, एक ही जगह। छूटे दिन का नियम पहले से तय: "अगर शाम का slot छूटा, तो सोने से पहले 15 मिनट वाला छोटा दिन।" आदत बैठने में अक्सर दो महीने के आसपास लगते हैं (एक अध्ययन में बीच का आँकड़ा 66 दिन था; किसी को 18 दिन लगे, किसी को 254), इसलिए शुरू के हफ़्तों में मन न लगना सामान्य है। जिस दिन नींद बहुत कम हुई हो, उस दिन नया काम नहीं, सिर्फ़ cards।

## 6. याद रखने का system

आपकी माँग थी कि जो सीखें वह लंबे समय तक याद रहे। इसके दो सबसे मज़बूत सबूत वाले औज़ार हैं: बिना देखे याद से निकालना (retrieval practice) और बढ़ते फ़ासले पर दोहराना (spaced repetition)। दोनों पढ़ने या video देखने से ज़्यादा मेहनत वाले लगते हैं, और लोग इन्हें अपने-आप नहीं चुनते। इसलिए course इन्हें खुद समय-सारणी में रखता है।

**Revision cards।** छोटे सवाल-जवाब, जो ठीक उस दिन लौटते हैं जब आप उन्हें भूलने के क़रीब होते हैं। Website में यह system बना होगा (FSRS नाम का तरीका, जो Anki app में भी है)। नियम: card तभी, जब बात समझ आ चुकी हो; एक card में एक ही बात; रोज़ ज़्यादा से ज़्यादा 6 नए cards; और अपने cards खुद लिखना सबसे अच्छा। पूरे program या लंबे हिसाब card में नहीं जाते; उनका अभ्यास खाली पन्ने पर होता है।

**दोबारा बनाना (rebuild)।** हर module का मुख्य काम खाली notebook से फिर बनाना, चार बार, बढ़ते फ़ासले पर: पहली बार के 2 दिन बाद, फिर उसके 1 हफ़्ते बाद, फिर 1 महीने बाद, फिर 3 महीने बाद। हर बार पहले बिना देखे, फिर अपने पुराने काम से मिलान, और जो छूटा वह error log में।

**एक हफ़्ते बाद का quiz।** वही quiz, बिना notes और बिना AI के। उसी दिन अच्छा कर लेना सीखने का सबूत नहीं है; एक हफ़्ते बाद कर पाना है।

**Error log।** हर ग़लती या ग़लतफ़हमी की तीन बातें: क्या ग़लत हुआ या मैंने क्या ग़लत माना था; सही क्या है और ग़लती क्यों हुई; अगली बार क्या करूँगा। जो ग़लती बार-बार हो, वह card बन जाती है।

**अपने शब्दों में समझाना।** हर module के आख़िर में, और हर हफ़्ते 5 मिनट बोलकर। जो बात आप बिना तकनीकी शब्दों के नहीं समझा पाते, वह अभी पक्की नहीं हुई।

**AI गुरु के पाँच नियम**

1. पहले 10 से 15 मिनट खुद कोशिश।
2. AI से इशारा, समझ या जाँच माँगिए; पूरा हल नहीं।
3. हर line खुद type कीजिए, paste नहीं।
4. Code चलाने से पहले लिखिए कि क्या निकलेगा।
5. Checkpoint, rebuild और एक हफ़्ते बाद वाला quiz AI के बिना।

AI का सबसे अच्छा इस्तेमाल परीक्षक की तरह है: "मुझसे सवाल पूछो", "मेरी व्याख्या में कमी ढूँढो"। Agency के काम में AI से काम करवाना अलग बात है (sprint 1); वहाँ दूसरे नियम हैं: हर तथ्य खुद जाँचना, और client की गोपनीय जानकारी डालने से पहले सोचना।

## 7. Roadmap: {{N_PHASES}} phases, {{N_MODULES}} modules

Modules इसी क्रम में चलते हैं (क्रम संख्या देखिए)। चार तरह के modules हैं:

- **Project** ({{N_PROJECTS}}): कुछ बनता है।
- **नींव** ({{N_FOUNDATIONS}}): कोई ऐसी बुनियाद जो आगे बार-बार काम आएगी (जैसे Python, backpropagation)।
- **Checkpoint** ({{N_CHECKPOINTS}}): phase के आख़िर की बिना-AI जाँच।
- **Agency sprint** ({{N_SPRINTS}}): 4 से 5 घंटे का छोटा काम, जो agency में तुरंत काम आए।

"Website की labs" वे छोटे interactive खिलौने हैं जिनमें आप model को छूकर देख सकते हैं (कुल {{N_LABS}})।

{{ROADMAP}}

## 8. गणित: कब, कितना, कैसे

- **पहले गणित का पूरा course नहीं।** हर project के साथ उतना ही गणित आता है जितना उस project को चाहिए, ठीक उस जगह जहाँ वह काम आता है। ऊपर roadmap में हर module के नीचे "गणित" वाली line यही बताती है। यह समय module के घंटों के भीतर है, अलग से नहीं।
- **हर टुकड़े का एक ही तरीका:** code में ज़रूरत दिखी; एक छोटा visual video; छोटी संख्याओं पर काग़ज़ पर हाथ से हिसाब; वही हिसाब NumPy में; अपने शब्दों में समझाना; cards।
- **शुरू में छोटा diagnostic** (`p0m3`): school के गणित में जो हिस्सा कमज़ोर निकले, सिर्फ़ वही दोहराना है।
- **चार पड़ाव, जो काग़ज़ पर हाथ से करने ही हैं:**
  1. M1 (`p2m4`): सीधी रेखा पर gradient descent के 3 कदम।
  2. M2 (`p3m2`): 2 परतों वाले network का पूरा backpropagation, ठोस संख्याओं के साथ।
  3. M3 (`p3m2`): softmax और cross-entropy का gradient।
  4. M4 (`p4m5`): 3 tokens पर एक attention head।
- **"अभी नहीं" सूची,** ताकि आप पीछे महसूस न करें: integration की तकनीकें, epsilon-delta वाली limits, हाथ से determinants, eigenvalues और SVD, hypothesis tests, measure theory। इनमें से जो चाहिए, वह Phase 7 में आता है।
- **Phase 7 में पक्की मरम्मत** (`p7m1`, 40 घंटे): तब तक हर विचार के लिए आपके पास अपना बनाया हुआ ठोस उदाहरण होगा, इसलिए वहाँ सीधा, क्रम से गणित पढ़ना ठीक है।
- **स्रोत:** 3Blue1Brown (visual समझ; official Hindi audio वाली playlist है), Khan Academy (अभ्यास; school के गणित के लिए Hindi site), StatQuest (statistics, कदम-दर-कदम), और दूसरी बार समझने के लिए CampusX की Maths for Machine Learning (Hinglish)। ईमानदार बात: इन तीन English स्रोतों के बराबर का Hinglish स्रोत खोज में नहीं मिला।

## 9. तीन datasets जो बार-बार लौटते हैं

एक ही data पर तीन-तीन बार काम होगा, हर बार ज़्यादा गहराई से। इससे हर विचार कई बार, बढ़ते फ़ासले पर मिलता है, और हर बार तुलना के लिए पिछला नतीजा मौजूद होता है।

| Data | क्या है | कहाँ-कहाँ लौटता है |
|---|---|---|
| Devanagari Handwritten Character Dataset | हाथ से लिखे 46 अक्षरों और अंकों की 92,000 छोटी तस्वीरें (32×32); licence CC BY 4.0 | Pixel वाला baseline (`p1m4`), fastai का model (`p1m5`), NumPy में अंक (`p3m1`), अपना CNN (`p3m6`), फिर ViT, VAE और diffusion (Phase 6) |
| Itihasa | लगभग 93,000 Sanskrit श्लोक, English अनुवाद के साथ; licence Apache-2.0 | अपना tokenizer (`p4m4`), अपना mini-GPT (`p4m7`), अनुवाद का fine-tune (`p5m5`), research capstone (`p7m8`) |
| UCI Bank Marketing | Bank के marketing calls की 45,211 rows: किसने offer लिया; licence CC BY 4.0 | Data की पड़ताल (`p2m1`), पहला model और leakage का सबक (`p2m2`), ईमानदार metrics (`p2m3`), client report (sprint 2), agency capstone (`p5m8`) |

आप Sanskrit सीख रहे हैं, इसलिए text के projects Sanskrit और Hindi पर रखे हैं: आपका अपना GPT श्लोकों पर train होगा, और उसके नतीजे आप खुद पढ़कर परख पाएँगे।

**Licence की सावधानी:** sanskritdocuments.org अपनी सामग्री को AI models में डालने की अनुमति नहीं देता, इसलिए उसे training data नहीं बनाया जाएगा। मूल Sanskrit ग्रंथ सार्वजनिक हैं, पर उनके आधुनिक अनुवाद अक्सर copyright में होते हैं। Course सिर्फ़ खुले licence वाले संग्रह इस्तेमाल करता है।

## 10. Tools और खर्च (23 दिसंबर 2026 तक की जानकारी)

ये क़ीमतें और सीमाएँ web search के नतीजों से ली गई हैं, checkout page खोलकर नहीं देखी गईं, और ये बदलती रहती हैं। पैसे देने से पहले official page देखिए।

**₹0 वाला पूरा toolchain**

| काम | Tool | ध्यान रखें |
|---|---|---|
| रोज़ का code | Google Colab (free) | Browser में Python; कुछ install नहीं करना। Free GPU मिलता है, पर पक्का नहीं; session कट सकता है |
| लंबी training | Kaggle Notebooks (free) | हफ़्ते में लगभग 30 GPU घंटे बताए जाते हैं (असली संख्या आपकी Kaggle settings में दिखेगी); phone verification ज़रूरी |
| काम सहेजना | GitHub (free) | शुरू में सिर्फ़ website से; कोई command नहीं |
| AI गुरु | ChatGPT Study Mode, Gemini Guided Learning, या Claude को Socratic गुरु बनने को कहना (free tiers) | पहले हफ़्ते में तीनों को एक ही सवाल दीजिए; जो Hinglish में सबसे साफ़ समझाए, वही रखिए |
| Revision | Website का अपना system | Website बनने तक, या पसंद हो तो, Anki (free; iPhone की app paid है) |
| Demo दिखाना | Streamlit Community Cloud; जल्दी दिखाने के लिए Gradio का share link (अस्थायी; कुछ दिन ही चलता है) | Search के मुताबिक़ Hugging Face के free accounts पर अब नए Gradio apps नहीं बनते; पुराने guides यहाँ ग़लत हैं |

**Laptop:** कोई भी laptop चलेगा जिसमें 8 GB RAM हो (16 GB आरामदायक), Chrome हो और ठीक-ठाक broadband हो। GPU वाला laptop मत ख़रीदिए: free cloud GPU ज़्यादातर gaming laptops से बेहतर है।

**पैसे लगाने हों, तो इस क्रम में**

1. एक AI plan: Google AI Plus या ChatGPT Go, दोनों लगभग ₹399 महीना दिखे।
2. Colab के pay-as-you-go compute units (USD 9.99 के 100 units, लगभग ₹950): सिर्फ़ उन महीनों में जब training भारी हो। Phase 4 का mini-GPT free GPU पर भी बन जाता है।
3. किताबें वैकल्पिक हैं; course free सामग्री पर चलता है। अगर एक ही लेनी हो: *Make It Stick* (लगभग ₹350 से ₹600), सीखने के तरीके पर। Phase 5 में Chip Huyen की *AI Engineering* बार-बार काम आती है (paid; क़ीमत ख़रीदते समय देखिए)।
4. एक वैकल्पिक बड़ा training run (`p4m8`): Karpathy के nanochat का पूरा run लगभग USD 48 बताया गया है (क़रीब ₹4,500)। यह ज़रूरी नहीं है।

ज़्यादातर महीनों में खर्च ₹0 से ₹400 के बीच रहेगा।

**भारत में भुगतान की अड़चनें:** RBI के e-mandate नियमों के कारण विदेशी मुद्रा वाली हर महीने कटने वाली card payments अक्सर अटकती हैं, और कई विदेशी सेवाओं पर RuPay card से mandate बनता ही नहीं। जहाँ हो सके ₹ में क़ीमत वाले plans लीजिए और UPI या Play Store/App Store से भुगतान कीजिए; compute के लिए prepaid top-up।

**GST:** कुछ क़ीमतें GST समेत बताई जाती हैं, कुछ (जैसे भारतीय GPU clouds) GST के बिना, जिन पर 18% अलग से जुड़ता है। Checkout पर देखिए। Agency के ख़र्च के रूप में दिखाने, input credit या reverse charge के सवाल अपने CA से पूछिए; यह plan कर की सलाह नहीं है।

**शुरू करते समय ये पाँच बातें खुद जाँच लीजिए:** Colab के units की ₹ में क़ीमत; ₹399 वाले Google plan में Colab units हैं या नहीं; Kaggle का हफ़्ते का GPU quota; Hugging Face Spaces के free नियम; और जिस भी plan के पैसे देने हों उसकी आज की क़ीमत।

## 11. Resources: कैसे चुने गए

आपकी शर्त थी: सिर्फ़ reputed, trusted और highly recommended। इसलिए हर resource इन पाँच कसौटियों से गुज़रा:

1. **बनाने वाले की साख:** कोई university, जाना-माना practitioner, या tool की अपनी official documentation।
2. **स्वतंत्र सिफ़ारिश:** दूसरे सीखने वाले और practitioners उसकी सिफ़ारिश करते हों; सिर्फ़ उसका अपना प्रचार काफ़ी नहीं।
3. **2026 में चालू:** आज भी उपलब्ध हो और उसका code आज भी चलता हो (या छोटे, लिखे हुए सुधार से चल जाए)।
4. **करके सीखने लायक़:** सिर्फ़ देखने के लिए नहीं; अभ्यास, code या जाँच साथ हो।
5. **Free पहले:** paid तभी, जब free में बराबर का कुछ न हो।

कुल {{N_RES}} resources रखे गए हैं, जिनमें से {{N_RES_USED}} सीधे किसी module में लगते हैं। {{N_RES_FREE}} पूरी तरह free हैं। {{N_RES_HINGLISH}} Hinglish या Hindi में हैं (या उनका official Hindi audio है); बाक़ी English में। पूरी सूची, हर resource के विवरण और सावधानी के साथ, `docs/resources.md` में है।

**रीढ़: किस काम के लिए कौन**

| काम | मुख्य स्रोत | भाषा |
|---|---|---|
| Top-down शुरुआत, पहला classifier | fast.ai का Practical Deep Learning for Coders, Part 1, और उसकी free किताब fastbook | English |
| Python | Kaggle Learn (Intro to Programming, Python): जाँच वाला अभ्यास। समझ के लिए एक Hinglish course: CodeWithHarry या Apna College | English + Hinglish |
| Data और classical ML | Kaggle Learn के छोटे courses, scikit-learn की User Guide, StatQuest; Hinglish में CampusX की 100 Days of Machine Learning (चुने हुए videos) | English + Hinglish |
| Neural network अंदर से | 3Blue1Brown, Karpathy का micrograd, PyTorch के official tutorials; Hinglish में CampusX की 100 Days of Deep Learning और PyTorch playlist | English (Hindi audio) + Hinglish |
| अपना GPT | Andrej Karpathy की "Neural Networks: Zero to Hero" (makemore, GPT, tokenizer, GPT-2) | English |
| Agency के लिए AI | Hugging Face LLM Course, Chip Huyen की *AI Engineering*, Hamel Husain की evals सामग्री, Anthropic का "Building effective agents"; Hinglish में CampusX की LangChain, LangGraph और RAG/MCP/Evals playlists | English + Hinglish |
| Vision और image generation | Stanford CS231n, Hugging Face Diffusion Models Course, fast.ai Part 2 | English |
| Research | Stanford CS336, ARENA, *Understanding Deep Learning* (free PDF), *Mathematics for Machine Learning* (free PDF) | English |
| सीखने का तरीका | Dunlosky (2013), *Make It Stick*, Bastani (2025), Anthropic (2026) | English |

**English स्रोतों को कैसे इस्तेमाल करें:** 10 से 15 मिनट के टुकड़ों में, subtitles के साथ, रोक-रोककर खुद type करते हुए। YouTube का Hindi audio track (Settings में Audio track) सहारे के लिए ठीक है, पर तकनीकी शब्दों में ग़लतियाँ करता है, इसलिए मुख्य रास्ता नहीं। तकनीकी शब्द अपने notes और cards में English में ही रखिए। हर module के अपने Hinglish notes website पर होंगे, ताकि English video अकेला सहारा न रहे।

**CampusX के बारे में साफ़ बात:** यह Hinglish में सबसे गहरा स्रोत है, पर नीचे से ऊपर (bottom-up) चलता है और बहुत लंबा है। इसलिए इसे क्रम से पूरा नहीं देखना है। Project पहले; फिर CampusX का वही video, जो अभी बनाए हुए काम को समझाता है। इसके कुछ code पुराने हो चुके हैं (पुराने videos में Keras, और LangChain का पुराना रूप); विचार वहाँ से लीजिए, code ताज़ा official docs से।

**क्या नहीं चुना, और क्यों**

| क्या | क्यों नहीं |
|---|---|
| ₹1.5 से 4 लाख वाले PG programmes और bootcamps | ये नौकरी बदलने वालों के लिए credential बेचते हैं। आपके लक्ष्य (गहरी समझ, अपना model) के लिए free सामग्री से बेहतर कुछ नहीं देते। इस course के लिए कोई paid programme ज़रूरी नहीं |
| Andrew Ng की Deep Learning Specialization | अब भी TensorFlow पर है, bottom-up है और paid है; यह course PyTorch पर चलता है |
| "एक ही video में पूरा ML" जैसे exam-शैली के videos | रटने के लिए बने हैं; गहरी समझ और लंबी याद के उलट |
| YouTube का auto-dubbed Hindi, मुख्य रास्ते की तरह | तकनीकी शब्दों में ग़लतियाँ; सहारे के लिए ठीक |
| AI से code लिखवाकर सीखना | खंड 2 के अध्ययन: बिना AI की समझ घटती है |
| GPU वाला laptop | Free cloud GPU काफ़ी है |
| LangChain के पुराने (v1 से पहले के) tutorials | API बदल चुका है; पुराना code चलता नहीं |
| Devanagari के लिए GPT-2 का tokenizer | अक्षरों को कई टुकड़ों में तोड़ देता है; अपना tokenizer बनाना course का हिस्सा है |
| sanskritdocuments.org से data खींचना | Site इसकी अनुमति नहीं देती |
| सस्ते "shared account" बेचने वाली sites | असली विक्रेता नहीं; account जाने का ख़तरा |

एक ईमानदार फ़र्क़: ऊपर की कुछ चीज़ें "बुरी" नहीं, "साबित नहीं" हैं। कई Indian ed-tech courses की स्वतंत्र समीक्षा खोज में मिली ही नहीं, इसलिए वे "trusted" की कसौटी पर नहीं चढ़ीं।

## 12. टिके रहने का इंतज़ाम

खुद से सीखने वालों में ज़्यादातर बीच में छोड़ देते हैं, और इसका कोई पक्का इलाज शोध में नहीं है। जो चीज़ें थोड़ी मदद करती हैं, वे ये हैं:

- **तय slot और छोटा दिन** (खंड 5)।
- **बाहर की कोई deadline:** तीसरे महीने के आसपास से Kaggle की Playground Series में महीने में एक submission।
- **खुले में सीखना:** हफ़्ते में एक छोटा post (GitHub या LinkedIn पर): इस हफ़्ते क्या बनाया। यह आपकी agency का portfolio भी बनता जाता है।
- **एक साथी:** कोई एक व्यक्ति जिसे हर हफ़्ते 5 मिनट में समझाना हो कि क्या सीखा।
- **Clients के भरोसे के लिए:** 2 से 3 चलते हुए demos और उनकी लिखी हुई कहानी, किसी भी completion certificate से ज़्यादा काम आते हैं।

## 13. मान्यताएँ, अनिश्चितताएँ और जोखिम

**मैंने ये मान लिया है (ग़लत हो तो बताइए, plan बदलेगा)**

- आपके पास 8 GB या ज़्यादा RAM वाला laptop और ठीक broadband है।
- School का गणित (कक्षा 10 तक) धुँधला-सा याद है।
- आप English में लिखी documentation पढ़ सकते हैं, और subtitles के साथ English videos समझ सकते हैं।
- रोज़ 1 घंटा, हफ़्ते के सातों दिन।
- Text के projects Sanskrit और Hindi पर रखना आपको पसंद आएगा।

**जो पक्का नहीं है**

- **Links:** {{N_RES}} में से {{N_CHECKED}} links का पता जाँचा गया है: `docs/resources.md` में link के साथ लिखी हुई तारीख़ को web search में यही पता उसी नाम और लेखक के साथ दिखा था। हर page खोलकर नहीं देखा गया (इस काम के दौरान YouTube जैसी sites तक पहुँच नहीं थी)। जिनका पता अभी इस तरह नहीं मिलाया गया, उनके आगे सूची में यही लिखा है (इनमें याद से लिखे links: {{N_UNVERIFIED}})। कोई link न खुले तो resource का नाम search कीजिए। हर phase के resources की जाँच उस phase से पहले एक अलग कदम है।
- **क़ीमतें और free सीमाएँ:** search के नतीजों से; बदलती रहती हैं।
- **घंटे:** हर module के घंटे अनुमान हैं, किसी असली सीखने वाले पर नापे नहीं गए।
- **Modules का content:** {{N_MODULES}} में से अभी {{N_WRITTEN}} module पूरा लिखा है (`p1m1`, नमूने के तौर पर)। बाक़ी website बनाते समय लिखे जाएँगे। गुणवत्ता का पैमाना वही नमूना, लिखने की guide और अपने-आप चलने वाली जाँच (validator) है।
- **कानून और कर:** GST और DPDP Act (data सुरक्षा का कानून) की बातें सामान्य जानकारी हैं। Client का data किसी AI में डालने से पहले client की अनुमति और अपने वकील/CA की राय लीजिए।

**जहाँ मैं बात को सरल कर रहा हूँ**

- **"अपना ChatGPT":** आप ChatGPT के आकार का model नहीं बनाएँगे; वह करोड़ों रुपये के computers पर train होता है। आप 50 लाख से 1.5 करोड़ parameters का GPT बनाएँगे, जो Sanskrit या Hindi जैसा text लिखेगा। ढाँचा वही है, पैमाना हज़ारों गुना छोटा। फ़ायदा यह कि आप उसकी हर line समझा पाएँगे।
- **"Research का स्तर":** Phase 7 आपको papers पढ़ने, किसी नतीजे को दोहराने और अपना छोटा प्रयोग करने तक ले जाता है। यह PhD का विकल्प नहीं है।
- **"Top-down":** इसका मतलब "theory कभी बाद में" नहीं है। हर module में theory आती है, बस project के बाद।

## 14. पहला महीना

पहले छह modules कब पूरे होंगे (दोहराने का समय जोड़कर):

{{FIRST_WEEKS}}

इन हफ़्तों में आपके हाथ में क्या आता है:

- `p0m1`, `p0m2`: बिना code का पहला model; Colab, Kaggle और GitHub चालू; AI गुरु के नियम तय।
- `p0m3`, sprint 1: रोज़ का ढाँचा और पहला revision; agency के तीन रोज़ के कामों के लिए जाँचे हुए prompts।
- `p1m1`: fast.ai के साथ आपका पहला image classifier (जैसे समोसा बनाम कचौड़ी), और फिर उसी को खाली notebook से दोबारा।

**Website बनने से पहले, आज ही ये तीन काम हो सकते हैं:** (1) Google के Teachable Machine पर बिना code का पहला image model बनाइए, लगभग 30 मिनट; (2) अपने Google account से Colab खोलकर एक cell चलाइए; (3) Kaggle पर account बनाकर phone verify कीजिए।

## 15. Website: यह plan site कैसे बनेगा

Website इस पूरे course को रोज़ के काम में बदलेगी। उसमें ये हिस्से होंगे:

- **आज:** आज का session: पहले revision, फिर अगला कदम, फिर डायरी।
- **Roadmap:** सारे phases और modules, आपकी प्रगति और अनुमानित तारीख़ों के साथ।
- **हर module का page:** कदम, concepts, गणित, quiz, cards, "खुद बनाओ", और "गुरु से पूछो"।
- **Revision:** cards, लौटे हुए rebuilds और quizzes।
- **Labs:** {{N_LABS}} interactive labs।
- **Resources, शब्दकोश, डायरी और error log, तरीका, Tools और खर्च।**

**अभी की हालत:** design तय है और लगभग आधा code लिखा है (ढाँचा, शुरुआत, आज, Roadmap, module का page)। Quiz, Revision, Labs, डायरी, Settings जैसे हिस्से अभी नहीं बने, इसलिए site अभी खुलती नहीं है। {{N_MODULES}} में से {{N_WRITTEN}} module का content लिखा है। लिखे हुए code की जाँच हो चुकी है और उसमें मिली कमियाँ design document में दर्ज हैं।

**मेरी सलाह: सारा content एक साथ मत लिखवाइए।** पहले website और Phase 0 और 1 के 10 modules बनें। आप सीखना शुरू करें। अगला phase तब लिखा जाए जब आप पिछले के बीच में हों। तीन वजहें:

1. Phase 5 से 7 तक आप डेढ़ से तीन साल बाद पहुँचेंगे। आज लिखा गया tools और कीमतों वाला हिस्सा तब तक पुराना हो जाएगा।
2. पहले phase पर आपका अनुभव (कहाँ अटके, कहाँ समय ज़्यादा लगा) अगले phases को बेहतर बनाएगा।
3. छोटे batch में हर module की स्वतंत्र जाँच हो पाती है। AI से लिखे 61 modules एक साथ जाँचना व्यावहारिक नहीं है।

सारे modules का नक़्शा (project, concepts, resources, गणित) पहले दिन से Roadmap में दिखेगा; सिर्फ़ अंदर के कदम बाद में लिखे जाएँगे।

**आगे:** दो documents तैयार हैं।

- Website का design: `docs/superpowers/specs/2026-12-23-ai-sadhana-website-design.md`। इसका हिस्सा A आपके पढ़ने के लिए है; उसमें पाँच फ़ैसले हैं जो आपको लेने हैं।
- बनाने के कदम: `docs/superpowers/plans/2026-12-23-ai-sadhana-website.md`। इसमें 19 tasks हैं; पहले 18 पूरे होने पर site Phase 0 और 1 के साथ चालू हो जाती है।

Website बनवाने के लिए बनाने वाले model से इतना कहिए: "`docs/superpowers/plans/2026-12-23-ai-sadhana-website.md` के tasks पर क्रम से काम करो।"

## परिशिष्ट A: इस plan में आए शब्द

| शब्द | सादा मतलब |
|---|---|
| Model | Numbers का एक बड़ा ढेर और एक नियम, जो कुछ लेकर कुछ बताता है; जैसे तस्वीर लेकर बताना कि यह कौन-सा अक्षर है |
| Training | उदाहरण दिखा-दिखाकर model के numbers सुधारना, ताकि जवाब सही आने लगें |
| Inference | Train हो चुके model से नया जवाब निकलवाना |
| Dataset, label | उदाहरणों का संग्रह; label हर उदाहरण का सही जवाब है |
| Machine learning (ML) | नियम हाथ से लिखने की जगह उदाहरणों से सीखने वाले programs |
| Deep learning | ML का वह हिस्सा जो कई परतों वाले neural networks इस्तेमाल करता है |
| Neural network | छोटी-छोटी गणनाओं की परतें, जिनके बीच के हर जोड़ का एक वज़न (weight) होता है |
| Parameter (weight) | Model के भीतर के वे numbers जो training में बदलते हैं |
| Loss | एक संख्या जो बताती है कि model कितना ग़लत है; training इसे घटाती है |
| Gradient descent | Loss घटाने का तरीका: हर parameter को उस तरफ़ थोड़ा खिसकाना जिधर loss घटता है |
| Backpropagation | हर parameter के लिए यह निकालने का तरीका कि उसे किधर और कितना खिसकाना है |
| Classifier | Model जो चीज़ों को श्रेणियों में बाँटता है (यह अक्षर "क" है या "ख") |
| Baseline | सबसे सादा तरीका, जिससे तुलना करके पता चले कि नया model सच में बेहतर है या नहीं |
| Overfitting | Model का training के उदाहरण रट लेना और नए उदाहरणों पर चूकना |
| Validation set, test set | वे उदाहरण जो training में नहीं दिखाए जाते, ताकि जाँच ईमानदार रहे |
| Data leakage | Training में ऐसी जानकारी का घुस जाना जो असल इस्तेमाल के समय मिलेगी ही नहीं |
| Notebook | Browser में चलने वाला पन्ना जिसमें code के छोटे टुकड़े (cells) एक-एक करके चलते हैं; Colab और Kaggle दोनों यही देते हैं |
| GPU | तेज़ गणना वाला chip, जो training को कई गुना तेज़ करता है |
| Python, NumPy, pandas | Python programming की भाषा है; NumPy numbers की तालिकाओं के लिए और pandas tables वाले data के लिए उसकी libraries हैं |
| PyTorch | Neural networks बनाने की Python library; इस course की मुख्य library |
| Token, tokenizer | Text के वे छोटे टुकड़े जिन पर language model काम करता है; tokenizer text को tokens में तोड़ता है |
| Language model, LLM | Model जो अगला token अनुमान करता है; बहुत बड़ा हो तो LLM (large language model) |
| Transformer, attention | आज के language models का ढाँचा; attention उसका वह हिस्सा है जिससे हर token बाक़ी tokens से ज़रूरी जानकारी खींचता है |
| GPT | Transformer पर बना language model जो एक-एक token जोड़कर text लिखता है |
| Pretrained model, fine-tuning | पहले से train हुआ model; fine-tuning उसे अपने काम के data पर थोड़ा और train करना है |
| LoRA, QLoRA | Fine-tuning का सस्ता तरीका: पूरे model की जगह उसमें जोड़े गए छोटे हिस्से train होते हैं |
| Embedding | किसी शब्द, वाक्य या तस्वीर को numbers की सूची में बदलना, ताकि मिलते-जुलते अर्थ पास-पास आएँ |
| RAG | जवाब देने से पहले अपने documents में से सही हिस्से ढूँढकर model को देना |
| Eval | AI product कितना सही काम कर रहा है, यह नापने की जाँचें |
| Agent | LLM जो औज़ार इस्तेमाल करके कई कदमों का काम करता है |
| API | Programs के आपस में बात करने का रास्ता; LLM API से आपका code किसी model को सवाल भेजता है |
| CNN, ViT | तस्वीरों के लिए दो तरह के neural networks |
| Diffusion model | तस्वीर बनाने वाला model, जो शोर (noise) हटाना सीखकर नई तस्वीर बनाता है |
| Spaced repetition | दोहराने का तरीका जिसमें हर चीज़ बढ़ते फ़ासले पर लौटती है |
| Retrieval practice | दोबारा पढ़ने की जगह बिना देखे याद से निकालने का अभ्यास |
| Rebuild | किसी project को खाली notebook से दोबारा बनाना |
| Checkpoint | Phase के आख़िर की बिना-AI जाँच |
| Licence | किसी data, code या model को इस्तेमाल करने की शर्तें |
