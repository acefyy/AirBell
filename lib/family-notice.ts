import { DateTime } from "luxon";
import { measure, reviewThreshold, source } from "./engine";
import {
  day,
  type Activity,
  type Decision,
  type NoticeForecast,
} from "./model";
import {
  noticeLanguages,
  noticeHeadings,
  type NoticeLanguage,
  type NoticeTranslation,
} from "./notice-language";

const demoRoomsUrdu: Record<string, string> = {
  "Main hall": "مرکزی ہال",
  Gym: "اندرونی کھیل گاہ",
  "Activity room": "سرگرمی کا کمرہ",
};

const templates = {
  en: {
    title: (date: string) => "Outdoor activity update for " + date,
    intro:
      "The school approved these changes after reviewing the air quality forecast.",
    instructions: "Please follow the revised timetable.",
    inside: "Indoors",
    outside: [
      "Light activity outdoors",
      "Moderate activity outdoors",
      "Vigorous activity outdoors",
    ],
  },
  es: {
    title: (date: string) => "Cambios en las actividades del " + date,
    intro:
      "La escuela aprobó estos cambios tras revisar el pronóstico de calidad del aire.",
    instructions: "Por favor, sigan el horario actualizado.",
    inside: "En un espacio interior",
    outside: [
      "Actividad ligera al aire libre",
      "Actividad moderada al aire libre",
      "Actividad intensa al aire libre",
    ],
  },
  fr: {
    title: (date: string) => "Activités scolaires du " + date,
    intro:
      "L’école a approuvé ces modifications après avoir consulté les prévisions de qualité de l’air.",
    instructions: "Merci de suivre le nouvel emploi du temps.",
    inside: "À l’intérieur",
    outside: [
      "Activité légère en plein air",
      "Activité modérée en plein air",
      "Activité intense en plein air",
    ],
  },
  ar: {
    title: (date: string) => "تحديث الأنشطة المدرسية ليوم " + date,
    intro: "وافقت المدرسة على هذه التغييرات بعد مراجعة توقعات جودة الهواء.",
    instructions: "يرجى اتباع الجدول المحدّث.",
    inside: "في مكان مغلق",
    outside: [
      "نشاط خفيف في الهواء الطلق",
      "نشاط متوسط في الهواء الطلق",
      "نشاط مكثف في الهواء الطلق",
    ],
  },
  ur: {
    title: (date: string) => date + " کے لیے اسکول کی سرگرمیوں میں تبدیلی",
    intro:
      "ہوا کے معیار کی پیش گوئی کے مطابق اسکول نے یہ تبدیلیاں منظور کی ہیں۔",
    instructions: "براہ کرم نئے شیڈول پر عمل کریں۔",
    inside: "اندر",
    outside: [
      "باہر ہلکی سرگرمی",
      "باہر درمیانی شدت کی سرگرمی",
      "باہر زیادہ شدت کی سرگرمی",
    ],
  },
} satisfies Record<
  NoticeLanguage,
  {
    title: (date: string) => string;
    intro: string;
    instructions: string;
    inside: string;
    outside: [string, string, string];
  }
>;

const intensityIndex: Record<Activity["intensity"], 0 | 1 | 2> = {
  Light: 0,
  Moderate: 1,
  Vigorous: 2,
};
const timeRange = (a: Activity) => a.start + "–" + a.end;
const isolated = (text: string) => "\u2066" + text + "\u2069";

export function familyDraft(
  changes: Decision[],
  date: string,
  demo: boolean,
  lang: NoticeLanguage = "en",
): NoticeTranslation {
  const settings = noticeLanguages[lang];
  const when = day(date).setLocale(settings.locale).toFormat("d LLL yyyy");
  const t = templates[lang];
  const results = {
    en: {
      cancelled: "Cancelled",
      changed: "Plan changed. Contact the school for details.",
    },
    es: {
      cancelled: "Cancelada",
      changed: "Cambio de plan. Consulte a la escuela.",
    },
    fr: {
      cancelled: "Annulée",
      changed: "Programme modifié. Contactez l’école.",
    },
    ar: {
      cancelled: "تم الإلغاء",
      changed: "تغيّرت الخطة. تواصلوا مع المدرسة للتفاصيل.",
    },
    ur: {
      cancelled: "منسوخ",
      changed: "منصوبہ بدل گیا ہے۔ تفصیلات کے لیے اسکول سے رابطہ کریں۔",
    },
  };
  const lines = changes.flatMap(({ before, after, outcome }) => {
    if (!after) return [];
    const name =
      lang === "ur" && before.nameUrdu ? before.nameUrdu : before.name;
    if (outcome && outcome.status !== "completed")
      return [name + " · " + results[lang][outcome.status]];
    const room =
      demo && lang === "ur"
        ? demoRoomsUrdu[after.room] || after.room
        : after.room;
    const venue = after.outdoor
      ? t.outside[intensityIndex[after.intensity]]
      : t.inside;
    const direction = settings.dir === "rtl";
    const times = timeRange(before) + " → " + timeRange(after);
    return [
      name +
        " · " +
        (direction ? isolated(times) : times) +
        " · " +
        venue +
        (room && !after.outdoor ? " · " + room : ""),
    ];
  });
  const intro =
    lang === "en" && !demo
      ? t.intro.slice(0, -1) + " (" + source(false) + ", US AQI)."
      : t.intro;
  return {
    title: t.title(when),
    body: [
      intro,
      noticeHeadings[lang][0] + "\n" + lines.join("\n"),
      noticeHeadings[lang][1] + "\n" + t.instructions,
    ].join("\n\n"),
  };
}

export function noticeForecast(changes: Decision[]): NoticeForecast[] {
  return [...changes]
    .sort((a, b) => a.before.start.localeCompare(b.before.start))
    .map(({ before, snapshot, policy, at }) => ({
      name: before.name,
      ...(before.nameUrdu ? { nameUrdu: before.nameUrdu } : {}),
      peak: measure(before, policy, snapshot, at).peak,
      threshold: reviewThreshold(before, policy),
      checked:
        DateTime.fromMillis(snapshot.demo ? at : snapshot.at, {
          zone: policy.zone,
        }).toFormat("dd LLL yyyy, HH:mm") +
        " · " +
        policy.zone,
    }));
}
