"use client";

import { useState } from "react";
import { RiExternalLinkLine, RiPrinterLine } from "@remixicon/react";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/base/segmented-control/segmented-control";
import { DirectionProvider } from "@/components/foundations/direction/direction";
import type { Notice } from "@/lib/model";
import {
  noticeLanguage,
  noticeLanguages,
  noticeTranslations,
  translationLanguages,
  type NoticeLanguage,
} from "@/lib/notice-language";
import { Brand, Button } from "./ui";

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

export function PublicNotice({
  n,
  outdated = false,
  language = "en",
}: {
  n: Notice;
  outdated?: boolean;
  language?: NoticeLanguage;
}) {
  const [selected, select] = useState(language);
  const translations = noticeTranslations(n);
  const available = translationLanguages.filter((lang) => translations[lang]);
  const lang = selected !== "en" && translations[selected] ? selected : "en";
  const message = lang === "en" ? n : translations[lang]!;
  const t = copy[lang];
  const settings = noticeLanguages[lang];
  return (
    <main className="paper familyNotice">
      <div className="row spread wrap">
        <Brand />
        {available.length > 0 && (
          <SegmentedControl
            className="print:hidden max-w-full flex-wrap"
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
              <SegmentedControlItem id={code} key={code} lang={code}>
                {noticeLanguages[code].native}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        )}
      </div>
      <DirectionProvider locale={settings.locale}>
        <div className="familyNoticeContent" lang={lang} dir={settings.dir}>
          <small>
            {n.demo && <>{t.demo} · </>}
            <bdi>{n.school}</bdi> · <bdi dir="ltr">{n.date}</bdi>
          </small>
          {outdated && (
            <p role="alert" className="error">
              {t.stale}
            </p>
          )}
          <h1>{message.title}</h1>
          <p className="whitespace-pre-wrap">{message.body}</p>
          <section
            className="familyExplanation"
            aria-labelledby="family-explanation"
          >
            <h2 id="family-explanation">{t.heading}</h2>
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
                      <dd>
                        {n.demo ? t.checkedDemo : t.checked} ·{" "}
                        <bdi>{f.checked}</bdi>
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            ) : null}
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
          </section>
          <Button
            className="print:hidden"
            leadingIcon={RiPrinterLine}
            onClick={() => window.print()}
          >
            {t.print}
          </Button>
        </div>
      </DirectionProvider>
    </main>
  );
}
