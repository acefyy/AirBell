"use client";

import { useState } from "react";
import {
  RiExternalLinkLine,
  RiInformationLine,
  RiPrinterLine,
} from "@remixicon/react";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/base/segmented-control/segmented-control";
import { DirectionProvider } from "@/components/foundations/direction/direction";
import type { Notice } from "@/lib/model";
import { Brand, Button } from "./ui";

const copy = {
  en: {
    demo: "Fictional school demo",
    stale:
      "This notice may be outdated. Contact your school for the current timetable.",
    heading: "Why did the plan change?",
    forecast: "Forecast used by the school",
    source: "Open-Meteo / CAMS",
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
        "Follow instructions from your school and local authorities. In Punjab, check the official advisory.",
        "Punjab air quality advisory",
      ],
    ],
  },
  ur: {
    demo: "فرضی اسکول کی مثال",
    stale:
      "یہ اطلاع پرانی ہو سکتی ہے۔ موجودہ شیڈول کے لیے اپنے اسکول سے رابطہ کریں۔",
    heading: "شیڈول کیوں بدلا؟",
    forecast: "اسکول کی استعمال کردہ پیش گوئی",
    source: "Open-Meteo / CAMS",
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
        "اپنے اسکول اور مقامی حکام کی ہدایات پر عمل کریں۔ پنجاب میں سرکاری ہدایات یہاں دستیاب ہیں۔",
        "پنجاب میں ہوا کے معیار کی ہدایات",
      ],
    ],
  },
} as const;
const resources = [
  "https://www.airnow.gov/aqi/aqi-basics/using-air-quality-index/",
  "https://www.airnow.gov/publications/activity-guides/air-quality-and-outdoor-activity-guidance-for-schools/",
  "https://aqi.punjab.gov.pk/health-advisory",
];

export function PublicNotice({
  n,
  outdated = false,
  language = "en",
}: {
  n: Notice;
  outdated?: boolean;
  language?: "en" | "ur";
}) {
  const [selected, select] = useState(language);
  const lang = n.urdu && selected === "ur" ? "ur" : "en";
  const message = lang === "ur" ? n.urdu! : n;
  const t = copy[lang];
  const rtl = lang === "ur";
  return (
    <main className="paper familyNotice">
      <div className="row spread wrap">
        <Brand />
        {n.urdu && (
          <SegmentedControl
            className="print:hidden"
            aria-label="Notice language"
            selectedKeys={[lang]}
            onSelectionChange={(keys) => {
              const next = keys.has("ur") ? "ur" : "en";
              const url = new URL(location.href);
              if (next === "ur") url.searchParams.set("lang", "ur");
              else url.searchParams.delete("lang");
              history.replaceState(null, "", url);
              select(next);
            }}
          >
            <SegmentedControlItem id="en" lang="en">
              English
            </SegmentedControlItem>
            <SegmentedControlItem id="ur" lang="ur">
              اردو
            </SegmentedControlItem>
          </SegmentedControl>
        )}
      </div>
      <DirectionProvider locale={rtl ? "ur-PK" : "en-US"}>
        <div
          className="familyNoticeContent"
          lang={lang}
          dir={rtl ? "rtl" : "ltr"}
        >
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
                  <bdi>{n.demo ? t.fictional : t.source}</bdi>
                </small>
                <dl>
                  {n.forecast.map((f, i) => (
                    <div key={i}>
                      <dt>
                        <bdi>{rtl ? f.nameUrdu || f.name : f.name}</bdi>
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
