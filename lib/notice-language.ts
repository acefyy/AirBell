import { z } from "zod";
import type { Notice } from "./model";

export const noticeLanguages = {
  en: { name: "English", native: "English", dir: "ltr", locale: "en-US" },
  es: { name: "Spanish", native: "Español", dir: "ltr", locale: "es" },
  fr: { name: "French", native: "Français", dir: "ltr", locale: "fr" },
  ar: { name: "Arabic", native: "العربية", dir: "rtl", locale: "ar" },
  ur: { name: "Urdu", native: "اردو", dir: "rtl", locale: "ur-PK" },
} as const;

export const translationLanguage = z.enum(["es", "fr", "ar", "ur"]);
export type TranslationLanguage = z.infer<typeof translationLanguage>;
export type NoticeLanguage = "en" | TranslationLanguage;
export const translationLanguages = translationLanguage.options;

export const noticeTranslationSchema = z.object({
  title: z.string().trim().min(1).max(130),
  body: z.string().trim().min(1).max(5000),
});

export const translationsSchema = z.partialRecord(
  translationLanguage,
  noticeTranslationSchema,
);
export type NoticeTranslation = z.infer<typeof noticeTranslationSchema>;
export type NoticeTranslations = z.infer<typeof translationsSchema>;

export function noticeTranslations(
  n: Pick<Notice, "translations" | "urdu">,
): NoticeTranslations {
  // Published records created before multilingual notices stored Urdu separately.
  return n.translations ?? (n.urdu ? { ur: n.urdu } : {});
}

export function noticeLanguage(value: unknown): NoticeLanguage {
  const lang = translationLanguage.safeParse(value);
  return lang.success ? lang.data : "en";
}

export const noticeHeadings = {
  en: ["What changed?", "What should families do?"],
  es: ["¿Qué cambió?", "¿Qué deben hacer las familias?"],
  fr: ["Quels changements ?", "Que doivent faire les familles ?"],
  ar: ["ما الذي تغير؟", "ما المطلوب من الأسر؟"],
  ur: ["کیا تبدیلی ہوئی؟", "گھر والوں کو کیا کرنا چاہیے؟"],
} satisfies Record<NoticeLanguage, [string, string]>;
