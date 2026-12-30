"use client";

import { useState } from "react";
import Image from "next/image";
import {
  RiArrowRightLine,
  RiMapPinLine,
  RiTimeLine,
  RiSchoolLine,
  RiExternalLinkLine,
  RiPrinterLine,
  RiAddLine,
  RiWindyLine,
} from "@remixicon/react";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/base/segmented-control/segmented-control";
import { DirectionProvider } from "@/components/foundations/direction/direction";
import type { Notice } from "@/lib/model";
import {
  noticeHeadings,
  noticeLanguage,
  noticeLanguages,
  noticeTranslations,
  translationLanguages,
  type NoticeLanguage,
} from "@/lib/notice-language";
import { Brand, Button } from "@/components/ui";
import { FlightLink } from "@/components/PageFlight";
import { Glide, Underline } from "@/components/Paper";
import { NoticeMessage } from "@/components/NoticeMessage";
import { day } from "@/lib/model";
import "@fontsource-variable/manrope";
import "@fontsource/instrument-serif/latin-400-italic.css";

const copy = {
  en: {
    demo: "Fictional school demo",
    stale:
      "This notice may be outdated. Contact your school for the current timetable.",
    heading: "Why did the plan change?",
    forecast: "Forecast used by the school",
    fictional: "Fictional forecast",
    peak: "Forecast peak in the original slot",
    threshold: "Activity review threshold",
    checked: "Forecast retrieved",
    checkedDemo: "Decision time",
    unknown: "Unknown",
    print: "Print or save PDF",
    printShort: "Print / PDF",
    previous: "Previous time",
    revised: "New time",
    tryDemo: "Try the respiratory demo",
    cards: [
      [
        "What does the forecast tell us?",
        "AirBell uses an area forecast. A reading from a monitor on school grounds may differ.",
        "How to read AQI",
      ],
      [
        "What about indoor play?",
        "Air can be polluted indoors too. Staff should check indoor conditions before moving an activity.",
        "School activity guidance",
      ],
      [
        "Where can I check local instructions?",
        "Follow your school’s instructions and check the air quality advisory from your local authorities.",
        "WHO guidance on air pollution",
      ],
    ],
  },
  es: {
    demo: "Escuela ficticia",
    stale:
      "Este aviso puede estar desactualizado. Consulta a tu escuela para conocer el horario vigente.",
    heading: "¿Por qué cambió el horario?",
    forecast: "Pronóstico consultado por la escuela",
    fictional: "Pronóstico ficticio",
    peak: "Máximo previsto en el horario original",
    threshold: "Umbral de revisión de la actividad",
    checked: "Hora de consulta del pronóstico",
    checkedDemo: "Hora de la decisión",
    unknown: "Sin datos",
    print: "Imprimir o guardar como PDF",
    printShort: "Imprimir / PDF",
    previous: "Horario anterior",
    revised: "Nuevo horario",
    tryDemo: "Probar la demo de prevención respiratoria",
    cards: [
      [
        "¿Qué indica el pronóstico?",
        "AirBell usa un pronóstico para toda la zona. Las mediciones en la escuela pueden ser diferentes.",
        "Cómo interpretar el índice",
      ],
      [
        "¿Y las actividades en interiores?",
        "El aire interior también puede estar contaminado. El personal debe comprobar las condiciones antes de trasladar una actividad.",
        "Guía para las actividades escolares",
      ],
      [
        "¿Dónde encuentro las indicaciones locales?",
        "Sigue las instrucciones de tu escuela y consulta los avisos de calidad del aire de las autoridades locales.",
        "Orientaciones de la OMS sobre la contaminación del aire",
      ],
    ],
  },
  fr: {
    demo: "École fictive",
    stale:
      "Cet avis peut être périmé. Contactez votre école pour connaître l’horaire en vigueur.",
    heading: "Pourquoi l’horaire a-t-il changé ?",
    forecast: "Prévisions consultées par l’école",
    fictional: "Prévisions fictives",
    peak: "Pic prévu au créneau initial",
    threshold: "Seuil de révision de l’activité",
    checked: "Heure de consultation des prévisions",
    checkedDemo: "Heure de la décision",
    unknown: "Données indisponibles",
    print: "Imprimer ou enregistrer en PDF",
    printShort: "Imprimer / PDF",
    previous: "Ancien horaire",
    revised: "Nouvel horaire",
    tryDemo: "Essayer la démo de prévention respiratoire",
    cards: [
      [
        "Que disent les prévisions ?",
        "AirBell utilise les prévisions pour toute la zone. Un capteur dans l’école peut donner une mesure différente.",
        "Comprendre l’indice",
      ],
      [
        "Et les activités à l’intérieur ?",
        "L’air intérieur peut aussi être pollué. Le personnel doit vérifier les conditions avant de déplacer une activité.",
        "Guide des activités scolaires",
      ],
      [
        "Où trouver les consignes locales ?",
        "Suivez les consignes de votre école et consultez les avis sur la qualité de l’air des autorités locales.",
        "Conseils de l’OMS sur la pollution de l’air",
      ],
    ],
  },
  ar: {
    demo: "مدرسة افتراضية",
    stale:
      "قد تكون هذه النشرة قديمة. تواصل مع المدرسة للحصول على الجدول الحالي.",
    heading: "لماذا تغيّر الجدول؟",
    forecast: "التوقعات التي راجعتها المدرسة",
    fictional: "توقعات افتراضية",
    peak: "أعلى قيمة متوقعة في الموعد الأصلي",
    threshold: "حد مراجعة النشاط",
    checked: "وقت الحصول على التوقعات",
    checkedDemo: "وقت اتخاذ القرار",
    unknown: "لا توجد بيانات",
    print: "طباعة أو حفظ ملف PDF",
    printShort: "طباعة / PDF",
    previous: "الموعد السابق",
    revised: "الموعد الجديد",
    tryDemo: "جرّب العرض التوضيحي للوقاية التنفسية",
    cards: [
      [
        "ماذا تخبرنا التوقعات؟",
        "يستخدم AirBell توقعات للمنطقة. قد تختلف عنها القراءات من أجهزة القياس في المدرسة.",
        "فهم مؤشر جودة الهواء",
      ],
      [
        "ماذا عن الأنشطة في الأماكن المغلقة؟",
        "قد يكون الهواء الداخلي ملوثاً أيضاً. على العاملين في المدرسة التحقق من الظروف قبل نقل أي نشاط.",
        "إرشادات الأنشطة المدرسية",
      ],
      [
        "أين أجد التعليمات المحلية؟",
        "اتبع تعليمات مدرستك واطّلع على تنبيهات جودة الهواء الصادرة عن السلطات المحلية.",
        "إرشادات منظمة الصحة العالمية بشأن تلوث الهواء",
      ],
    ],
  },
  ur: {
    demo: "فرضی اسکول کی مثال",
    stale:
      "یہ اطلاع پرانی ہو سکتی ہے۔ موجودہ شیڈول کے لیے اپنے اسکول سے رابطہ کریں۔",
    heading: "شیڈول کیوں بدلا؟",
    forecast: "اسکول کی استعمال کردہ پیش گوئی",
    fictional: "فرضی پیش گوئی",
    peak: "پرانے وقت میں متوقع بلند ترین اے کیو آئی",
    threshold: "سرگرمی کے جائزے کی حد",
    checked: "پیش گوئی حاصل کرنے کا وقت",
    checkedDemo: "فیصلے کا وقت",
    unknown: "معلوم نہیں",
    print: "پرنٹ کریں یا پی ڈی ایف محفوظ کریں",
    printShort: "پرنٹ / PDF",
    previous: "پہلا وقت",
    revised: "نیا وقت",
    tryDemo: "سانس کی بیماریوں سے بچاؤ کا ڈیمو دیکھیں",
    cards: [
      [
        "پیش گوئی کیا بتاتی ہے؟",
        "ایئر بیل پورے علاقے کی پیش گوئی استعمال کرتا ہے۔ اسکول میں نصب آلے کی پیمائش مختلف ہو سکتی ہے۔",
        "اے کیو آئی کو سمجھیں",
      ],
      [
        "اندر کھیلنے کے بارے میں کیا خیال رکھیں؟",
        "اندر کی ہوا بھی آلودہ ہو سکتی ہے۔ سرگرمی اندر منتقل کرنے سے پہلے عملہ وہاں کی ہوا کی حالت دیکھے۔",
        "اسکول کی سرگرمیوں کی رہنمائی",
      ],
      [
        "مقامی ہدایات کہاں ملیں گی؟",
        "اپنے اسکول کی ہدایات پر عمل کریں اور مقامی حکام کی جانب سے ہوا کے معیار کی معلومات دیکھیں۔",
        "ہوا کی آلودگی پر عالمی ادارۂ صحت کی رہنمائی",
      ],
    ],
  },
} as const;
const resources = [
  "https://www.airnow.gov/aqi/aqi-basics/using-air-quality-index/",
  "https://www.airnow.gov/publications/activity-guides/air-quality-and-outdoor-activity-guidance-for-schools/",
  "https://www.who.int/news-room/questions-and-answers/item/air-pollution-personal-interventions-and-risk-communication",
];

// Only format complete timetable lines. Schools can edit every part of a notice.
const changeLine =
  /^(.+) · \u2066?(\d\d:\d\d–\d\d:\d\d) → (\d\d:\d\d–\d\d:\d\d)\u2069? · (.+)$/u;

const checks = {
  en: [
    "True or false?",
    "True",
    "False",
    "Correct",
    "Try again",
    "An area forecast tells us the exact AQI in the schoolyard.",
    "Indoor air can also be polluted.",
    "A forecast replaces local instructions.",
  ],
  es: [
    "¿Verdadero o falso?",
    "Verdadero",
    "Falso",
    "Correcto",
    "Inténtalo de nuevo",
    "El pronóstico de la zona indica el índice exacto en el patio.",
    "El aire interior también puede estar contaminado.",
    "El pronóstico sustituye las instrucciones locales.",
  ],
  fr: [
    "Vrai ou faux ?",
    "Vrai",
    "Faux",
    "Bonne réponse",
    "Réessayez",
    "La prévision locale donne l’indice exact dans la cour.",
    "L’air intérieur peut aussi être pollué.",
    "La prévision remplace les consignes locales.",
  ],
  ar: [
    "صح أم خطأ؟",
    "صح",
    "خطأ",
    "إجابة صحيحة",
    "حاول مرة أخرى",
    "تحدد توقعات المنطقة مؤشر جودة الهواء بدقة في ساحة المدرسة.",
    "قد يكون الهواء داخل المبنى ملوثًا أيضًا.",
    "تحل التوقعات محل التعليمات المحلية.",
  ],
  ur: [
    "صحیح یا غلط؟",
    "صحیح",
    "غلط",
    "درست جواب",
    "دوبارہ کوشش کریں",
    "علاقے کی پیش گوئی اسکول کے میدان کا بالکل درست ایئر کوالٹی انڈیکس بتاتی ہے۔",
    "عمارت کے اندر کی ہوا بھی آلودہ ہو سکتی ہے۔",
    "پیش گوئی مقامی ہدایات کی جگہ لے سکتی ہے۔",
  ],
} as const;

function AirQuiz({ lang }: { lang: NoticeLanguage }) {
  const [answers, setAnswers] = useState<(boolean | undefined)[]>([]);
  const [title, yes, no, correct, retry, ...questions] = checks[lang];
  const solutions = [false, true, false];
  const score = solutions.filter((a, i) => a === answers[i]).length;
  return (
    <section className="mt-4 rounded-2xl bg-background-secondary-default p-4 print:hidden">
      <div className="flex justify-between gap-2">
        <h3>{title}</h3>
        <bdi dir="ltr" aria-live="polite">
          {score} / 3
        </bdi>
      </div>
      {questions.map((question, i) => {
        const [, body, label] = copy[lang].cards[i];
        return (
          <div
            key={question}
            className="mt-3 border-t border-separator-border pt-3"
            role="group"
            aria-label={question}
          >
            <p className="text-body-medium">{question}</p>
            <div className="my-2 flex flex-wrap gap-2">
              {[true, false].map((value) => (
                <Button
                  key={String(value)}
                  size="small"
                  aria-pressed={answers[i] === value}
                  variant={answers[i] === value ? "primary" : "secondary"}
                  onClick={() =>
                    setAnswers((prev) => {
                      const next = [...prev];
                      next[i] = value;
                      return next;
                    })
                  }
                >
                  {value ? yes : no}
                </Button>
              ))}
            </div>
            <div role="status" className="text-body-2-regular">
              {answers[i] !== undefined && (
                <>
                  <strong>
                    {answers[i] === solutions[i] ? correct : retry} ·{" "}
                  </strong>
                  {body}{" "}
                  <a
                    className="link text-accent-600 underline"
                    href={
                      i === 1
                        ? "https://www.epa.gov/indoor-air-quality-iaq/introduction-indoor-air-quality"
                        : resources[i]
                    }
                  >
                    {i === 1 ? "EPA" : label}
                  </a>
                </>
              )}
            </div>
          </div>
        );
      })}
    </section>
  );
}

function renderChange(line: string, t: (typeof copy)[NoticeLanguage]) {
  const match = changeLine.exec(line);
  if (!match) return line;
  const [, activity, before, after, location] = match;
  const moved = before !== after;
  return (
    <div className="familyChange">
      {moved ? (
        <RiTimeLine className="bg-accent-50 text-accent-600" aria-hidden />
      ) : (
        <RiMapPinLine
          className="bg-status-dot-green-halo text-stock-rise-text"
          aria-hidden
        />
      )}
      <div className="grid justify-items-start gap-1">
        <bdi className="text-headline-semibold">{activity}</bdi>
        <bdi className="text-body-regular text-text-secondary">{location}</bdi>
      </div>
      <div className="familyTimes tabular-nums" dir="ltr">
        {moved && (
          <>
            <span className="sr-only">{t.previous} </span>
            <del className="text-body-regular text-text-secondary">
              {before}
            </del>
            <span className="text-text-tertiary" aria-hidden>
              →
            </span>
            <span className="sr-only">{t.revised} </span>
          </>
        )}
        <strong className="text-headline-semibold">{after}</strong>
      </div>
    </div>
  );
}

export function PublicNotice({
  n,
  outdated = false,
  language = "en",
  sample = false,
}: {
  n: Notice;
  outdated?: boolean;
  language?: NoticeLanguage;
  sample?: boolean;
}) {
  const [selected, select] = useState(language);
  const translations = noticeTranslations(n);
  const available = translationLanguages.filter((lang) => translations[lang]);
  const lang = selected !== "en" && translations[selected] ? selected : "en";
  const message = lang === "en" ? n : translations[lang]!;
  const t = copy[lang];
  const settings = noticeLanguages[lang];
  const date = day(n.date).setLocale(settings.locale);
  const shortDate = date.toFormat("d LLL yyyy");
  const dateIndex = message.title.indexOf(shortDate);
  const lead = message.body.match(/^([^\r\n]{1,200})\r?\n\r?\n([^\r\n]+)\r?\n/);
  const intro = lead?.[2] === noticeHeadings[lang][0] ? lead[1] : "";
  return (
    <main className="familyNotice">
      <div className="familySky print:hidden" aria-hidden>
        <Image src="/schoolyard.png" alt="" fill sizes="100vw" preload />
        <Glide />
      </div>
      <div className="familyToolbar bg-background-primary-default rounded-full">
        <Brand />
        {available.length > 0 && (
          <SegmentedControl
            className="familyLanguages rounded-full max-w-full flex-wrap justify-center print:hidden"
            aria-label="Notice language"
            selectedKeys={[lang]}
            onSelectionChange={(keys) => {
              const next = noticeLanguage([...keys][0]);
              const url = new URL(location.href);
              if (next !== "en") url.searchParams.set("lang", next);
              else url.searchParams.delete("lang");
              history.replaceState(null, "", url);
              select(next);
            }}
          >
            {(["en", ...available] as NoticeLanguage[]).map((code) => (
              <SegmentedControlItem
                id={code}
                key={code}
                lang={code}
                className="rounded-full"
              >
                {noticeLanguages[code].native}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        )}
        <Button
          variant="primary"
          className="familyPrint h-11 rounded-full px-4 print:hidden"
          leadingIcon={RiPrinterLine}
          lang={lang}
          dir={settings.dir}
          aria-label={t.print}
          title={t.print}
          onClick={() => window.print()}
        >
          <span className="hidden sm:inline">{t.print}</span>
          <span className="sm:hidden">{t.printShort}</span>
        </Button>
      </div>
      <DirectionProvider locale={settings.locale}>
        <div className="familyNoticeContent" lang={lang} dir={settings.dir}>
          <header className="familyHero" data-enter="">
            <div className="familySchool text-body-semibold">
              <RiSchoolLine className="size-5" aria-hidden />
              <bdi>{n.school}</bdi>
              {n.demo && (
                <small className="text-caption-1-medium">{t.demo}</small>
              )}
            </div>
            <h1 className="text-display-4-bold sm:text-display-2-bold lg:text-display-1-bold">
              {dateIndex < 0 ? (
                message.title
              ) : (
                <>
                  {message.title.slice(0, dateIndex)}
                  <time dateTime={n.date}>
                    {shortDate}
                    <Underline />
                  </time>
                  {message.title.slice(dateIndex + shortDate.length)}
                </>
              )}
            </h1>
            {dateIndex < 0 && (
              <time className="text-title-3-semibold" dateTime={n.date}>
                {date.toLocaleString({ dateStyle: "long" })}
              </time>
            )}
            {intro && <p className="text-headline-regular">{intro}</p>}
          </header>
          {outdated && (
            <p role="alert" className="error">
              {t.stale}
            </p>
          )}
          <article className="familyMessage rounded-3xl border border-border-button-default bg-background-primary-default">
            <NoticeMessage
              body={message.body.slice(intro.length)}
              language={lang}
              renderChange={(line) => renderChange(line, t)}
            />
            <details className="familyExplanation">
              <summary className="outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring">
                <RiWindyLine className="text-accent-600" aria-hidden />
                <h2 className="text-headline-semibold">{t.heading}</h2>
                <RiAddLine className="ms-auto" aria-hidden />
              </summary>
              <div className="familyEvidence">
                {n.forecast?.length ? (
                  <div className="familyForecast">
                    <h3>{t.forecast}</h3>
                    <small>
                      <bdi>{n.demo ? t.fictional : "Open-Meteo / CAMS"}</bdi>
                    </small>
                    <dl>
                      {n.forecast.map((f, i) => (
                        <div key={i}>
                          <dt>
                            <bdi>
                              {lang === "ur" ? f.nameUrdu || f.name : f.name}
                            </bdi>
                          </dt>
                          <dd>
                            {t.peak} ·{" "}
                            <bdi>
                              {f.peak === null ? t.unknown : f.peak + " US AQI"}
                            </bdi>
                          </dd>
                          <dd>
                            {t.threshold} · <bdi>{f.threshold} US AQI</bdi>
                          </dd>
                          {lang === "en" && f.peak !== null && (
                            <dd>
                              {f.peak >= f.threshold
                                ? "This forecast reached the activity’s review threshold."
                                : "This forecast stayed below the activity’s review threshold."}{" "}
                              {n.forecast?.some(
                                (other) =>
                                  other.peak === f.peak &&
                                  other.threshold !== f.threshold,
                              ) &&
                                "The school applies different review levels to activities at the same AQI."}
                            </dd>
                          )}
                          <dd>
                            {n.demo ? t.checkedDemo : t.checked} ·{" "}
                            <bdi>{f.checked}</bdi>
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ) : null}
                <AirQuiz key={lang} lang={lang} />
                <FlightLink href="/learn" className="link print:hidden">
                  AirBell Learn · English
                </FlightLink>
                <div className="familyResources">
                  {t.cards.map(([title, body, label], i) => (
                    <div key={title}>
                      <h3>{title}</h3>
                      <p>{body}</p>
                      <a href={resources[i]} className="link">
                        {label} <RiExternalLinkLine aria-hidden />
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            </details>
          </article>
          {sample && (
            <FlightLink
              className="familyDemo text-body-medium print:hidden"
              href="/planner?demo=respiratory"
            >
              {t.tryDemo}
              <RiArrowRightLine
                className="size-4 shrink-0 rtl:rotate-180"
                aria-hidden
              />
            </FlightLink>
          )}
        </div>
      </DirectionProvider>
    </main>
  );
}
