const aqi = "https://www.airnow.gov/aqi/aqi-basics/";
const particles =
  "https://www.epa.gov/pm-pollution/particulate-matter-pm-basics";
const indoor =
  "https://www.epa.gov/indoor-air-quality-iaq/introduction-indoor-air-quality";
const source = "https://open-meteo.com/en/docs/air-quality-api";
const schools =
  "https://www.airnow.gov/publications/activity-guides/air-quality-and-outdoor-activity-guidance-for-schools/";
const asthma =
  "https://www.cdc.gov/school-health-conditions/chronic/asthma.html";
export const lessons = [
  {
    role: "Students",
    topic: "What you can see",
    claim: "A clear sky proves the air is clean.",
    answer: false,
    reason:
      "Some particles are too small to see. Check the local air quality report with an adult before deciding where to play.",
    url: particles,
    check: "Can tiny particles be present on a clear morning?",
    correct: true,
  },
  {
    role: "Students",
    topic: "Reading the scale",
    claim: "On the US AQI scale, a bigger number means worse air quality.",
    answer: true,
    reason:
      "The US Air Quality Index turns pollution levels into a number. A higher number means more concern. Compare values on the same scale.",
    url: aqi,
    check: "On the same US AQI scale, is 140 better than 80?",
    correct: false,
  },
  {
    role: "Students",
    topic: "A change of venue",
    claim: "Every room has clean air.",
    answer: false,
    reason:
      "Smoke and pollution can also be inside. Ask your teacher which space the school checked for your activity.",
    url: indoor,
    check: "Should staff check the hall before moving PE inside?",
    correct: true,
  },
  {
    role: "Families",
    topic: "Checking a screenshot",
    claim: "A regional model gives an exact reading at the playground.",
    answer: false,
    reason:
      "Check the source, date, location and scale. A model estimates a wider area. A campus monitor can give a different value.",
    url: source,
    check: "Can a school monitor and an area forecast disagree?",
    correct: true,
  },
  {
    role: "Families",
    topic: "Two clubs, one forecast",
    claim: "Two clubs can have different review rules at the same time.",
    answer: true,
    reason:
      "In our example a club with extra precautions uses 75 and another uses 101. At 88 US AQI only the first crosses its review threshold. These are example school rules.",
    url: schools,
    check:
      "At 88 US AQI, have both the 75 and 101 review thresholds been reached?",
    correct: false,
  },
  {
    role: "Families",
    topic: "Sensitive groups",
    claim: "A US AQI of 125 affects everybody equally.",
    answer: false,
    reason:
      "AirNow places 101 through 150 in the category for sensitive groups. A shared forecast cannot tell you how one person will feel. Follow school and individual care instructions.",
    url: aqi,
    check: "Does 110 US AQI fall in the sensitive groups category?",
    correct: true,
  },
  {
    role: "Staff",
    topic: "Keeping activities",
    claim: "Every flagged activity must be cancelled.",
    answer: false,
    reason:
      "Check local orders first. Where allowed, review timing, duration, intensity and the suitability of available rooms. Verify the plan with supervising staff.",
    url: schools,
    check:
      "Where local rules allow, can a school consider changing an activity’s time?",
    correct: true,
  },
  {
    role: "Staff",
    topic: "Forecast gaps",
    claim: "A missing forecast is enough to clear a session.",
    answer: false,
    reason:
      "Missing hours leave the forecast incomplete. Verify the relevant time and location using current local guidance before making a decision.",
    url: source,
    check: "Is an absent reading equivalent to zero US AQI?",
    correct: false,
  },
  {
    role: "Staff",
    topic: "Reports and causes",
    claim:
      "Staff should follow the school response plan when symptoms are reported.",
    answer: true,
    reason:
      "Follow the school’s procedures and applicable individual plans. A school-wide observation cannot establish a diagnosis or identify a trigger.",
    url: asthma,
    check: "Can one report establish that pollution caused a symptom?",
    correct: false,
  },
] as const;

export function lessonScore(role: string, answers: boolean[], after: boolean) {
  const set = lessons.filter((l) => l.role === role);
  return set.filter((l, i) => answers[i] === (after ? l.correct : l.answer))
    .length;
}

const extra = [
  {
    topic: "What AQI covers",
    claim: "The US AQI only measures dust.",
    answer: false,
    reason:
      "The index covers five major pollutants. They include ozone, carbon monoxide and particle pollution.",
    url: aqi,
  },
  {
    topic: "Reading colors",
    claim: "Orange and red mean the same thing on the US AQI scale.",
    answer: false,
    reason:
      "Orange covers 101 to 150, when sensitive groups may be affected. Red covers 151 to 200, when more people may be affected.",
    url: aqi,
  },
  {
    topic: "Room checks",
    claim: "Cleaning products can affect indoor air.",
    answer: true,
    reason:
      "Some products release gases or tiny droplets. A room can have pollution sources even when it looks clean.",
    url: indoor,
  },
  {
    topic: "Fine dust",
    claim: "PM2.5 is wider than a human hair.",
    answer: false,
    reason:
      "A typical hair is about 70 micrometers wide. PM2.5 refers to fine matter generally 2.5 micrometers across or smaller.",
    url: particles,
  },
  {
    topic: "Airborne droplets",
    claim: "Only solid specks count as particle pollution.",
    answer: false,
    reason:
      "Tiny liquid droplets in the air also count. Some are too small to see without a microscope.",
    url: particles,
  },
  {
    topic: "Staff training",
    claim: "Asthma awareness is only useful for the school nurse.",
    answer: false,
    reason:
      "CDC includes staff training and awareness for students and families in school asthma programs. Ask who is responsible for the school response plan.",
    url: asthma,
  },
] as const;

const translations = [
  [
    "نظر آنے والی آلودگی",
    "صاف آسمان کا مطلب ہے کہ ہوا صاف ہے۔",
    "کچھ ذرات اتنے چھوٹے ہوتے ہیں کہ نظر نہیں آتے۔ کھیلنے سے پہلے کسی بڑے کے ساتھ مقامی ہوا کی رپورٹ دیکھیں۔",
    "کیا صاف صبح بھی ہوا میں باریک ذرات ہو سکتے ہیں؟",
  ],
  [
    "ہوا کا معیار",
    "امریکی اے کیو آئی پر زیادہ عدد کا مطلب زیادہ آلودگی ہے۔",
    "امریکی پیمانے پر عدد جتنا زیادہ ہو، صحت کے لیے تشویش اتنی ہی بڑھتی ہے۔ ہمیشہ ایک ہی پیمانے کے اعداد کا موازنہ کریں۔",
    "کیا امریکی پیمانے پر ۱۴۰ کی ہوا ۸۰ سے بہتر ہے؟",
  ],
  [
    "جگہ بدلنا",
    "ہر کمرے کی ہوا صاف ہوتی ہے۔",
    "دھواں اور آلودگی اندر بھی ہو سکتے ہیں۔ استاد سے پوچھیں کہ سرگرمی کے لیے کون سی جگہ جانچی گئی ہے۔",
    "کیا ورزش کو ہال میں منتقل کرنے سے پہلے عملے کو ہال دیکھنا چاہیے؟",
  ],
  [
    "رپورٹ کی جانچ",
    "علاقائی پیش گوئی کھیل کے میدان کی ہوا کی بالکل درست پیمائش بتاتی ہے۔",
    "رپورٹ کا ذریعہ، تاریخ، جگہ اور پیمانہ دیکھیں۔ پیش گوئی پورے علاقے کا اندازہ ہے۔ اسکول میں پیمائش مختلف ہو سکتی ہے۔",
    "کیا اسکول کی پیمائش اور علاقائی پیش گوئی مختلف ہو سکتی ہیں؟",
  ],
  [
    "ایک وقت، دو گروپ",
    "ایک ہی وقت میں دو گروپوں کے لیے جائزے کی حد مختلف ہو سکتی ہے۔",
    "اس مثال میں ایک گروپ کی حد ۷۵ اور دوسرے کی ۱۰۱ ہے۔ ۸۸ پر صرف پہلے گروپ کی حد عبور ہوتی ہے۔ یہ اسکول کے فرضی اصول ہیں۔",
    "کیا ۸۸ پر ۷۵ اور ۱۰۱ دونوں حدیں عبور ہو جاتی ہیں؟",
  ],
  [
    "حساس افراد",
    "امریکی اے کیو آئی ۱۲۵ ہونے پر سب پر ایک جیسا اثر ہوتا ہے۔",
    "۱۰۱ سے ۱۵۰ تک کی سطح حساس افراد کے لیے نقصان دہ ہو سکتی ہے۔ اسکول اور ذاتی نگہداشت کی ہدایات پر عمل کریں۔",
    "کیا امریکی پیمانے پر ۱۱۰ حساس افراد کے زمرے میں آتا ہے؟",
  ],
  [
    "سرگرمیاں جاری رکھنا",
    "جائزے کے لیے نشان زد ہر سرگرمی منسوخ کرنا ضروری ہے۔",
    "پہلے مقامی احکامات دیکھیں۔ اجازت ہو تو وقت، دورانیے، ورزش کی شدت اور دستیاب کمروں کا جائزہ لیں۔",
    "اگر مقامی اجازت ہو تو کیا اسکول سرگرمی کا وقت بدل سکتا ہے؟",
  ],
  [
    "نامکمل معلومات",
    "پیش گوئی دستیاب نہ ہو تو سرگرمی کی منظوری دی جا سکتی ہے۔",
    "کسی گھنٹے کی معلومات نہ ہوں تو پیش گوئی نامکمل ہے۔ فیصلہ کرنے سے پہلے مقامی ہدایات، وقت اور جگہ کی تصدیق کریں۔",
    "کیا معلومات نہ ہونے کا مطلب اے کیو آئی صفر ہے؟",
  ],
  [
    "علامات اور وجوہات",
    "علامات کی اطلاع ملے تو عملے کو اسکول کے طے شدہ طریقے پر عمل کرنا چاہیے۔",
    "اسکول اور انفرادی نگہداشت کے منصوبے پر عمل کریں۔ رپورٹ سے بیماری یا وجہ کی تصدیق نہیں ہوتی۔",
    "کیا ایک رپورٹ سے ثابت ہوتا ہے کہ آلودگی ہی علامت کی وجہ تھی؟",
  ],
  [
    "ہوا کا پیمانہ",
    "امریکی اے کیو آئی صرف دھول کی پیمائش کرتا ہے۔",
    "اس پیمانے میں پانچ اہم آلودہ مادے شامل ہیں، جن میں اوزون، کاربن مونو آکسائیڈ اور ہوا میں موجود ذرات شامل ہیں۔",
  ],
  [
    "رنگوں کا مطلب",
    "امریکی پیمانے پر نارنجی اور سرخ رنگ ایک ہی بات بتاتے ہیں۔",
    "نارنجی رنگ ۱۰۱ سے ۱۵۰ تک حساس افراد کے لیے تشویش دکھاتا ہے۔ سرخ رنگ ۱۵۱ سے ۲۰۰ تک ہے اور زیادہ لوگ متاثر ہو سکتے ہیں۔",
  ],
  [
    "کمرے کی ہوا",
    "صفائی کی مصنوعات کمرے کی ہوا پر اثر ڈال سکتی ہیں۔",
    "کچھ مصنوعات سے گیسیں یا باریک قطرے خارج ہوتے ہیں۔ صاف نظر آنے والے کمرے میں بھی آلودگی ہو سکتی ہے۔",
  ],
  [
    "باریک ذرات",
    "پی ایم ۲٫۵ کی چوڑائی انسانی بال سے زیادہ ہوتی ہے۔",
    "عام انسانی بال کی چوڑائی تقریباً ۷۰ مائیکرو میٹر ہے۔ پی ایم ۲٫۵ عموماً ڈھائی مائیکرو میٹر یا اس سے چھوٹے ذرات ہوتے ہیں۔",
  ],
  [
    "ہوا میں قطرے",
    "صرف ٹھوس ذرات ہی ہوا کی آلودگی میں شمار ہوتے ہیں۔",
    "ہوا میں مائع کے باریک قطرے بھی شمار ہوتے ہیں۔ کچھ اتنے چھوٹے ہوتے ہیں کہ صرف خوردبین سے نظر آتے ہیں۔",
  ],
  [
    "عملے کی تربیت",
    "دمے کے بارے میں آگاہی صرف اسکول کی نرس کے لیے ضروری ہے۔",
    "اسکول میں دمے کے پروگرام میں عملے کی تربیت اور طلبہ اور گھر والوں کی آگاہی بھی شامل ہے۔ پوچھیں کہ اسکول میں کارروائی کی ذمہ داری کس کی ہے۔",
  ],
] as const;

const ids = [
  "clear-sky",
  "scale",
  "rooms",
  "playground",
  "clubs",
  "sensitive-groups",
  "activity",
  "gaps",
  "reports",
  "pollutants",
  "colors",
  "cleaning",
  "fine-dust",
  "droplets",
  "training",
];
export function learningCards(urdu: boolean) {
  return [...lessons, ...extra].map((lesson, i) => {
    const [topic, claim, reason, check] = translations[i];
    return {
      ...lesson,
      id: ids[i],
      topic: urdu ? topic : lesson.topic,
      claim: urdu ? claim : lesson.claim,
      reason: urdu ? reason : lesson.reason,
      check: urdu ? check : "check" in lesson ? lesson.check : undefined,
    };
  });
}
export function courseItems(role: string, urdu: boolean) {
  return learningCards(urdu)
    .filter((item) => "role" in item && item.role === role)
    .map((item) => ({ ...item, correct: "correct" in item && item.correct }));
}

export function classScores(role: string, size: number, votes: number[]) {
  const items = lessons.filter((l) => l.role === role);
  if (
    !Number.isInteger(size) ||
    size < 1 ||
    size > 1000 ||
    items.length !== 3 ||
    votes.length !== 6 ||
    votes.some((v) => !Number.isInteger(v) || v < 0 || v > size)
  )
    throw Error("Invalid class votes");
  const scores = votes.map((v, i) =>
    (i < 3 ? items[i].answer : items[i - 3].correct) ? v : size - v,
  );
  const before = scores.slice(0, 3).reduce((a, b) => a + b, 0);
  const after = scores.slice(3).reduce((a, b) => a + b, 0);
  return {
    before,
    after,
    total: 3 * size,
    change: Math.round(((after - before) * 1000) / (3 * size)) / 10,
  };
}
