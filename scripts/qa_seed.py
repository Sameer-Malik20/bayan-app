# -*- coding: utf-8 -*-
"""
Curated bilingual (English + Urdu + Roman Urdu keywords) Q&A bank for Bayan.
Covers Non-Muslims' common questions, misconceptions, comparative religion,
science/reason, and Understand Islam essentials.
Every Ayah ref is validated by build_knowledge_db.py against bayan_core.db.
"""

QA_ENTRIES = [
    # ==================== 1. NON-MUSLIM: GOD & TAWHID ====================
    {
        "audience": "non_muslim",
        "category": "God & Existence",
        "category_ur": "خدا کا وجود اور توحید",
        "question_en": "Is there proof of God's existence? Why should anyone believe in a Creator?",
        "question_ur": "کیا خدا کے وجود کا کوئی ثبوت ہے؟ انسان خالق پر ایمان کیوں لائے؟",
        "short_summary": "The Quran appeals to reason: nothing comes from nothing, and cosmic order points to a Necessary, Eternal Creator (52:35-36).",
        "answer_en": (
            "Islam never demands blind faith; the Quran invites humanity to reflect on existence itself. "
            "In Surah At-Tur (52:35-36), Allah asks a pure logical question: 'Were they created by nothing, or were they the creators of themselves? Or did they create the heavens and the earth? Rather, they are not certain.'\n\n"
            "Everything inside the universe — galaxies, DNA, laws of physics, human consciousness — began to exist and depends on something else. An infinite regress of dependent causes cannot produce reality unless there is an Uncaused, Eternal, All-Knowing Originator (Al-Khaliq). "
            "Likewise, the Quran highlights cosmic fine-tuning (21:22): if there were multiple independent gods, the universe's laws would clash in chaos, yet a single unified order governs atoms and galaxies alike."
        ),
        "answer_ur": (
            "اسلام اندھی تقلید کے بجائے عقل و شعور سے سوچنے کی دعوت دیتا ہے۔ قرآن مجید سورۃ الطور (52:35-36) میں بالکل منطقی سوال پوچھتا ہے: 'کیا یہ کسی خالق کے بغیر خود بخود پیدا ہو گئے ہیں، یا یہ خود اپنے خالق ہیں؟ یا انہوں نے آسمانوں اور زمین کو پیدا کیا ہے؟'\n\n"
            "کائنات کی ہر چیز — کہکشائیں، انسانی شعور، ڈی این اے اور فطرت کے قوانین — ایک آغاز رکھتی ہے اور کسی اور کی محتاج ہے۔ اس پورے نظام کے پیچھے ایک ازلی، ابدی، حکیم اور قادرِ مطلق خالق کا ہونا عقل کا ناگزیر تقاضا ہے۔ سورۃ الانبیاء (21:22) میں فرمایا گیا کہ اگر ایک سے زیادہ خدا ہوتے تو کائنات کا نظام درہم برہم ہو جاتا، مگر اس کی وحدت ایک ہی خالق کی گواہی دیتی ہے۔"
        ),
        "keywords": "god existence proof creator khuda ka wajood allah kahan hai atheist agnostic science big bang fine tuning",
        "ayah_refs": ["52:35", "52:36", "21:22", "3:190", "112:1", "112:2", "112:3", "112:4"],
        "hadith_refs": [],
    },
    {
        "audience": "non_muslim",
        "category": "God & Existence",
        "category_ur": "خدا کا وجود اور توحید",
        "question_en": "Who is Allah? Is Allah a different God from the God of Jews and Christians?",
        "question_ur": "اللہ کون ہے؟ کیا مسلمانوں کا خدا عیسائیوں اور یہودیوں کے خدا سے الگ ہے؟",
        "short_summary": "Allah is the exact Arabic word for the One True God — the same Creator worshiped by Abraham, Moses, Jesus, and Muhammad (peace be upon them).",
        "answer_en": (
            "No — 'Allah' is not an exclusively 'Muslim' tribal deity. 'Allah' is simply the proper Arabic name for the One True God (similar to 'Elah/Elohim' in Hebrew and 'Alaha' in the Aramaic language spoken by Jesus). Arabic-speaking Christians and Jews also use the word 'Allah' in their Arabic Bibles and prayers.\n\n"
            "Surah Al-Ankabut (29:46) explicitly instructs Muslims to say to People of the Book: 'Our God and your God is One, and to Him we submit.' Surah Al-Ikhlas (112:1-4) defines Him cleanly: He is One, Eternal, neither begets nor is born, and nothing is comparable to Him."
        ),
        "answer_ur": (
            "نہیں، 'اللہ' کسی الگ یا صرف مسلمانوں کے خدا کا نام نہیں، بلکہ عربی زبان میں ایک وحدہ لا شریک خالق کا ذاتی نام ہے (جو عبرانی کے 'ایلوہ' اور حضرت عیسیٰ کی آرامی زبان کے 'الٰہا' سے ہم معنی ہے)۔ عربی بولنے والے عیسائی اور یہودی بھی اپنی بائبل اور عبادات میں 'اللہ' ہی لکھتے اور پکارتے ہیں۔\n\n"
            "قرآن مجید سورۃ العنکبوت (29:46) میں صاف فرماتا ہے: 'ہمارا معبود اور تمہارا معبود ایک ہی ہے اور ہم اسی کے فرمانبردار ہیں'۔ اور سورۃ الاخلاص (112:1-4) اللہ کی مکمل تعریف بیان کرتی ہے کہ وہ یکتا ہے، بے نیاز ہے، نہ اس کی کوئی اولاد ہے نہ وہ کسی سے پیدا ہوا، اور اس جیسا کوئی نہیں۔"
        ),
        "keywords": "who is allah different god christians jews elohim alaha khuda ek hai tauheed tawhid",
        "ayah_refs": ["112:1", "112:2", "112:3", "112:4", "29:46", "2:163", "59:22"],
        "hadith_refs": [],
    },
    {
        "audience": "non_muslim",
        "category": "God & Existence",
        "category_ur": "خدا کا وجود اور توحید",
        "question_en": "If God created everything, who created God?",
        "question_ur": "اگر ہر چیز کو اللہ نے پیدا کیا تو اللہ کو کس نے پیدا کیا؟",
        "short_summary": "Only created, finite things inside time require a creator; Allah is the Uncreated Eternal First (Al-Awwal), outside time and matter.",
        "answer_en": (
            "The question assumes God is a created object bound by time and space — which would make Him a creature, not God! By definition, the universe is contingent and began to exist (along with time and space itself), so it needs a cause. If the Creator also needed a creator, we would be stuck in an endless loop with zero starting point — meaning nothing could ever exist today.\n\n"
            "Therefore, logic itself requires an Uncaused First Reality: Allah, who is Al-Awwal (The First, with no beginning) and Al-Akhir (The Last, with no end) — 'There is nothing like unto Him' (42:11)."
        ),
        "answer_ur": (
            "یہ سوال اس غلط مفروضے پر مبنی ہے کہ خالق بھی مخلوق کی طرح وقت، جگہ اور اسباب کا محتاج ہے۔ جو چیز خود پیدا ہو اور وقت کی قید میں ہو وہ مخلوق کہلاتی ہے، خدا نہیں۔ اگر خالق کا بھی کوئی خالق ہو اور اس کا بھی کوئی خالق ہو تو یہ لا متناہی سلسلہ کبھی ختم نہ ہو اور آج کائنات کا کوئی وجود ہی نہ ہوتا۔\n\n"
            "اس لیے عقل کا تقاضا ہے کہ سلسلہ کسی ایسی ہستی پر رکے جو ازلی اور غیر مخلوق ہو۔ قرآن فرماتا ہے کہ اللہ 'الاول' (سب سے پہلے، جس کی کوئی ابتدا نہیں) اور 'الآخر' (سب کے بعد، جس کی کوئی انتہا نہیں) ہے اور کائنات کی کوئی شے اس کے مشابہ نہیں (42:11)۔"
        ),
        "keywords": "who created god allah ko kisne banaya infinite regress uncaused cause awwal akhir",
        "ayah_refs": ["57:3", "42:11", "112:2", "112:3", "52:35"],
        "hadith_refs": [{"book": "bukhari", "number": 3276}],
    },
    {
        "audience": "non_muslim",
        "category": "God & Existence",
        "category_ur": "خدا کا وجود اور توحید",
        "question_en": "Why do Muslims not use idols, statues, or pictures to focus on God during worship?",
        "question_ur": "مسلمان عبادت میں بت، مورتی یا تصویر کا سہارا کیوں نہیں لیتے؟",
        "short_summary": "Any physical image limits the Infinite Creator into human-made matter; Islam teaches direct, unmediated connection with the Unseen God.",
        "answer_en": (
            "In Islam, Allah is Infinite, Transcendent, and unlike anything in creation (42:11). Carving wood, stone, or painting an image and treating it as a symbol of God inevitably reduces the Infinite Creator to the limits of human imagination and physical matter.\n\n"
            "Moreover, no human has seen God with physical eyes in this world, so any picture is purely guesswork — and the Quran warns against attributing to Allah what we do not know. Instead, Islam connects the human heart directly to God anywhere, anytime, without priests, statues, or intermediaries: 'When My servants ask you concerning Me — indeed I am near; I respond to the call of the caller when he calls upon Me' (2:186)."
        ),
        "answer_ur": (
            "اسلام کے نزدیک اللہ تعالیٰ لامحدود ہے اور مخلوق کی کسی شے جیسا نہیں (42:11)۔ پتھر، لکڑی یا تصویر کی شکل میں خدا کا کوئی مجسمہ بنانا لا محدود خالق کو انسانی تخیل اور مادی حدود میں قید کرنے کے مترادف ہے۔\n\n"
            "چونکہ دنیا میں کسی انسان نے اللہ کو ان آنکھوں سے نہیں دیکھا، اس لیے کوئی بھی تصویر محض قیاس آرائی ہوگی۔ اسلام انسان کا تعلق کسی واسطے، پجاری یا مورتی کے بغیر براہِ راست اللہ سے جوڑتا ہے۔ قرآن فرماتا ہے: 'جب میرے بندے میرے بارے میں پوچھیں تو میں بالکل قریب ہوں، پکارنے والے کی دعا سنتا ہوں جب بھی وہ مجھے پکارے' (2:186)۔"
        ),
        "keywords": "idols statues murti photo tasveer puja worship focus shirk direct god",
        "ayah_refs": ["42:11", "2:186", "6:103", "21:52", "21:66", "39:3"],
        "hadith_refs": [],
    },
    {
        "audience": "non_muslim",
        "category": "God & Existence",
        "category_ur": "خدا کا وجود اور توحید",
        "question_en": "Do Muslims worship the Kaaba (Black Stone) as an idol?",
        "question_ur": "کیا مسلمان خانہ کعبہ یا حجرِ اسود کی پوجا کرتے ہیں؟",
        "short_summary": "No — the Kaaba is simply a unified directional focal point (Qibla) for global prayer; Muslims worship Allah alone, never the stones.",
        "answer_en": (
            "Never. The Kaaba is a cubical stone structure built as a House of Worship for the One God, and the Black Stone (Hajar al-Aswad) is a historical marker from that shrine. Muslims do NOT believe the Kaaba or Black Stone can hear prayers, grant blessings, or cause harm.\n\n"
            "Umar ibn al-Khattab (RA), the second Caliph, famously stood before the Black Stone and declared aloud: 'I know that you are only a stone that can neither benefit nor harm; had I not seen the Prophet kiss you, I would never have kissed you' (Sahih Bukhari 1597). During maintenance or Tawaf, Muslims even climb onto the Kaaba roof! The Kaaba acts purely as a Qibla (unified direction) so billions of believers worldwide stand facing one center while worshiping only the Creator."
        ),
        "answer_ur": (
            "ہرگز نہیں۔ خانہ کعبہ محض اللہ کی عبادت کے لیے ایک مرکزی قبلہ (سمت) ہے تاکہ دنیا بھر کے مسلمان ایک ہی رخ کی طرف منہ کر کے نماز پڑھیں اور اتحاد قائم رہے۔ مسلمان کعبہ کی اینٹوں یا حجرِ اسود کی عبادت نہیں کرتے اور نہ ہی انہیں نفع و نقصان کا مالک سمجھتے ہیں۔\n\n"
            "صحیح بخاری (حدیث 1597) میں آتا ہے کہ حضرت عمر رضی اللہ عنہ نے حجرِ اسود سے مخاطب ہو کر فرمایا: 'میں اچھی طرح جانتا ہوں کہ تو محض ایک پتھر ہے جو نہ نفع دے سکتا ہے نہ نقصان؛ اگر میں نے رسول اللہ ﷺ کو تجھے بوسہ دیتے نہ دیکھا ہوتا تو میں تجھے کبھی بوسہ نہ دیتا'۔ مسلمان صرف اللہ واحد کی عبادت کرتے ہیں۔"
        ),
        "keywords": "kaaba black stone hajar aswad idol worship qibla direction mecca makkah",
        "ayah_refs": ["2:144", "3:96", "106:3"],
        "hadith_refs": [{"book": "bukhari", "number": 1597}],
    },

    # ==================== 2. NON-MUSLIM: VIOLENCE, JIHAD & PEACE ====================
    {
        "audience": "non_muslim",
        "category": "Jihad, Peace & Context",
        "category_ur": "جہاد، امن اور آیات کا سیاق و سباق",
        "question_en": "Does Islam teach violence or terrorism? What does 'Jihad' actually mean?",
        "question_ur": "کیا اسلام تشدد یا دہشت گردی سکھاتا ہے؟ 'جہاد' کا اصل مطلب کیا ہے؟",
        "short_summary": "Jihad means 'striving for good'. Killing one innocent person is equated to killing all humanity (5:32), and terrorism is strictly forbidden.",
        "answer_en": (
            "No — Islam strictly forbids terrorism and harming innocent civilians. The Arabic word 'Jihad' does NOT mean 'holy war' (the Arabic for war is 'Harb'). Jihad literally means 'to strive or struggle'. Its highest form is striving against one's own ego/selfish desires, speaking truth, charity, and defending oppressed communities.\n\n"
            "Surah Al-Ma'idah (5:32) states unequivocally: 'Whoever kills a soul unless for a soul or for corruption in the land — it is as if he had slain all of mankind. And whoever saves one — it is as if he had saved all of mankind.' Even in legitimate defensive warfare, Prophet Muhammad ﷺ strictly forbade harming women, children, elderly, monks, houses of worship, trees, or crops."
        ),
        "answer_ur": (
            "نہیں، اسلام دہشت گردی اور بے گناہ انسانوں کے قتل کی سخت ممانعت کرتا ہے۔ عربی لفظ 'جہاد' کا مطلب جنگ نہیں (جنگ کو عربی میں 'حرب' کہتے ہیں) بلکہ اس کا لغوی معنی 'کوشش اور جدوجہد کرنا' ہے۔ سب سے بڑا جہاد اپنے نفس کی برائیوں سے لڑنا، سچ بولنا، اور مظلوموں کی مدد کرنا ہے۔\n\n"
            "قرآن سورۃ المائدہ (5:32) میں واضح فرماتا ہے: 'جس نے کسی ایک بے گناہ انسان کو قتل کیا اس نے گویا پوری انسانیت کو قتل کر دیا، اور جس نے ایک جان بچائی اس نے گویا پوری انسانیت کو بچا لیا'۔ حالتِ جنگ میں بھی نبی کریم ﷺ نے عورتوں، بچوں، بوڑھوں، عبادت گاہوں اور درختوں کو نقصان پہنچانے سے سختی سے منع فرمایا۔"
        ),
        "keywords": "jihad terrorism violence talwar war peace murder innocent qatal dahshatgardi",
        "ayah_refs": ["5:32", "2:190", "60:8", "22:39"],
        "hadith_refs": [{"book": "muslim", "number": 1731}],
    },
    {
        "audience": "non_muslim",
        "category": "Jihad, Peace & Context",
        "category_ur": "جہاد، امن اور آیات کا سیاق و سباق",
        "question_en": "What is the real meaning of Quran verses like 9:5 or 2:191 ('kill them wherever you find them')?",
        "question_ur": "قرآن کی آیت 9:5 یا 2:191 کا اصل مطلب کیا ہے جنہیں اکثر ادھورا کوٹ کیا جاتا ہے؟",
        "short_summary": "Both verses were revealed during active treaties broken by aggressive combatants, and the immediately neighboring verses command peace and protection (9:4, 9:6, 2:190, 2:192).",
        "answer_en": (
            "Taking half a sentence out of historical and textual context distorts any book. Let us read the full passages directly:\n"
            "1) Surah At-Tawbah 9:5 speaks ONLY about hostile pagan tribes who violently broke a peace treaty and attacked Muslims (see 9:13: 'Will you not fight a people who broke their oaths and determined to expel the Messenger, and they attacked you first?'). Yet the very next verse (9:6) commands: 'And if any one of the polytheists seeks your protection, then grant him protection so that he may hear the words of Allah. Then deliver him to his place of safety.' Also 9:4 honors peaceful treaties!\n"
            "2) Surah Al-Baqarah 2:191 sits right between 2:190 ('Fight in the way of Allah those who fight you, but do NOT transgress') and 2:192-193 ('If they cease, then indeed Allah is Forgiving... there is to be no aggression except against the oppressors'). Islam permits self-defense against armed aggression, never unprovoked slaughter."
        ),
        "answer_ur": (
            "کسی بھی کتاب کی آدھی آیت کو سیاق و سباق سے کاٹ کر پیش کرنا غلط فہمی پیدا کرتا ہے۔ آئیے دونوں آیات کو ان کی اگلی پچھلی آیات کے ساتھ دیکھتے ہیں:\n"
            "1) سورۃ التوبہ (9:5) ان مخصوص جنگجو قبیلوں کے بارے میں ہے جنہوں نے امن معاہدہ توڑ کر مسلمانوں پر پہلا حملہ کیا تھا (دیکھیے 9:13)۔ مگر بالکل اگلی آیت (9:6) حکم دیتی ہے: 'اور اگر مشرکین میں سے کوئی تم سے پناہ مانگے تو اسے پناہ دو اور پھر اسے اس کی امن کی جگہ تک پہنچا دو'۔\n"
            "2) سورۃ البقرہ (2:191) سے ٹھیک پہلے (2:190) حکم ہے: 'ان سے لڑو جو تم سے لڑتے ہیں، مگر زیادتی ہرگز نہ کرو' اور آگے (2:192) ہے: 'اگر وہ باز آ جائیں تو کوئی زیادتی نہیں'۔ یعنی یہ آیات صرف ظلم و جارحیت کے خلاف دفاعِ خود سے متعلق ہیں، عام شہریوں کے خلاف نہیں۔"
        ),
        "keywords": "9:5 2:191 sword verse context kill disbelievers mushrikeen kafir ayat",
        "ayah_refs": ["9:4", "9:5", "9:6", "9:13", "2:190", "2:191", "2:192", "2:193"],
        "hadith_refs": [],
    },
    {
        "audience": "non_muslim",
        "category": "Jihad, Peace & Context",
        "category_ur": "جہاد، امن اور آیات کا سیاق و سباق",
        "question_en": "Did Islam spread by the sword? What does Islam say about forced conversion?",
        "question_ur": "کیا اسلام تلوار کے زور پر پھیلا؟ زبردستی مذہب تبدیل کرانے پر اسلام کیا کہتا ہے؟",
        "short_summary": "The Quran declares 'There is no compulsion in religion' (2:256). Indonesia (largest Muslim nation) never saw a Muslim army.",
        "answer_en": (
            "No — the Quran explicitly bans forced conversion in Surah Al-Baqarah (2:256): 'There shall be no compulsion in acceptance of the religion. The right course has become distinct from the wrong.' Similarly 10:99 asks Prophet Muhammad ﷺ: 'Had your Lord willed, those on earth would have believed — all of them entirely. Then would you compel the people in order that they become believers?'\n\n"
            "Historically too, the largest Muslim country in the world today — Indonesia — as well as Malaysia and East Africa accepted Islam through honest Muslim traders, scholars, and character, with zero invading armies. Likewise, Christians and Jews lived safely for over 1,400 years across Muslim-ruled Spain, Egypt, Iraq, Syria, and India — which would be impossible if forced conversion were practiced."
        ),
        "answer_ur": (
            "ہرگز نہیں۔ قرآن مجید سورۃ البقرہ (2:256) میں اصولی اعلان کرتا ہے: 'دین کے معاملے میں کوئی زبردستی نہیں، ہدایت گمراہی سے بالکل واضح ہو چکی ہے'۔ اور سورۃ یونس (10:99) میں فرمایا: 'کیا آپ لوگوں کو مجبور کریں گے کہ وہ مومن ہو جائیں؟'\n\n"
            "تاریخ بھی اس کی گواہ ہے کہ دنیا کا سب سے بڑا مسلم ملک انڈونیشیا، ملائیشیا اور مشرقی افریقہ بغیر کسی لشکر کشی کے محض مسلمان تاجروں اور علماء کے اخلاق سے مسلمان ہوئے۔ اسی طرح صدیوں تک مسلم حکومتوں میں کروڑوں غیر مسلم اپنے مذاہب پر آزاد رہے، جو زبردستی کے بغیر ہی ممکن تھا۔"
        ),
        "keywords": "spread by sword talwar forced conversion zabardasti mazhab 2:256 indonesia india",
        "ayah_refs": ["2:256", "10:99", "18:29", "109:6"],
        "hadith_refs": [],
    },
    {
        "audience": "non_muslim",
        "category": "Jihad, Peace & Context",
        "category_ur": "جہاد، امن اور آیات کا سیاق و سباق",
        "question_en": "How should Muslims treat non-Muslim neighbors, family, and fellow citizens?",
        "question_ur": "مسلمانوں کو غیر مسلم پڑوسیوں، رشتہ داروں اور شہریوں کے ساتھ کیسا سلوک کرنا چاہیے؟",
        "short_summary": "Allah commands kindness, fairness, and justice toward peaceful non-Muslims (60:8) and strictly forbids insulting their sacred figures (6:108).",
        "answer_en": (
            "The Quran sets an unmistakable standard in Surah Al-Mumtahanah (60:8): 'Allah does not forbid you from those who do not fight you because of religion and do not expel you from your homes — from being righteous toward them and acting justly toward them. Indeed, Allah loves those who act justly.'\n\n"
            "In addition:\n"
            "• Surah Al-An'am (6:108) forbids Muslims from insulting the deities/sacred symbols of other religions.\n"
            "• Prophet Muhammad ﷺ taught that whoever wrongs, cheats, or overburdens a peaceful non-Muslim citizen under treaty, the Prophet himself will argue against that wrongdoer on Judgment Day (Abu Dawood 3052).\n"
            "• Children must remain loving and respectful to non-Muslim parents (31:15)."
        ),
        "answer_ur": (
            "قرآن مجید سورۃ الممتحنہ (60:8) میں واضح حکم دیتا ہے: 'اللہ تمہیں ان لوگوں سے نیکی اور انصاف کرنے سے نہیں روکتا جو تم سے دین کے معاملے میں نہیں لڑے اور نہ تمہیں گھروں سے نکالا، بے شک اللہ انصاف کرنے والوں کو پسند کرتا ہے'۔\n\n"
            "مزید یہ کہ:\n"
            "• سورۃ الانعام (6:108) میں کسی دوسرے مذہب کے معبودوں کو برا کہنے سے منع فرمایا گیا ہے۔\n"
            "• سنن ابوداؤد (حدیث 3052) میں نبی کریم ﷺ نے فرمایا کہ جو شخص کسی معاہد غیر مسلم پر ظلم کرے گا یا اس کا حق مارے گا، قیامت کے دن میں خود اس غیر مسلم کی طرف سے مقدمہ لڑوں گا۔\n"
            "• اگر والدین غیر مسلم ہوں تب بھی دنیا میں ان کے ساتھ حسنِ سلوک واجب ہے (31:15)۔"
        ),
        "keywords": "non muslims neighbors kindness treat respect hindu christian jews harmony brotherhood",
        "ayah_refs": ["60:8", "6:108", "31:15", "5:8"],
        "hadith_refs": [{"book": "abudawood", "number": 3052}],
    },

    # ==================== 3. NON-MUSLIM: WOMEN & FAMILY ====================
    {
        "audience": "non_muslim",
        "category": "Women in Islam",
        "category_ur": "اسلام میں عورت کا مقام",
        "question_en": "Are women oppressed in Islam, or do they have equal spiritual and legal rights?",
        "question_ur": "کیا اسلام میں عورتوں پر پابندی اور ظلم ہے یا انہیں برابر حقوق حاصل ہیں؟",
        "short_summary": "1,400+ years ago Islam granted women property, inheritance, education, consent in marriage, and spiritual equality (33:35).",
        "answer_en": (
            "Islam liberated women centuries before modern legal reforms. At a time when female infants were buried alive and women were treated as chattel elsewhere, Islam abolished female infanticide (81:8-9) and recognized women as full moral, spiritual, and legal equals:\n\n"
            "• Spiritual equality: 'Indeed, the Muslim men and Muslim women, the believing men and believing women... Allah has prepared for them forgiveness and a great reward' (33:35).\n"
            "• Financial independence: Women retain 100% of their earned income, inheritance, and wedding gift (Mahr) — husbands have zero legal claim over a wife's wealth, while husbands are obligated to provide for the household.\n"
            "• Marriage consent & Divorce: Forced marriage is invalid in Islam (Bukhari 5136), and women possess the right to initiate Khula (divorce).\n"
            "• Honor of Mothers: Paradise lies beneath the mothers' feet; the mother receives triple priority over the father in companionship (Bukhari 5971)."
        ),
        "answer_ur": (
            "اسلام نے چودہ سو سال پہلے اس وقت عورت کو مکمل حقوق دیے جب دنیا میں بچیوں کو زندہ دفن کیا جاتا تھا اور عورت کو جائیداد میں حصہ تو دور، انسان تک نہیں سمجھا جاتا تھا:\n\n"
            "• روحانی مساوات: سورۃ الاحزاب (33:35) میں مرد اور عورت دونوں کے لیے عمل اور اجر میں مکمل برابری بیان کی گئی ہے۔\n"
            "• معاشی آزادی: عورت اپنی کمائی، وراثت اور حق مہر کی مکمل مالک ہے؛ شوہر اس کے مال میں سے کچھ لینے کا حق نہیں رکھتا، جبکہ گھر کا پورا خرچ شوہر کے ذمہ ہے۔\n"
            "• نکاح میں رضامندی: صحیح بخاری (5136) کے مطابق عورت کی مرضی کے بغیر زبردستی نکاح جائز نہیں، اور اسے خلع لینے کا حق بھی حاصل ہے۔\n"
            "• ماں کا درجہ: صحیح بخاری (5971) میں حسنِ سلوک میں ماں کا حق باپ سے تین گنا زیادہ بتایا گیا ہے۔"
        ),
        "keywords": "women rights oppressed equality aurat haqooq maqam mother wife shadi",
        "ayah_refs": ["33:35", "4:7", "4:19", "4:32", "16:97", "81:8"],
        "hadith_refs": [{"book": "bukhari", "number": 5136}, {"book": "bukhari", "number": 5971}],
    },
    {
        "audience": "non_muslim",
        "category": "Women in Islam",
        "category_ur": "اسلام میں عورت کا مقام",
        "question_en": "Why do Muslim women wear Hijab? Is it a symbol of oppression?",
        "question_ur": "مسلم خواتین حجاب یا پردہ کیوں کرتی ہیں؟ کیا یہ قید کی علامت ہے؟",
        "short_summary": "Hijab is modesty and dignity commanded for BOTH men and women first (24:30-31), freeing women from objectification.",
        "answer_en": (
            "No — Hijab is actually liberation from being judged solely by physical appearance. First, notice the order in the Quran (Surah An-Nur 24:30-31): Allah commands MEN FIRST to lower their gaze and guard their modesty before addressing women!\n\n"
            "For women, covering hair and wearing loose, modest clothing ensures they are respected in society for their intellect, character, and competence rather than treated as objects of display. Mary (Maryam), the mother of Jesus, is depicted modestly veiled across classical Christian art too, as are Catholic nuns. Most practicing Muslim women choose Hijab proudly as an act of devotion to God."
        ),
        "answer_ur": (
            "نہیں، حجاب دراصل عورت کے وقار اور عزت کی حفاظت ہے۔ دلچسپ بات یہ ہے کہ قرآن سورۃ النور (24:30-31) میں پردے کا حکم عورتوں سے پہلے مردوں کو دیتا ہے کہ وہ اپنی نگاہیں نیچی رکھیں اور شرمگاہوں کی حفاظت کریں!\n\n"
            "عورت کے لیے حیا دار لباس کا مقصد یہ ہے کہ معاشرے میں اسے اس کے جسم کی نمائش کے بجائے اس کی عقل، کردار اور قابلیت کی بنیاد پر عزت ملے۔ حضرت مریم علیہا السلام اور راہبائیں بھی سر ڈھانپتی رہی ہیں۔ اسلام میں حجاب اللہ کی اطاعت اور عزتِ نفس کی علامت ہے۔"
        ),
        "keywords": "hijab parda veil scarf modesty aurat kapde freedom",
        "ayah_refs": ["24:30", "24:31", "33:59"],
        "hadith_refs": [],
    },
    {
        "audience": "non_muslim",
        "category": "Women in Islam",
        "category_ur": "اسلام میں عورت کا مقام",
        "question_en": "Why does Islam allow up to 4 wives for men, while women marry only 1 husband?",
        "question_ur": "اسلام میں مرد کو چار شادیوں کی اجازت کیوں ہے جبکہ عورت ایک ہی شوہر کر سکتی ہے؟",
        "short_summary": "Islam did not invent polygamy — it capped unlimited marriage at 4 under strict justice (4:3) while encouraging 1 if fairness cannot be met.",
        "answer_en": (
            "Before Islam, men in Arabia, India, and biblical times married dozens or hundreds of wives with zero legal rights for them. The Quran is the only major scripture that explicitly says: 'Marry ONLY ONE' if you fear injustice! Surah An-Nisa (4:3) capped unlimited marriage at maximum 4 ONLY under strict financial and emotional fairness — and verse 4:129 notes full emotional equality is extraordinarily hard.\n\n"
            "Why is limited polygyny permitted? In situations like war widows, orphans needing support (the exact context of 4:3!), or infertility, regulated polygyny offers legal protection, inheritance, and dignity instead of secret mistresses. Conversely, if a woman had multiple husbands, paternity of children would be unclear and family accountability would break down."
        ),
        "answer_ur": (
            "اسلام نے تعددِ ازدواج ایجاد نہیں کیا بلکہ زمانہ جاہلیت کی بے لگام درجنوں شادیوں پر پابندی لگا کر زیادہ سے زیادہ 4 کی حد مقرر کی، اور وہ بھی سخت انصاف کی شرط کے ساتھ۔ سورۃ النساء (4:3) واحد مذہبی متن ہے جو کہتا ہے کہ اگر انصاف نہ کر سکو تو صرف ایک شادی کرو!\n\n"
            "یہ اجازت جنگوں میں بیوہ ہونے والی خواتین اور یتیموں کی کفالت، یا خاص حالات میں خفیہ ناجائز تعلقات کے بجائے قانونی عزت و وراثت کے تحفظ کے لیے ہے — کوئی فرض نہیں۔ عورت کے لیے ایک شوہر اس لیے ضروری ہے کہ بچے کا نسب محفوظ رہے اور باپ کی ذمہ داری متعین ہو سکے۔"
        ),
        "keywords": "polygamy 4 wives char shadi multiple marriage justice 4:3",
        "ayah_refs": ["4:3", "4:129"],
        "hadith_refs": [],
    },
    {
        "audience": "non_muslim",
        "category": "Women in Islam",
        "category_ur": "اسلام میں عورت کا مقام",
        "question_en": "Why does a son inherit twice a daughter's share in some Islamic inheritance cases?",
        "question_ur": "وراثت میں بیٹے کو بیٹی سے دوگنا حصہ بعض صورتوں میں کیوں ملتا ہے؟",
        "short_summary": "Because men carry 100% financial obligation for wife, children, and parents, whereas women keep every rupee for themselves.",
        "answer_en": (
            "Islamic inheritance cannot be read without Islamic financial law. Under Sharia, a man is legally required to pay Mahr (bridal gift), feed, house, clothe, and support his wife, children, and needy parents/sisters. A woman, however, has ZERO obligation to spend even one coin of her wealth on the household — even if she is a millionaire.\n\n"
            "Example: Suppose a father leaves 300,000 split as 200,000 to the son and 100,000 to the daughter. When the son marries, he pays Mahr and family expenses from his share, whereas the daughter receives Mahr PLUS full maintenance from her husband while her 100,000 remains untouched! In many other cases (e.g., parents inheriting from a child, 4:11), mother and father receive equal 1/6 shares."
        ),
        "answer_ur": (
            "اسلامی وراثت کو اسلام کے معاشی ذمہ داریوں کے نظام کے ساتھ سمجھنا ضروری ہے۔ شریعت میں مرد پر واجب ہے کہ وہ بیوی کو حق مہر دے اور بیوی، بچوں نیز محتاج والدین کی پوری کفالت کرے۔ اس کے برعکس عورت پر گھر یا شوہر کے اخراجات کی کوئی قانونی ذمہ داری نہیں؛ وہ اپنی کمائی اور وراثت کی تنہا مالک ہوتی ہے۔\n\n"
            "یعنی بیٹے کا حصہ خاندانی ذمہ داریوں پر خرچ ہوتا ہے جبکہ بیٹی کا حصہ اس کے ذاتی تحفظ کے لیے محفوظ رہتا ہے اور شوہر سے مہر و نان نفقہ الگ ملتا ہے۔ نیز والدین کی وراثت جیسے کئی رشتوں میں ماں اور باپ کو بالکل برابر (1/6) حصہ ملتا ہے (4:11)۔"
        ),
        "keywords": "inheritance wirasat son daughter half share 4:11 financial rights",
        "ayah_refs": ["4:7", "4:11", "4:34"],
        "hadith_refs": [],
    },

    # ==================== 4. NON-MUSLIM: PROPHET MUHAMMAD & QURAN ====================
    {
        "audience": "non_muslim",
        "category": "Prophet & Quran",
        "category_ur": "نبی اکرم ﷺ اور قرآن مجید",
        "question_en": "Who is Prophet Muhammad ﷺ, and how do Muslims know the Quran is the preserved Word of God?",
        "question_ur": "حضرت محمد ﷺ کون ہیں، اور قرآن کے اللہ کا محفوظ کلام ہونے کے کیا دلائل ہیں؟",
        "short_summary": "An unlettered prophet known as 'Al-Amin' delivered a matchless Arabic scripture memorized letter-by-letter across 1,400 years.",
        "answer_en": (
            "Muhammad ﷺ (570–632 CE) was born in Makkah and was famous even among his enemies as 'As-Sadiq Al-Amin' (The Truthful, The Trustworthy). Until age 40 he could neither read nor write (29:48). He sought no wealth or kingship — when offered riches and leadership to stop preaching One God, he refused, living modestly on dates and barley.\n\n"
            "Why is the Quran authentic? (1) Unmatched literary miracle & open challenge (2:23) never met in 1,400 years; (2) Historical/scientific insights unknown in 7th-century Arabia; (3) Continuous mass memorization (Huffaz) + early manuscripts (e.g., Birmingham manuscript radiocarbon-dated to the Prophet's lifetime) matching today's Mushaf word for word."
        ),
        "answer_ur": (
            "حضرت محمد ﷺ 570ء میں مکہ مکرمہ میں پیدا ہوئے اور نبوت سے پہلے ہی اپنے بدترین مخالفین میں بھی 'الصادق الامین' (سچے اور امانت دار) کے لقب سے مشہور تھے۔ چالیس سال کی عمر تک آپ امی (لکھنے پڑھنے سے ناواقف) تھے (29:48)۔ آپ نے کبھی دولت یا بادشاہت کی طلب نہیں کی بلکہ ساری عمر سادگی سے گزاری۔\n\n"
            "قرآن کے کلامِ الٰہی اور محفوظ ہونے کے بڑے دلائل: (1) چودہ سو سال سے اس جیسی ایک سورت لانے کا چیلنج برقرار ہے (2:23)؛ (2) عرب کے صحرا میں نازل ہونے والی کتاب میں کائنات، جنین اور سمندروں کے ایسے حقائق ہیں جو صدیوں بعد معلوم ہوئے؛ (3) لاکھوں حفاظ کے سینوں میں محفوظ اور قدیم مخطوطات (بشمول برمنگھم مخطوطہ) سے حرف بہ حرف مطابق ہے۔"
        ),
        "keywords": "prophet muhammad who is quran preserved original word of god birmingham manuscript",
        "ayah_refs": ["2:23", "15:9", "29:48", "21:107", "68:4"],
        "hadith_refs": [],
    },
    {
        "audience": "non_muslim",
        "category": "Prophet & Quran",
        "category_ur": "نبی اکرم ﷺ اور قرآن مجید",
        "question_en": "Why did Prophet Muhammad ﷺ marry multiple wives, including Aisha (RA) and older widows?",
        "question_ur": "نبی اکرم ﷺ نے متعدد نکاح کیوں کیے، خصوصاً بیوہ خواتین اور حضرت عائشہ ؓ سے؟",
        "short_summary": "He lived monogamously with Khadija (RA) for 25 years until age 50; later marriages formed tribal alliances, protected widows, and preserved Islamic law.",
        "answer_en": (
            "Look at the Prophet's entire life timeline: from age 25 to 50 (his entire youth), he was happily married to ONE wife — Khadija (RA), who was a twice-widowed businesswoman 15 years older than him. If lust were the motive, a young man would not stay strictly monogamous with an older widow for 25 years.\n\n"
            "In his final decade in Madinah, almost all marriages were with elderly widows (like Sawdah RA) or to cement tribal peace/protection (Juwayriyah RA, Umm Habibah RA) — turning bitter enemies into peaceful families. As for Aisha (RA), her brilliant memory preserved over 2,200 Hadiths, teaching generations of scholars and proving 7th-century Arabian maturity norms (where even his fiercest critics never objected to the marriage itself, which became a norm-violation critique only in modern industrial eras)."
        ),
        "answer_ur": (
            "نبی کریم ﷺ کی پوری زندگی کا جائزہ لیں تو 25 سال کی جوانی سے 50 سال کی عمر تک آپ ﷺ نے صرف ایک بیوی حضرت خدیجہ ؓ (جو عمر میں آپ سے بڑی اور بیوہ تھیں) کے ساتھ 25 سال گزارے۔ اگر نفسانی خواہش مقصود ہوتی تو عین جوانی میں 25 سال تک ایک نکاح پر اکتفا نہ کیا جاتا۔\n\n"
            "مدنی دور کے آخری دس سالوں میں زیادہ تر نکاح عمر رسیدہ بیواؤں کی سرپرستی، قبائلی دشمنی ختم کر کے صلح و اتحاد قائم کرنے اور دینی تعلیمات کے ابلاغ کے لیے تھے۔ حضرت عائشہ ؓ اپنی غیر معمولی ذہانت کی بدولت 2,200 سے زائد احادیث کی راوی اور فقہ کی استاد بنیں۔ ساتویں صدی کے عرب اور دنیا کے اس زمانے کے رواج کے مطابق اس پر اس وقت کے کسی دشمن نے بھی اعتراض نہیں کیا تھا۔"
        ),
        "keywords": "prophet marriages wives aisha khadija multiple wives age",
        "ayah_refs": ["33:6", "33:28", "33:50"],
        "hadith_refs": [{"book": "bukhari", "number": 5077}],
    },
    {
        "audience": "non_muslim",
        "category": "Prophet & Quran",
        "category_ur": "نبی اکرم ﷺ اور قرآن مجید",
        "question_en": "Why does Islam require the Quran in Arabic if God understands all languages?",
        "question_ur": "اگر اللہ سب زبانیں سمجھتا ہے تو نماز اور قرآن عربی میں ہی کیوں رکھے گئے؟",
        "short_summary": "Translations vary and lose precision; keeping one original Arabic text preserves the exact revelation unchanged and unites Muslims worldwide in prayer.",
        "answer_en": (
            "God certainly understands every language! Muslims make personal Duas (supplications) in Urdu, Hindi, English, Tamil, or any tongue. However, preserving the Quran in its original Arabic prevents the human distortion that happens when scriptures are repeatedly translated and re-edited over centuries.\n\n"
            "If you open Bayan's Quran tab, any translation you read shows human interpretation, whereas the Arabic text in Indonesia, Nigeria, London, and Makkah is 100% identical letter for letter — enabling a global community to pray side by side in one universal liturgy."
        ),
        "answer_ur": (
            "اللہ تعالیٰ یقیناً ہر زبان جانتا اور سمجھتا ہے؛ مسلمان اپنی ذاتی دعائیں اردو، ہندی، انگریزی یا اپنی مادری زبان میں مانگ سکتے ہیں۔ لیکن قرآن کو اس کی اصل عربی زبان میں محفوظ رکھنے کی حکمت یہ ہے کہ صدیوں کے گزرنے کے باوجود ترجموں کی تبدیلی سے اصل کلامِ الٰہی ضائع یا محرف نہ ہو۔\n\n"
            "اس کی بدولت دنیا کے کسی بھی کونے میں جائیں — مکہ ہو یا انڈونیشیا، لندن ہو یا دہلی — عربی قرآن حرف بہ حرف ایک ہی ملے گا اور پوری امت ایک ہی زبان میں نماز ادا کر سکتی ہے۔"
        ),
        "keywords": "why arabic quran prayer namaz language translation god understands all",
        "ayah_refs": ["12:2", "41:3", "15:9"],
        "hadith_refs": [],
    },

    # ==================== 5. NON-MUSLIM: COMPARATIVE RELIGION ====================
    {
        "audience": "non_muslim",
        "category": "Comparative Religion",
        "category_ur": "مذاہب کا تقابلی مطالعہ",
        "question_en": "What does Islam say about Jesus (Isa AS), Mary, and Christianity?",
        "question_ur": "اسلام حضرت عیسیٰ (عیسائیوں کے یسوع مسیح) اور حضرت مریم کے بارے میں کیا کہتا ہے؟",
        "short_summary": "No Muslim can be a believer without loving and honoring Jesus (Al-Masih) as a mighty Prophet born miraculously to the pure Virgin Mary.",
        "answer_en": (
            "Muslims deeply love and revere Jesus ('Isa, peace be upon him). In fact, an entire chapter of the Quran is named after his mother — Surah Maryam (Chapter 19) — and the Quran calls Mary chosen above the women of all worlds (3:42).\n\n"
            "Islam teaches:\n"
            "• Jesus was born miraculously to the Virgin Mary without a biological father (3:45-47).\n"
            "• By Allah's permission, he spoke as an infant, healed the blind and lepers, and raised the dead (3:49).\n"
            "• Where Islam differs from mainstream Christian theology is on Trinity/Divinity: the Quran gently clarifies that Jesus was a mighty Messenger and servant of God, NEVER God Himself or part of a 3-in-1 Trinity (4:171, 5:75, 5:116). Jesus himself prayed face-down to the One God (Matthew 26:39) and taught 'The Lord our God is One'."
        ),
        "answer_ur": (
            "کوئی شخص اس وقت تک مسلمان ہو ہی نہیں سکتا جب تک وہ حضرت عیسیٰ علیہ السلام اور ان کی والدہ حضرت مریم علیہا السلام سے محبت اور ان کی نبوت پر ایمان نہ رکھے۔ قرآن میں پوری ایک سورت حضرت مریم کے نام پر (سورۃ مریم) موجود ہے اور انہیں تمام جہانوں کی عورتوں پر برگزیدہ قرار دیا گیا ہے (3:42)۔\n\n"
            "اسلامی عقیدے کے مطابق حضرت عیسیٰ ؑ معجزاتی طور پر بغیر باپ کے پیدا ہوئے (3:47)، اللہ کے حکم سے پیدائشی اندھوں کو شفا اور مردوں کو زندہ کرتے تھے (3:49)۔ فرق صرف یہ ہے کہ قرآن تثلیث (تین خداؤں کا عقیدہ) کی نفی کرتا ہے اور واضح فرماتا ہے کہ عیسیٰ ؑ اللہ کے سچے رسول اور بندے تھے، خود خدا یا خدا کے بیٹے نہیں (4:171، 5:75)۔"
        ),
        "keywords": "jesus isa maryam trinity christian bible son of god crucify masjid",
        "ayah_refs": ["3:42", "3:45", "3:49", "4:171", "5:75", "5:116", "19:16"],
        "hadith_refs": [{"book": "bukhari", "number": 3435}],
    },
    {
        "audience": "non_muslim",
        "category": "Comparative Religion",
        "category_ur": "مذاہب کا تقابلی مطالعہ",
        "question_en": "Does Islam believe prophets were sent to all nations, or only to the Arabs?",
        "question_ur": "کیا اسلام کے نزدیک پیغمبر صرف عرب میں آئے یا دنیا کی ہر قوم میں؟",
        "short_summary": "The Quran teaches every single nation received a messenger calling to One God (16:36, 35:24).",
        "answer_en": (
            "Islam is completely universal. The Quran explicitly states: 'And We certainly sent into every nation a messenger, [saying], Worship Allah and avoid false deities' (16:36) and 'There was no nation except that there had passed within it a warner' (35:24).\n\n"
            "Only 25 prophets are named in the Quran (such as Adam, Noah, Abraham, Moses, David, Jesus, Muhammad — peace be upon them all), and Allah tells Prophet Muhammad ﷺ: 'We have sent messengers before you; among them are some whose stories We have narrated to you, and some We have NOT narrated to you' (40:78). Muslims respect the truth found in earlier revealed scriptures while recognizing Prophet Muhammad ﷺ as the final universal messenger."
        ),
        "answer_ur": (
            "اسلام ایک عالمگیر پیغام ہے۔ قرآن مجید واضح اعلان کرتا ہے: 'ہم نے ہر امت میں ایک رسول بھیجا کہ صرف اللہ کی عبادت کرو اور باطل معبودوں سے بچو' (16:36)، اور فرمایا: 'کوئی قوم ایسی نہیں گزری جس میں کوئی ڈرانے والا (نبی) نہ آیا ہو' (35:24)۔\n\n"
            "قرآن میں صرف 25 انبیاء کے نام آئے ہیں جبکہ سورۃ المؤمن (40:78) میں فرمایا گیا کہ بہت سے انبیاء ایسے ہیں جن کا قصہ بیان نہیں کیا گیا۔ اس لیے اسلام صرف عربوں کا نہیں بلکہ پوری انسانیت کا دین ہے، اور حضرت محمد ﷺ آخری اور عالمگیر رسول ہیں۔"
        ),
        "keywords": "prophets all nations india hindu scriptures veda arab universal 16:36 35:24",
        "ayah_refs": ["16:36", "35:24", "40:78", "4:164", "2:136"],
        "hadith_refs": [],
    },

    # ==================== 6. NON-MUSLIM: PURPOSE, SUFFERING, SCIENCE ====================
    {
        "audience": "non_muslim",
        "category": "Philosophy & Life",
        "category_ur": "فلسفہ حیات اور آزمائش",
        "question_en": "If God is All-Merciful, why is there suffering, evil, and pain in the world?",
        "question_ur": "اگر اللہ بہت رحیم ہے تو دنیا میں اتنے دکھ، بیماریاں اور ظلم کیوں ہیں؟",
        "short_summary": "This worldly life is a brief moral test of free will (67:2), not the eternal reward; justice and full healing happen in the Hereafter.",
        "answer_en": (
            "In Islam, earthly life was never meant to be Paradise — Allah created life and death explicitly 'to test which of you is best in deed' (67:2). A meaningful moral test requires two things: genuine human free will (which means people can choose kindness OR cruelty), and hardships that reveal patience, compassion, and gratitude.\n\n"
            "If God prevented every wrong choice or erased every difficulty instantly, moral courage, charity, and justice would lose meaning. Crucially, the Quran promises complete compensation in the Hereafter (21:47): not an atom's weight of injustice goes uncompensated. Prophet Muhammad ﷺ said even the prick of a thorn expiates a believer's sins (Bukhari 5641), and a person who suffered hardest in this life will forget every pain after one moment in Paradise."
        ),
        "answer_ur": (
            "اسلام کے نزدیک یہ دنیا جنت نہیں بلکہ ایک عارضی امتحان گاہ ہے۔ قرآن فرماتا ہے کہ اللہ نے موت اور زندگی اس لیے پیدا کی تاکہ آزمائے کہ تم میں عمل کے لحاظ سے کون بہتر ہے (67:2)۔ امتحان کے دو لازمی تقاضے ہیں: انسان کو اچھے برے کی آزادی (اختیار) اور صبر و ہمدردی کو پرکھنے کے لیے حالات و آزمائشیں۔\n\n"
            "اگر اس دنیا میں ہر ظلم کو فوراً روک دیا جائے تو امتحان کا مقصد ختم ہو جائے۔ تاہم اسلام آخرت کے مکمل انصاف کی ضمانت دیتا ہے جہاں ذرہ برابر بھی ناانصافی نہ ہوگی (21:47)۔ صحیح بخاری (5641) کے مطابق مومن کو لگنے والا ایک کانٹا بھی اس کے گناہ مٹا دیتا ہے اور جنت کے ایک لمحے سے دنیا کے سارے دکھ بھول جائیں گے۔"
        ),
        "keywords": "problem of evil suffering pain test why bad things happen takleef dukh zulm free will",
        "ayah_refs": ["67:2", "2:155", "21:35", "21:47", "94:5"],
        "hadith_refs": [{"book": "bukhari", "number": 5641}, {"book": "muslim", "number": 2807}],
    },
    {
        "audience": "non_muslim",
        "category": "Philosophy & Life",
        "category_ur": "فلسفہ حیات اور آزمائش",
        "question_en": "What is the purpose of human life in Islam, and what happens after death?",
        "question_ur": "اسلام کے مطابق انسانی زندگی کا مقصد کیا ہے اور مرنے کے بعد کیا ہوتا ہے؟",
        "short_summary": "Our purpose is to know, love, and worship Allah freely while doing good to creation (51:56), followed by resurrection and eternal justice.",
        "answer_en": (
            "The Quran answers life's biggest question directly: 'Did you think that We created you in vain and that to Us you would not be returned?' (23:115) and 'I did not create jinn and mankind except to worship Me' (51:56).\n\n"
            "In Islam, 'worship' (Ibadah) is not confined to prayers inside a mosque — earning honest income, feeding your family, smiling, planting a tree, caring for parents, seeking knowledge, and standing for justice are ALL acts of worship when done sincerely for Allah! After death, the soul enters Barzakh (an intermediate realm) until the Day of Resurrection, when every person stands directly before Allah to receive eternal reward or accountability."
        ),
        "answer_ur": (
            "قرآن انسان کے سب سے بنیادی سوال کا واضح جواب دیتا ہے: 'کیا تم نے سمجھ رکھا تھا کہ ہم نے تمہیں بے مقصد پیدا کیا ہے اور تم ہماری طرف لوٹائے نہیں جاؤ گے؟' (23:115)، اور فرمایا: 'میں نے جنوں اور انسانوں کو صرف اپنی عبادت کے لیے پیدا کیا' (51:56)۔\n\n"
            "اسلام میں عبادت صرف نماز روزے تک محدود نہیں؛ حلال کمانا، ماں باپ کی خدمت، علم حاصل کرنا، مسکرا کر ملنا، درخت لگانا اور انصاف قائم کرنا سب عبادت ہے اگر نیت اللہ کی رضا ہو۔ موت کے بعد روح عالمِ برزخ میں رہتی ہے اور قیامت کے دن ہر انسان کو اس کے اعمال کا پورا بدلہ ملے گا۔"
        ),
        "keywords": "purpose of life after death jannat jahannam barzakh resurrection maqsad maut ke baad",
        "ayah_refs": ["51:56", "23:115", "67:2", "29:57", "99:7"],
        "hadith_refs": [],
    },
    {
        "audience": "non_muslim",
        "category": "Quran & Science",
        "category_ur": "قرآن اور جدید سائنس",
        "question_en": "Does the Quran contradict science, or does it mention scientific facts like the water cycle and Big Bang?",
        "question_ur": "کیا قرآن سائنس کے خلاف ہے یا اس میں بگ بینگ، بارش اور سائنسی حقائق بیان ہوئے ہیں؟",
        "short_summary": "Islam encourages scientific inquiry; the Quran points to cosmic expansion (51:47), Big Bang separation (21:30), water cycle (24:43, 39:21), and embryology (23:12-14).",
        "answer_en": (
            "Unlike any conflict between dogma and science, Islamic civilization pioneered optics, algebra, chemistry, medicine, and astronomy precisely because the Quran commands observing nature! Over 750 verses draw attention to physical phenomena:\n\n"
            "• Big Bang & Cosmic Expansion: Heavens and earth were a joined entity ('Ratqan') before Allah split them apart (21:30), and the heaven is continuously expanding ('Musi'un', 51:47).\n"
            "• Water Cycle & Rain: Evaporation/return of rain (86:11), winds carrying clouds and rain (24:43, 15:22), and underground aquifers/springs (39:21).\n"
            "• Embryology: Sequential stages from drop (Nutfah) to clinging form ('Alaqah) to chewed-like lump (Mudghah) and bones clothed in flesh (23:12-14).\n"
            "• Two Seas Barrier: Fresh and salt waters meeting without merging completely via a barrier/halocline (55:19-20, 25:53).\n\n"
            "Open Bayan's 'Quran & Science' Explorer to inspect all 202 articles and verse-by-verse research proofs!"
        ),
        "answer_ur": (
            "اسلام اور سائنس میں کوئی ٹکراؤ نہیں بلکہ اسلامی تہذیب نے خود الجبرا، علمِ بصریات، طب اور فلکیات کی بنیاد رکھی کیونکہ قرآن کائنات پر غور و فکر کا حکم دیتا ہے۔ قرآن کی سینکڑوں آیات سائنسی حقائق کی طرف اشارہ کرتی ہیں:\n\n"
            "• بگ بینگ اور کائنات کا پھیلاؤ: زمین و آسمان پہلے جڑے ہوئے تھے پھر اللہ نے انہیں الگ کیا (21:30)، اور کائنات مسلسل پھیل رہی ہے (51:47)۔\n"
            "• آبی چکر اور بارش: سمندر سے بخارات، ہواؤں کا بادلوں کو اٹھانا اور بارش برسانا (24:43، 86:11) اور زمین کے اندر چشموں کا جاری ہونا (39:21)۔\n"
            "• جنینیات (Embryology): رحمِ مادر میں انسانی تخلیق کے مراحل نطفہ، علقہ اور مضغہ کی ترتیب (23:12-14)۔\n"
            "• دو سمندروں کے درمیان آڑ (55:19-20)۔\n\n"
            "بایان ایپ کے 'Quran & Science' سیکشن میں آپ تمام 202 سائنسی مضامین اور آیات کی تفصیل دیکھ سکتے ہیں۔"
        ),
        "keywords": "science quran water cycle barish bhap samandar badal rain big bang embryology evolution mountains",
        "ayah_refs": ["21:30", "51:47", "24:43", "39:21", "23:14", "55:19", "78:6", "57:25"],
        "hadith_refs": [],
    },
    {
        "audience": "non_muslim",
        "category": "Quran & Science",
        "category_ur": "قرآن اور جدید سائنس",
        "question_en": "How does the Quran explain the water cycle — evaporation from seas, clouds, and rain?",
        "question_ur": "قرآن سمندر سے بھاپ اٹھنے، بادل بننے اور بارش ہونے کے سائنسی نظام کو کیسے بیان کرتا ہے؟",
        "short_summary": "Long before Bernard Palissy (1580), the Quran described cloud winds, condensation, hail/lightning (24:43), and water sinking into underground springs (39:21).",
        "answer_en": (
            "In 16th-century Europe, many thinkers still wrongly believed underground ocean tunnels pumped spring water upward. Yet 1,000 years earlier, the Quran accurately described the full hydrological cycle:\n\n"
            "1. Rising/Return ('Ar-Raj'): 'By the sky which returns [rain/vapor]' (86:11).\n"
            "2. Cloud formation & merging by winds: 'Do you not see that Allah drives clouds, then brings them together, then makes them into a heap, and you see the rain emerge from within them?' (24:43 — also describing icy hail mountains in the sky generating lightning!).\n"
            "3. Underground storage: 'Have you not seen that Allah sends down rain from the sky and makes it flow as springs within the earth?' (39:21) and 23:18 notes God stores fresh water in the earth."
        ),
        "answer_ur": (
            "یورپ میں 16ویں صدی تک یہ غلط نظریہ رائج تھا کہ چشموں کا پانی سمندر کی خفیہ سرنگوں سے اوپر آتا ہے۔ مگر قرآن مجید نے ایک ہزار سال پہلے مکمل آبی چکر (Water Cycle) بیان کر دیا:\n\n"
            "1) سورۃ الطارق (86:11): بار بار لوٹ کر آنے والے آسمان (بخارات اور بارش) کی قسم۔\n"
            "2) سورۃ النور (24:43): اللہ ہواؤں سے بادلوں کو چلاتا ہے، انہیں آپس میں ملاتا اور تہہ بہ تہہ کرتا ہے، پھر ان کے بیچ سے بارش برستی ہے اور بادلوں کے پہاڑوں سے اولے اور بجلی پیدا ہوتی ہے۔\n"
            "3) سورۃ الزمر (39:21): آسمان سے بارش برسا کر اسے زمین کے اندر چشموں اور زیرِ زمین ذخائر (23:18) میں محفوظ کرتا ہے۔"
        ),
        "keywords": "water cycle rain cloud evaporation barish bhap badal samandar hydrology 24:43 39:21 86:11",
        "ayah_refs": ["24:43", "39:21", "86:11", "23:18", "15:22", "30:48"],
        "hadith_refs": [],
    },
    {
        "audience": "non_muslim",
        "category": "Quran & Science",
        "category_ur": "قرآن اور جدید سائنس",
        "question_en": "Why does Islam prohibit alcohol, pork, and gambling?",
        "question_ur": "اسلام میں شراب، سور کا گوشت (پُورک) اور جوا حرام کیوں ہیں؟",
        "short_summary": "Islam protects five core human necessities: faith, life, intellect (against alcohol/drugs), lineage, and wealth (against gambling).",
        "answer_en": (
            "Islamic laws follow higher objectives (Maqasid al-Shariah): protecting life, intellect, health, family, and wealth.\n\n"
            "• Alcohol & Intoxicants (5:90): Alcohol impairs judgment, destroys the liver, fuels domestic violence, and causes hundreds of thousands of fatal road crashes and addiction deaths worldwide every year. Even the WHO states no level of alcohol consumption is completely safe for health.\n"
            "• Gambling (5:90): Preys on hope, traps families in debt and poverty, and concentrates wealth unfairly.\n"
            "• Pork (2:173): Prohibited directly by divine command, like in previous Abrahamic law (Leviticus 11:7, Deuteronomy 14:8); pigs are biological scavengers susceptible to parasites like Trichinella and hepatitis/zoonotic pathogens. Above all, a believer refrains out of joyful obedience to the Creator."
        ),
        "answer_ur": (
            "اسلامی احکام کے پیچھے انسانی جان، عقل، صحت، نسل اور مال کی حفاظت کارفرما ہے:\n\n"
            "• شراب اور نشہ (5:90): یہ عقل کو ماؤف کرتی ہے، جگر اور دماغ کو تباہ کرتی ہے اور دنیا بھر میں لاکھوں حادثات، جرائم اور گھریلو تشدد کی بڑی وجہ ہے۔ عالمی ادارہ صحت (WHO) بھی تسلیم کرتا ہے کہ شراب کی کوئی مقدار صحت کے لیے محفوظ نہیں۔\n"
            "• جوا (5:90): بغیر محنت دوسروں کا مال ہڑپ کرنے اور خاندانوں کو قرض و بربادی میں دھکیلنے کا ذریعہ ہے۔\n"
            "• سور کا گوشت (2:173): بائبل کے پرانے عہدنامے میں بھی حرام قرار دیا گیا ہے۔ سائنسی طور پر بھی یہ گندگی خور جانور کئی طفیلی کیڑوں اور بیماریوں کا باعث بنتا ہے، اور سب سے بڑھ کر یہ اللہ کا صریح حکم ہے۔"
        ),
        "keywords": "alcohol pork haram sharab suar gambling jua wine why forbidden halal",
        "ayah_refs": ["2:173", "2:219", "5:90", "5:91"],
        "hadith_refs": [],
    },
    {
        "audience": "non_muslim",
        "category": "Philosophy & Life",
        "category_ur": "فلسفہ حیات اور آزمائش",
        "question_en": "Do good non-Muslims go to Heaven or Hell in Islam?",
        "question_ur": "کیا اچھے اور نیک غیر مسلم جنت میں جائیں گے یا جہنم میں؟",
        "short_summary": "Allah never punishes anyone who never received Islam's true message (17:15); final judgment belongs strictly to the Most Just, All-Knowing Creator.",
        "answer_en": (
            "Islam teaches two vital principles together:\n"
            "1. No Muslim can declare a specific living individual destined for Hell — judgment belongs strictly to Allah, who sees every heart, struggle, and circumstance.\n"
            "2. Surah Al-Isra (17:15) gives an absolute guarantee of fairness: 'And We would never punish until We have sent a messenger.' People who never heard the true message of Islam, or received only a distorted caricature, will be tested fairly by Allah Himself on the Day of Judgment.\n\n"
            "At the same time, once someone sincerely recognizes the clear truth of One God and His final Messenger yet knowingly rejects Him out of pride, ignoring one's own Creator is the gravest injustice — just as a kind citizen who rejects the king's sovereignty cannot claim citizenship privileges without acknowledging the king."
        ),
        "answer_ur": (
            "اسلام اس معاملے میں دو بنیادی اصول پیش کرتا ہے:\n"
            "1) کسی متعین زندہ شخص کے بارے میں جنت یا جہنم کا حتمی فیصلہ کرنا انسان کا کام نہیں بلکہ صرف اللہ کا اختیار ہے جو دلوں کے حال جانتا ہے۔\n"
            "2) سورۃ الاسراء (17:15) انصاف کی مکمل ضمانت دیتی ہے: 'اور ہم کسی کو اس وقت تک عذاب نہیں دیتے جب تک کوئی پیغمبر نہ بھیج دیں'۔ جن لوگوں تک اسلام کا سچا پیغام پہنچا ہی نہ ہو یا صرف مسخ شدہ تصویر پہنچی ہو، ان کا معاملہ قیامت کے دن اللہ کے عدل پر ہوگا۔\n\n"
            "البتہ جس شخص پر حق اور توحید واضح ہو جائے اور وہ پھر بھی ضد اور تکبر سے اپنے خالق کا انکار کرے، تو خالق کی ناشکری سب سے بڑا ظلم ہے۔"
        ),
        "keywords": "good non muslim heaven hell jannat jahannam salvation achhe log",
        "ayah_refs": ["17:15", "2:62", "4:40", "99:7"],
        "hadith_refs": [],
    },
    {
        "audience": "non_muslim",
        "category": "Prophet & Quran",
        "category_ur": "نبی اکرم ﷺ اور قرآن مجید",
        "question_en": "What does Islam say about apostasy, freedom of conscience, and human dignity?",
        "question_ur": "اسلام میں ضمیر کی آزادی، انسانی وقار اور ارتداد (مذہب چھوڑنے) کا کیا حکم ہے؟",
        "short_summary": "The Quran guarantees freedom of conscience ('No compulsion in religion', 2:256) and honors all children of Adam equally (17:70).",
        "answer_en": (
            "The Quran grounds human dignity directly in creation: 'We have certainly honored the children of Adam' (17:70), and declares universal equality before God regardless of race, color, or caste: 'Indeed, the most noble of you in the sight of Allah is the most righteous of you' (49:13).\n\n"
            "On belief itself, the Quran leaves faith to conscience: 'The truth is from your Lord, so whoever wills — let him believe; and whoever wills — let him disbelieve' (18:29), and 'There is no compulsion in religion' (2:256). Classical jurists debated political treason vs personal doubt in wartime contexts, while the Quran itself prescribes zero earthly execution solely for personal disbelief — accountability for inner faith rests with Allah in the Hereafter."
        ),
        "answer_ur": (
            "قرآن انسان کے بنیادی وقار کو پیدائش ہی سے ثابت قرار دیتا ہے: 'ہم نے بنی آدم کو عزت و تکریم بخشی' (17:70) اور تمام نسلوں و رنگوں کو برابر بتاتے ہوئے فرمایا کہ اللہ کے نزدیک سب سے معزز وہی ہے جو سب سے زیادہ متقی ہے (49:13)۔\n\n"
            "ایمان و ضمیر کی آزادی کے بارے میں قرآن فرماتا ہے: 'یہ حق تمہارے رب کی طرف سے ہے، پس جو چاہے ایمان لائے اور جو چاہے انکار کرے' (18:29) اور 'دین میں کوئی زبردستی نہیں' (2:256)۔ قرآن نے محض ذاتی عقیدہ بدلنے پر کوئی دنیوی سزائے موت بیان نہیں کی بلکہ آخرت کا حساب اللہ کے سپرد کیا ہے۔"
        ),
        "keywords": "apostasy freedom religion human rights equality racism dignity caste",
        "ayah_refs": ["2:256", "18:29", "17:70", "49:13"],
        "hadith_refs": [],
    },

    # ==================== 7. UNDERSTAND ISLAM: CORE PILLARS & PRACTICE ====================
    {
        "audience": "understand_islam",
        "category": "Understand Islam Basics",
        "category_ur": "اسلام کو سمجھیں — بنیادی تعارف",
        "question_en": "What does the word 'Islam' mean, and what is a 'Muslim'?",
        "question_ur": "لفظ 'اسلام' کا کیا مطلب ہے اور 'مسلمان' کسے کہتے ہیں؟",
        "short_summary": "Islam comes from 'Silm' (peace) and 'Istislam' (voluntary, peaceful surrender to the Creator). A Muslim is one who lives in harmony with Allah's guidance.",
        "answer_en": (
            "The Arabic word 'Islam' comes from the root S-L-M, which shares meanings with 'Salam' (Peace) and 'Istislam' (sincere, peaceful submission to the Creator's will).\n\n"
            "Notice that Islam is NOT named after a person (like Muhammadanism — Muslims reject that label!) or a tribe or a region. Anyone from any country, race, or background who consciously believes in the One Creator, lives peacefully by His moral guidance, and accepts all His prophets culminating in Muhammad ﷺ is a 'Muslim'."
        ),
        "answer_ur": (
            "عربی لفظ 'اسلام' کا مادہ 'س ل م' ہے جس کے معنی 'سلامتی، امن' اور 'خالقِ کائنات کے سامنے خوشی سے سرِ تسلیم خم کرنا' ہیں۔\n\n"
            "یہ مذہب کسی شخص، قبیلے یا ملک کے نام پر نہیں ہے۔ دنیا کی کسی بھی قوم یا نسل کا انسان جب ایک اللہ کو اپنا معبود مان لے اور اس کے تمام انبیاء بشمول آخری رسول حضرت محمد ﷺ کی تعلیمات پر عمل کرے تو وہ 'مسلم' (اللہ کا فرمانبردار) کہلاتا ہے۔"
        ),
        "keywords": "what is islam meaning of muslim peace surrender salam basics intro",
        "ayah_refs": ["3:19", "2:112", "2:208", "22:78"],
        "hadith_refs": [],
    },
    {
        "audience": "understand_islam",
        "category": "Understand Islam Basics",
        "category_ur": "اسلام کو سمجھیں — بنیادی تعارف",
        "question_en": "What are the 5 Pillars of Islam and the 6 Articles of Faith (Iman)?",
        "question_ur": "اسلام کے 5 ارکان اور ایمان کے 6 بنیادی عقائد کون سے ہیں؟",
        "short_summary": "Islam stands on 5 practical pillars (Shahadah, Salah, Zakat, Sawm, Hajj) rooted in 6 beliefs (Allah, Angels, Books, Prophets, Last Day, Qadr).",
        "answer_en": (
            "As taught by Prophet Muhammad ﷺ in the famous Hadith of Jibreel (Sahih Muslim 8):\n\n"
            "THE 5 PILLARS OF ISLAM (Action):\n"
            "1. Shahadah: Declaring there is none worthy of worship except Allah, and Muhammad ﷺ is His Messenger.\n"
            "2. Salah: Five brief daily prayers connecting heart and mind to God.\n"
            "3. Zakat: Mandatory annual 2.5% charity from surplus wealth to purify earnings and uplift the poor.\n"
            "4. Sawm: Fasting from dawn to sunset during Ramadan for self-discipline and empathy.\n"
            "5. Hajj: Once-in-a-lifetime pilgrimage to Makkah for those financially and physically able.\n\n"
            "THE 6 ARTICLES OF FAITH (Iman):\n"
            "Belief in (1) Allah, (2) Angels, (3) Revealed Books, (4) All Prophets, (5) Day of Judgment, and (6) Divine Decree (Qadr)."
        ),
        "answer_ur": (
            "صحیح مسلم (حدیث 8، حدیثِ جبریل) میں بیان کردہ:\n\n"
            "ارکانِ اسلام (پانچ بنیادی اعمال):\n"
            "1۔ کلمہ شہادت: اس بات کی گواہی کہ اللہ کے سوا کوئی معبود نہیں اور محمد ﷺ اس کے رسول ہیں۔\n"
            "2۔ نماز: روزانہ پانچ وقت اللہ کے حضور حاضری۔\n"
            "3۔ زکوٰۃ: صاحبِ نصاب مال میں سے سالانہ 2.5 فیصد غریبوں اور حاجت مندوں کا حق ادا کرنا۔\n"
            "4۔ روزہ: رمضان المبارک میں صبح صادق سے غروبِ آفتاب تک کھانے پینے سے رکنا۔\n"
            "5۔ حج: استطاعت رکھنے والوں پر زندگی میں ایک بار خانہ کعبہ کا حج۔\n\n"
            "ارکانِ ایمان (چھ بنیادی عقائد): اللہ، فرشتوں، آسمانی کتابوں، تمام انبیاء، یومِ آخرت اور اچھی بری تقدیر پر ایمان۔"
        ),
        "keywords": "5 pillars of islam 6 articles of faith arkan iman shahadah salah zakat sawm hajj jibreel",
        "ayah_refs": ["2:177", "2:285", "4:136"],
        "hadith_refs": [{"book": "muslim", "number": 8}, {"book": "bukhari", "number": 8}],
    },
    {
        "audience": "understand_islam",
        "category": "Understand Islam Basics",
        "category_ur": "اسلام کو سمجھیں — بنیادی تعارف",
        "question_en": "Why do Muslims pray 5 times a day? Is it a burden or a spiritual anchor?",
        "question_ur": "مسلمان دن میں 5 بار نماز کیوں پڑھتے ہیں؟ اس کی حکمت کیا ہے؟",
        "short_summary": "Five short 5-minute pauses reset stress, remind us of our Creator, wipe away small sins, and build equality shoulder-to-shoulder.",
        "answer_en": (
            "Just as our body needs regular meals every few hours, the human soul needs regular spiritual nourishment amid daily stress, greed, and distraction. Each prayer takes barely 5 minutes — totaling ~25 minutes out of 24 hours — yet creates an unbreakable rhythm of mindfulness (Dhikr) from dawn to night.\n\n"
            "Prophet Muhammad ﷺ gave a vivid simile (Sahih Bukhari 528): 'If a clean river flowed right outside your door and you bathed in it five times a day, would any dirt remain on you?' The five prayers wash away daily spiritual fatigue, keep people away from indecency (29:45), and unite rich and poor, king and laborer standing shoulder to shoulder."
        ),
        "answer_ur": (
            "جس طرح جسم کو روزانہ وقفے وقفے سے غذا کی ضرورت ہوتی ہے، اسی طرح روح کو دنیا کی دوڑ دھوپ اور ذہنی دباؤ کے درمیان سکون اور اللہ کی یاد کی ضرورت ہوتی ہے۔ پانچوں نمازیں پورے دن میں مشکل سے 25 منٹ لیتی ہیں، مگر انسان کو صبح سے رات تک اخلاقی اور روحانی طور پر بیدار رکھتی ہیں۔\n\n"
            "صحیح بخاری (528) میں نبی ﷺ نے فرمایا کہ پانچ نمازیں اس نہر کی طرح ہیں جس میں روز پانچ بار نہانے سے کوئی میل باقی نہیں رہتا۔ نماز انسان کو بے حیائی اور برے کاموں سے روکتی ہے (29:45) اور مسجد میں امیر و غریب کو ایک ہی صف میں کھڑا کر دیتی ہے۔"
        ),
        "keywords": "why pray 5 times namaz salah importance wisdom",
        "ayah_refs": ["29:45", "20:14", "2:45"],
        "hadith_refs": [{"book": "bukhari", "number": 528}],
    },
    {
        "audience": "understand_islam",
        "category": "Understand Islam Basics",
        "category_ur": "اسلام کو سمجھیں — بنیادی تعارف",
        "question_en": "How does someone enter Islam (accept Islam / Shahadah)? Can anyone convert easily?",
        "question_ur": "کوئی شخص اسلام کیسے قبول کر سکتا ہے؟ کلمہ شہادت پڑھنے کا طریقہ کیا ہے؟",
        "short_summary": "Entering Islam requires zero ceremony or priest — simply believing in the heart and saying the Shahadah sincerely to Allah.",
        "answer_en": (
            "Becoming Muslim is deeply personal and completely free of bureaucracy, fees, or priestly rituals. The moment a person sincerely believes in the One Creator and accepts Prophet Muhammad ﷺ as His final messenger, they simply utter the testimony of faith (Shahadah) with understanding:\n\n"
            "'Ash-hadu an la ilaha illa Allah, wa ash-hadu anna Muhammadan 'abduhu wa rasuluhu'\n"
            "(I bear witness that there is no deity worthy of worship except Allah, and I bear witness that Muhammad is His servant and messenger).\n\n"
            "According to authentic teachings, accepting Islam wipes away ALL past sins, giving a completely clean slate (39:53). One can then gradually learn Wudu, prayer, and the Quran step by step without feeling overwhelmed."
        ),
        "answer_ur": (
            "اسلام قبول کرنے کے لیے کسی پادری، سرکاری دفتر یا فیس کی ضرورت نہیں۔ جس لمحے کوئی انسان دل سے ایک اللہ کو معبود مان لے اور حضرت محمد ﷺ کو اس کا آخری رسول تسلیم کر لے، وہ سچے دل سے کلمہ شہادت پڑھ لے:\n\n"
            "'اَشْہَدُ اَنْ لَّا اِلٰہَ اِلَّا اللہُ وَ اَشْہَدُ اَنَّ مُحَمَّدًا عَبْدُہٗ وَ رَسُوْلُہٗ'\n"
            "(میں گواہی دیتا ہوں کہ اللہ کے سوا کوئی معبود نہیں اور محمد ﷺ اس کے بندے اور رسول ہیں)۔\n\n"
            "اسلام لاتے ہی پچھلے تمام گناہ معاف ہو جاتے ہیں اور زندگی کا نیا پاک باب شروع ہوتا ہے (39:53)۔ اس کے بعد آہستہ آہستہ وضو، نماز اور قرآن سیکھا جا سکتا ہے۔"
        ),
        "keywords": "how to become muslim shahadah convert revert accept islam kalima",
        "ayah_refs": ["39:53", "3:19", "47:19"],
        "hadith_refs": [{"book": "muslim", "number": 121}],
    },
    {
        "audience": "understand_islam",
        "category": "Understand Islam Basics",
        "category_ur": "اسلام کو سمجھیں — بنیادی تعارف",
        "question_en": "What is the difference between Quran and Hadith, and why are both important?",
        "question_ur": "قرآن اور حدیث میں کیا فرق ہے، اور اسلام میں دونوں کی ضرورت کیوں ہے؟",
        "short_summary": "The Quran is Allah's literal preserved Word; Hadith are the verified sayings and living practical example (Sunnah) of Prophet Muhammad ﷺ showing how to live the Quran.",
        "answer_en": (
            "Think of the Quran as the supreme Constitution/Textbook revealed by Allah, and Hadith/Sunnah as the authentic practical demonstration by the Teacher chosen by Allah (16:44).\n\n"
            "For example, the Quran commands 'Establish prayer (Salah)' and 'Give charity (Zakat)' over 70 times, while the Hadith record the exact rak'ahs, postures, supplications, and 2.5% Zakat calculation practiced by the Prophet ﷺ. Early Muslim scholars invented the world's strictest historical verification system — Isnad (chain of narrators) and Asma-ur-Rijal (which you can explore right inside Bayan!) — to separate authentic narrations from weak or fabricated ones."
        ),
        "answer_ur": (
            "قرآن مجید اللہ تعالیٰ کا براہِ راست نازل کردہ کلام اور دستورِ حیات ہے، جبکہ حدیث و سنت نبی اکرم ﷺ کے اقوال و اعمال ہیں جو قرآن پر عمل کرنے کا عملی نمونہ دکھاتے ہیں (16:44)۔\n\n"
            "مثال کے طور پر قرآن بار بار نماز پڑھنے اور زکوٰۃ دینے کا حکم دیتا ہے، مگر نماز کی رکعات، طریقہ اور زکوٰۃ کا نصاب حدیث سے معلوم ہوتا ہے۔ محدثین نے اسناد اور اسماء الرجال (جنہیں آپ بایان ایپ میں دیکھ سکتے ہیں) کے دنیا کے سخت ترین اصولوں سے صحیح اور ضعیف روایات کو بالکل الگ کر دیا۔"
        ),
        "keywords": "quran vs hadith sunnah difference why follow hadith isnad",
        "ayah_refs": ["16:44", "59:7", "33:21", "4:59"],
        "hadith_refs": [],
    },
    {
        "audience": "understand_islam",
        "category": "Understand Islam Basics",
        "category_ur": "اسلام کو سمجھیں — بنیادی تعارف",
        "question_en": "What is Islam's view on sin, forgiveness, and second chances?",
        "question_ur": "اسلام میں گناہ، توبہ اور اللہ کی رحمت و مغفرت کا کیا تصور ہے؟",
        "short_summary": "Islam rejects 'original sin' inherited at birth; everyone is born pure, and Allah forgives ANY sin upon sincere repentance (39:53).",
        "answer_en": (
            "Islam teaches a deeply hopeful view of human nature:\n"
            "1. No 'Original Sin': Every baby is born completely pure and innocent (Fitrah); nobody inherits another person's sin (6:164).\n"
            "2. Direct Repentance (Tawbah): To seek forgiveness, you do not need confession booths or intermediaries. Stop the wrong, feel genuine regret, intend not to repeat it (and return rights if someone was harmed), and ask Allah directly.\n"
            "3. Boundless Mercy: Surah Az-Zumar (39:53) announces: 'Say, O My servants who have transgressed against themselves, do not despair of the mercy of Allah. Indeed, Allah forgives all sins. Indeed, it is He who is the Forgiving, the Merciful.'"
        ),
        "answer_ur": (
            "اسلام انسانی فطرت کے بارے میں نہایت امید افزا تصور پیش کرتا ہے:\n"
            "1) پیدائشی گناہ کا کوئی تصور نہیں: ہر بچہ بالکل معصوم اور فطرتِ سلیم پر پیدا ہوتا ہے اور کوئی شخص کسی دوسرے کے گناہ کا بوجھ نہیں اٹھاتا (6:164)۔\n"
            "2) براہِ راست توبہ: معافی مانگنے کے لیے کسی پادری کے پاس جانے کی ضرورت نہیں؛ ندامت کے ساتھ گناہ چھوڑ کر براہِ راست اللہ سے معافی مانگیں (اور بندوں کا حق ہو تو ادا کریں)۔\n"
            "3) لامحدود رحمت: سورۃ الزمر (39:53) فرماتی ہے کہ اللہ کی رحمت سے ہرگز مایوس نہ ہو، بے شک اللہ سچے دل سے توبہ کرنے پر تمام گناہ معاف فرما دیتا ہے۔"
        ),
        "keywords": "sin original sin forgiveness tawbah mercy repentance maafi gunah",
        "ayah_refs": ["39:53", "6:164", "25:70", "4:110"],
        "hadith_refs": [{"book": "muslim", "number": 2749}],
    },
    {
        "audience": "understand_islam",
        "category": "Understand Islam Basics",
        "category_ur": "اسلام کو سمجھیں — بنیادی تعارف",
        "question_en": "Does Islam allow questioning and scientific/critical thinking, or discourage doubts?",
        "question_ur": "کیا اسلام میں سوال پوچھنے اور عقلی تحقیق کی اجازت ہے یا صرف آنکھ بند کر کے ماننا ہوتا ہے؟",
        "short_summary": "The Quran uses phrases like 'Do you not reason?' (Afala ta'qilun) over 45 times and honors reflection and seeking knowledge.",
        "answer_en": (
            "Far from discouraging questions, the Quran celebrates inquiry! Over 45 times it challenges listeners: 'Will you not then reason?', 'Do they not reflect?', 'Travel through the land and observe how He began creation' (29:20).\n\n"
            "Even Prophet Abraham (Ibrahim AS) asked Allah to show him how He gives life to the dead so his heart might be at complete peace — and Allah did NOT scold him, He demonstrated it (2:260). Seeking honest answers with humility is itself a path toward faith."
        ),
        "answer_ur": (
            "قرآن سوال اور غور و فکر کو روکتا نہیں بلکہ بار بار دعوت دیتا ہے: 'کیا تم عقل سے کام نہیں لیتے؟'، 'کیا وہ غور نہیں کرتے؟' اور 'زمین میں چل پھر کر دیکھو اللہ نے تخلیق کی ابتدا کیسے کی' (29:20)۔\n\n"
            "حتیٰ کہ حضرت ابراہیم علیہ السلام نے جب اللہ سے قلبی اطمینان کے لیے مردوں کو زندہ کرنے کی کیفیت دیکھنے کا سوال کیا تو اللہ نے ناراض ہونے کے بجائے عملی مشاہدہ کرایا (2:260)۔ سچائی کی نیت سے سوال پوچھنا ایمان کی طرف پہلا قدم ہے۔"
        ),
        "keywords": "questioning doubt reason logic science thinking tafakkur aql sawal",
        "ayah_refs": ["2:260", "29:20", "3:190", "88:17", "21:30"],
        "hadith_refs": [],
    },
    {
        "audience": "non_muslim",
        "category": "Quran & Science",
        "category_ur": "قرآن اور جدید سائنس",
        "question_en": "What does the Quran say about Mountains, Iron, and Ocean Depths?",
        "question_ur": "قرآن پہاڑوں، لوہے اور گہرے سمندروں کے بارے میں کیا بیان کرتا ہے؟",
        "short_summary": "The Quran describes mountains as deep 'pegs' (78:6-7), iron as 'sent down' (57:25), and layered deep-sea internal waves & darkness (24:40).",
        "answer_en": (
            "Three striking natural phenomena mentioned in the Quran match modern Earth & Astrophysics:\n"
            "1) Mountains as Pegs (Awtad): 'Have We not made the earth a resting place, and the mountains as pegs?' (78:6-7). Modern geology proves mountains have deep crustal roots extending far beneath Earth's surface like tent pegs stabilizing lithosphere plates.\n"
            "2) Iron 'Sent Down' (57:25): Iron cannot be fused inside Earth's core or even ordinary stars like our Sun; cosmic iron originated in massive supernova explosions before becoming part of Earth.\n"
            "3) Deep Ocean Darkness & Internal Waves (24:40): Below ~200 meters ocean light vanishes layer after layer, alongside internal waves invisible at the surface — something impossible to see without submarines in the 7th century."
        ),
        "answer_ur": (
            "قرآن میں زمین اور سمندر سے متعلق تین حیرت انگیز اشارے جدید سائنس سے ہم آہنگ ہیں:\n"
            "1) پہاڑ میخوں (Pegs) کی طرح (78:6-7): جدید ارضیات نے ثابت کیا ہے کہ پہاڑ صرف اوپر ابھرے ہوئے نہیں بلکہ خیمے کی میخ کی طرح زمین کے اندر ان کی گہری جڑیں ہیں جو زمینی تہوں کو مستحکم رکھتی ہیں۔\n"
            "2) لوہے کا اتارا جانا (57:25): فلکی طبیعیات بتاتی ہے کہ لوہا زمین یا ہمارے سورج میں نہیں بن سکتا بلکہ عظیم ستاروں (Supernova) کے دھماکوں سے خلا میں بن کر زمین کا حصہ بنا۔\n"
            "3) گہرے سمندر کے اندھیرے اور اندرونی لہریں (24:40): سمندر کی گہرائی میں تہہ در تہہ اندھیرا اور اندرونی موجیں ساتویں صدی میں آبدوز کے بغیر دیکھی نہیں جا سکتی تھیں۔"
        ),
        "keywords": "mountains pegs pahad iron loha deep sea ocean darkness waves geology",
        "ayah_refs": ["78:6", "78:7", "57:25", "24:40", "16:15"],
        "hadith_refs": [],
    },
    {
        "audience": "non_muslim",
        "category": "Quran & Science",
        "category_ur": "قرآن اور جدید سائنس",
        "question_en": "Does Islam conflict with Evolution? How does Islam view human creation?",
        "question_ur": "کیا اسلام ارتقاء (Evolution) کے نظریے سے ٹکراتا ہے؟ انسانی تخلیق پر اسلامی نقطہ نظر کیا ہے؟",
        "short_summary": "Allah created Adam (AS) uniquely as the first moral, self-aware human; biological adaptation/variation within creation is part of Allah's design.",
        "answer_en": (
            "Islamic scholars distinguish carefully between observable biological variation/adaptation in living species and philosophical materialism ('blind unguided chance created everything').\n\n"
            "Muslims believe: (1) Nothing in biology occurs outside Allah's knowledge, design, and laws of nature (71:14: 'He created you in stages'); (2) Life originated from water (21:30: 'And We made from water every living thing'); and (3) Prophet Adam (peace be upon him) and his spouse were specially honored by Allah with a spiritual soul and moral intellect as the first human parents (15:29, 4:1)."
        ),
        "answer_ur": (
            "اسلامی علماء سائنسی مشاہدے (جانداروں میں تبدیلی اور ماحولیاتی موافقت) اور الحادی فلسفے (کہ کائنات بغیر خالق کے محض اتفاق سے بن گئی) میں فرق کرتے ہیں۔\n\n"
            "مسلمانوں کا عقیدہ ہے: (1) کائنات میں کوئی حیاتیاتی قانون اللہ کے علم و قدرت سے باہر نہیں (71:14: 'اس نے تمہیں مختلف مراحل میں پیدا کیا')؛ (2) ہر جاندار کی تخلیق پانی سے ہوئی (21:30)؛ (3) حضرت آدم علیہ السلام کو اللہ نے خاص تکریم، روح اور اخلاقی شعور عطا کر کے پہلا انسان بنایا (15:29، 4:1)۔"
        ),
        "keywords": "evolution darwin creation human adam water living thing 21:30",
        "ayah_refs": ["21:30", "15:29", "4:1", "71:14", "32:7"],
        "hadith_refs": [],
    },
    {
        "audience": "non_muslim",
        "category": "Comparative Religion",
        "category_ur": "مذاہب کا تقابلی مطالعہ",
        "question_en": "Why does Islam have different sects like Sunni and Shia? Which one is real Islam?",
        "question_ur": "اسلام میں سنی، شیعہ یا مختلف مسالک کیوں ہیں؟ اصل اسلام کون سا ہے؟",
        "short_summary": "The Quran forbids dividing into hostile sects (3:103, 6:159); all Muslims share One Quran, One Prophet ﷺ, One Kaaba, and 5 Pillars.",
        "answer_en": (
            "First, notice what unites Muslims globally: the exact same Arabic Quran without a single differing word, the same 5 daily prayers facing the same Kaaba, the same Ramadan fast, the same Prophet Muhammad ﷺ, and the same 5 Pillars.\n\n"
            "Historical political succession disputes and scholarly legal differences (Fiqh schools like Hanafi, Shafi'i, Maliki, Hanbali) turned over centuries into labels, even though the Quran strongly warns: 'Hold firmly to the rope of Allah all together and do not become divided' (3:103). Real Islam is following the clear Quran and authentic verified Sunnah of the Prophet ﷺ with humility and brotherhood."
        ),
        "answer_ur": (
            "سب سے پہلے یہ دیکھیں کہ پوری دنیا کے مسلمان ایک ہی عربی قرآن (بغیر کسی لفظی اختلاف کے)، ایک ہی قبلہ، پانچ نمازوں، رمضان کے روزوں اور حضرت محمد ﷺ کی نبوت پر متفق ہیں۔\n\n"
            "تاریخی و سیاسی اختلافات اور فقہی آراء (حنفی، شافعی، مالکی، حنبلی وغیرہ) بعد میں فرقہ بندی میں بدل گئیں، حالانکہ قرآن واضح حکم دیتا ہے: 'اللہ کی رسی کو سب مل کر مضبوطی سے تھام لو اور آپس میں فرقوں میں نہ بٹو' (3:103)۔ اصل اسلام قرآن اور نبی ﷺ کی مستند سنت پر عمل کرنا ہے۔"
        ),
        "keywords": "sects sunni shia wahabi deobandi barelvi firqa differences real islam",
        "ayah_refs": ["3:103", "6:159", "21:92"],
        "hadith_refs": [],
    },
    {
        "audience": "non_muslim",
        "category": "Women in Islam",
        "category_ur": "اسلام میں عورت کا مقام",
        "question_en": "Why does the Quran mention 'discipline' or guardianship in 4:34? Does Islam permit domestic abuse?",
        "question_ur": "قرآن کی آیت 4:34 کا صحیح مطلب کیا ہے؟ کیا اسلام بیوی پر ہاتھ اٹھانے کی اجازت دیتا ہے؟",
        "short_summary": "Prophet Muhammad ﷺ NEVER struck any woman or child (Muslim 2328) and condemned beating wives; 4:34 deals strictly with last-resort marital breakdown (Nushuz) steps.",
        "answer_en": (
            "Domestic abuse is a grave sin in Islam. Allah summarizes marriage in 30:21 as 'tranquility, affection, and mercy (Mawaddah wa Rahmah)', and Prophet Muhammad ﷺ declared: 'The best of you are those who are best to their wives' (Tirmidhi 1162). Aisha (RA) testified: 'The Messenger of Allah never struck a servant or a woman' (Sahih Muslim 2328).\n\n"
            "In Surah An-Nisa 4:34, the Quran addresses serious marital breakdown (Nushuz — persistent infidelity/abandonment) with sequential steps: (1) calm advice, (2) sleeping separately to cool down, and (3) a symbolic gesture ('daraba' — which classical scholars like Ibn Abbas explained as nothing harsher than a miswak/toothstick, leaving zero mark/pain — OR as 'separate/part away' since Arabic 'daraba' carries both meanings) before bringing arbitrators (4:35). Causing physical harm violates the Prophet's clear prohibition and gives the wife immediate grounds for divorce."
        ),
        "answer_ur": (
            "اسلام میں گھریلو تشدد سخت گناہ اور ظلم ہے۔ قرآن نکاح کی بنیاد سکون، محبت اور رحمت (30:21) پر رکھتا ہے اور نبی ﷺ نے فرمایا: 'تم میں سب سے بہتر وہ ہے جو اپنی بیویوں کے ساتھ سب سے اچھا سلوک کرے' (ترمذی 1162)۔ حضرت عائشہ ؓ گواہی دیتی ہیں کہ رسول اللہ ﷺ نے کبھی کسی عورت یا خادم پر ہاتھ نہیں اٹھایا (صحیح مسلم 2328)۔\n\n"
            "سورۃ النساء (4:34) میں سنگین عائلی بگاڑ اور سرکشی کی صورت میں پہلے نصیحت، پھر بستر الگ کرنے اور آخری علامتی تنبیہ (جس کی تفسیر حضرت ابن عباس ؓ نے محض مسواک جیسی علامتی چیز سے کی جس سے کوئی تکلیف یا نشان نہ ہو) اور پھر ثالثی (4:35) کا حکم دیا گیا ہے۔ بیوی کو مار پیٹ کر تکلیف دینا شریعت میں حرام اور طلاق/خلع کا جواز ہے۔"
        ),
        "keywords": "4:34 wife beating domestic violence husband guard qawwamun",
        "ayah_refs": ["30:21", "4:19", "4:34", "4:35", "2:228"],
        "hadith_refs": [{"book": "muslim", "number": 2328}, {"book": "tirmidhi", "number": 1162}],
    },
    {
        "audience": "understand_islam",
        "category": "Understand Islam Basics",
        "category_ur": "اسلام کو سمجھیں — بنیادی تعارف",
        "question_en": "Does Islam require special diets? What does 'Halal' actually mean?",
        "question_ur": "حلال کسے کہتے ہیں اور اسلام میں کھانے پینے کے کیا اصول ہیں؟",
        "short_summary": "Halal means pure, lawful, and ethical; humane Zabiha slaughtering minimizes animal distress and drains blood cleanly.",
        "answer_en": (
            "The word 'Halal' simply means 'lawful, pure, and permissible' (opposite of Haram = unlawful). In fact, almost all fruits, vegetables, grains, dairy, and seafood are naturally Halal! Only a handful of harmful items are forbidden: pork, carrion (already-dead animals), flowing blood, intoxicants, and animals dedicated to idols.\n\n"
            "For meat (Zabiha), Islam mandates compassionate animal welfare BEFORE and DURING slaughter: give water, do not sharpen the knife in front of the animal, do not slaughter one animal in view of another, invoke God's Name in gratitude, and make one swift painless cut so blood drains completely (keeping meat cleaner and hygienic)."
        ),
        "answer_ur": (
            "لفظ 'حلال' کا مطلب 'جائز اور پاکیزہ' ہے۔ تمام پھل، سبزیاں، اناج، دودھ اور سمندری مچھلی وغیرہ اصلاً حلال ہیں۔ صرف چند نقصان دہ چیزیں حرام ہیں: مردار، بہتا خون، سور، نشہ آور چیزیں اور غیر اللہ کے نام پر ذبح کیا گیا جانور۔\n\n"
            "ذبیحہ میں اسلام جانور پر رحم کی سخت تاکید کرتا ہے: جانور کو پانی پلایا جائے، اس کے سامنے چھری تیز نہ کی جائے، ایک جانور کے سامنے دوسرا ذبح نہ ہو، اللہ کا نام لے کر تیز دھار سے جلد رگ کاٹی جائے تاکہ پورا خون نکل جائے اور گوشت صحت بخش رہے۔"
        ),
        "keywords": "halal zabiha food meat diet vegetables",
        "ayah_refs": ["2:168", "5:3", "5:88", "6:145"],
        "hadith_refs": [{"book": "muslim", "number": 1955}],
    },
    {
        "audience": "understand_islam",
        "category": "Understand Islam Basics",
        "category_ur": "اسلام کو سمجھیں — بنیادی تعارف",
        "question_en": "What is Zakat and Charity (Sadaqah) in Islam? How does Islam solve poverty?",
        "question_ur": "زکوٰۃ اور صدقہ کیا ہے؟ اسلام غربت کے خاتمے کا کیا نظام دیتا ہے؟",
        "short_summary": "Zakat is a mandatory 2.5% annual wealth right owed to the poor (9:60), plus Interest (Riba) is banned to prevent debt slavery.",
        "answer_en": (
            "Islam attacks poverty systematically through three pillars:\n"
            "1. Zakat (Mandatory 2.5% Annual Wealth Tax on savings, gold/silver, and trade inventory above threshold): Notice it taxes stagnant WEALTH, not just income — motivating investment and circulating money directly to the 8 eligible categories (9:60: poor, needy, debtors, travelers, etc.).\n"
            "2. Ban on Interest/Usury (Riba, 2:275-279): Prevents predatory debt traps where the rich grow richer off the desperate poor.\n"
            "3. Voluntary Charity (Sadaqah & Waqf): Public endowments historically funded free hospitals, universities, soup kitchens, and wells across Muslim societies."
        ),
        "answer_ur": (
            "اسلام غربت کے خاتمے کے لیے تین مضبوط ستون قائم کرتا ہے:\n"
            "1) زکوٰۃ: صاحبِ نصاب افراد کے جمع شدہ مال (نقدی، سونا، چاندی، مالِ تجارت) پر سالانہ 2.5 فیصد فرض ہے جو قرآن (9:60) کے مطابق 8 مصارف بشمول غریبوں، مسکینوں، قرض داروں اور مسافروں تک پہنچتا ہے۔\n"
            "2) سود (Riba) کی حرمت (2:275-279): تاکہ غریب قرض کے جال میں نہ پھنسے اور دولت چند ہاتھوں میں سمٹ کر نہ رہ جائے۔\n"
            "3) صدقہ و وقف: جس کے ذریعے صدیوں تک مفت شفا خانے، مدارس اور مسافر خانے چلتے رہے۔"
        ),
        "keywords": "zakat charity sadaqah poverty poor rich economy riba interest",
        "ayah_refs": ["9:60", "2:275", "2:279", "51:19", "2:261"],
        "hadith_refs": [{"book": "bukhari", "number": 1395}],
    },
    {
        "audience": "understand_islam",
        "category": "Understand Islam Basics",
        "category_ur": "اسلام کو سمجھیں — بنیادی تعارف",
        "question_en": "Can a non-Muslim read or touch the Quran? Where should a beginner start reading?",
        "question_ur": "کیا کوئی غیر مسلم قرآن پڑھ یا چھو سکتا ہے؟ نئے پڑھنے والے کو کہاں سے شروع کرنا چاہیے؟",
        "short_summary": "Yes! The Quran was revealed as 'Guidance for ALL mankind' (2:185); start with Surah Al-Fatihah (1), Al-Ikhlas (112), Ar-Rahman (55), and Luqman (31).",
        "answer_en": (
            "Yes, absolutely! Allah revealed the Quran as 'a guidance for ALL mankind' (2:185) and directly addresses 'O Mankind!' (Ya ayyuhan-nas) throughout the text. Respectful handling with clean hands is encouraged when reading a translation or Arabic copy, and on phones/apps like Bayan anyone can freely explore every word!\n\n"
            "Best starting chapters for a curious beginner:\n"
            "• Surah Al-Fatihah (1) — The universal prayer (7 verses)\n"
            "• Surah Al-Ikhlas (112) — Who God is in 4 crystal-clear lines\n"
            "• Surah Luqman (31) — Timeless wisdom from a father to his son\n"
            "• Surah Ar-Rahman (55) — Poetic reflection on creation & mercy\n"
            "• Surah Maryam (19) — Story of Mary and Jesus."
        ),
        "answer_ur": (
            "جی ہاں، بالکل! قرآن کا پیغام صرف مسلمانوں کے لیے نہیں بلکہ 'ھدیً للناس' یعنی پوری انسانیت کی ہدایت ہے (2:185)۔ پاک ہاتھوں اور ادب کے ساتھ ترجمہ یا عربی قرآن پڑھنا ہر طالبِ حق کے لیے کھلا ہے، اور بایان جیسی موبائل ایپ پر کوئی بھی آزادانہ مطالعہ کر سکتا ہے۔\n\n"
            "نئے پڑھنے والوں کے لیے بہترین سورتیں:\n"
            "• سورۃ الفاتحہ (1) — مختصر دعا اور قرآن کا خلاصہ\n"
            "• سورۃ الاخلاص (112) — اللہ کا تعارف\n"
            "• سورۃ لقمان (31) — اخلاقی و عملی نصیحتیں\n"
            "• سورۃ الرحمٰن (55) — کائنات اور نعمتوں کا بیان\n"
            "• سورۃ مریم (19) — حضرت مریم و عیسیٰ کا تذکرہ۔"
        ),
        "keywords": "non muslim read touch quran beginner start reading surah",
        "ayah_refs": ["2:185", "1:1", "112:1", "31:12", "55:1"],
        "hadith_refs": [],
    },
]
