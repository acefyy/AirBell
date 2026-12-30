"use client";
import { ButtonLink } from "@/components/base/buttons/button";
import { Chip } from "@/components/base/badges/chip";
import {
  RiAddLine,
  RiLink,
  RiWhatsappLine,
  RiExternalLinkLine,
  RiEditLine,
  RiMegaphoneLine,
} from "@remixicon/react";
import { Textarea } from "@/components/base/textarea/textarea";
import { useState } from "react";
import { applied, outdatedNotice } from "@/lib/engine";
import { Select, SelectItem } from "@/components/base/select/select";
import {
  noticeLanguages,
  noticeTranslations,
  translationLanguage,
  translationLanguages,
  type NoticeLanguage,
  type TranslationLanguage,
} from "@/lib/notice-language";
import { familyDraft } from "@/lib/family-notice";
import { day, type Notice, type Workspace } from "@/lib/model";
import { Button, Field, Modal } from "./ui";
import type { Run } from "./Forms";
export function Notices({
  w,
  run,
  date,
}: {
  w: Workspace;
  run: Run;
  date: string;
}) {
  const [n, set] = useState<Notice>(),
    [copied, copy] = useState(""),
    [language, setLanguage] = useState<NoticeLanguage>("en");
  const current = applied(w);
  const changes = current
    .filter((h) => h.before.date === date)
    .sort((a, b) => a.before.start.localeCompare(b.before.start));
  function addTranslation(draft: Notice, selected: TranslationLanguage) {
    const linked = current
      .filter((h) => draft.decisions?.includes(h.id))
      .sort((a, b) => a.before.start.localeCompare(b.before.start));
    set({
      ...draft,
      translations: {
        ...noticeTranslations(draft),
        [selected]: familyDraft(
          linked,
          linked[0]?.before.date ?? date,
          w.demo,
          selected,
        ),
      },
    });
    setLanguage(selected);
  }

  function edit(draft: Notice) {
    setLanguage("en");
    set({ ...draft, urdu: undefined, translations: noticeTranslations(draft) });
  }

  function create() {
    edit({
      decisions: changes.map((h) => h.id),
      ...familyDraft(changes, date, w.demo),
      date,
      school: w.school.name,
      demo: w.demo,
      id: crypto.randomUUID(),
      published: false,
    });
  }
  const translations = n ? noticeTranslations(n) : {};
  const translated = language === "en" ? undefined : translations[language];
  const draftMessage = translated ?? n;
  const availableLanguages = translationLanguages.filter(
    (lang) => translations[lang],
  );

  return (
    <>
      <div className="row spread wrap">
        <p>
          {changes.length} approved{" "}
          {changes.length === 1 ? "change" : "changes"} for{" "}
          {day(date).toFormat("cccc, d LLL yyyy")}
        </p>
        <Button
          leadingIcon={RiAddLine}
          disabled={!changes.length}
          variant="primary"
          onClick={create}
        >
          Create notice
        </Button>
      </div>
      {!changes.length && (
        <section className="panel items-center text-center">
          <RiMegaphoneLine
            className="size-8 text-foreground-icon-secondary"
            aria-hidden
          />
          <h2>No changes for this day</h2>
          <p>Approve a change in Review first.</p>
        </section>
      )}
      {w.notices.length > 0 && <h2>All notices</h2>}
      {w.notices.map((v) => {
        const outdated = outdatedNotice(v, current);
        const link = location.origin + "/notice/" + v.id;
        const languages = translationLanguages.filter(
          (lang) => noticeTranslations(v)[lang],
        );
        return (
          <section className="panel" key={v.id}>
            <div className="row">
              <Chip color={v.published ? "lime" : "neutral"}>
                {v.published ? "Published" : "Draft"}
              </Chip>
              <small>{v.date}</small>
              {languages.length > 0 && (
                <Chip color="blue">{languages.length + 1} languages</Chip>
              )}
            </div>
            <h2>{v.title}</h2>
            {outdated && (
              <p className="error">
                The schedule has changed.{" "}
                {v.published
                  ? "This link is still public. Unpublish it before sharing an updated notice."
                  : "Create a fresh draft from the current schedule."}
              </p>
            )}
            <details>
              <summary className="cursor-pointer text-body-2-medium text-text-secondary">
                Read message
              </summary>
              <p className="mt-2 whitespace-pre-wrap wrap-anywhere">{v.body}</p>
            </details>
            <div className="flex flex-wrap items-center gap-2 border-t border-separator-border pt-4">
              {v.published ? (
                <>
                  <ButtonLink
                    variant="secondary"
                    trailingIcon={RiExternalLinkLine}
                    target="_blank"
                    rel="noopener noreferrer"
                    href={link}
                  >
                    View notice
                  </ButtonLink>
                  {!outdated && languages.length > 0 && (
                    <details>
                      <summary className="cursor-pointer text-body-2-medium text-text-secondary">
                        Language links
                      </summary>
                      <div className="row wrap pt-2">
                        {languages.map((lang) => (
                          <ButtonLink
                            variant="secondary"
                            size="small"
                            key={lang}
                            target="_blank"
                            rel="noopener"
                            lang={lang}
                            dir={noticeLanguages[lang].dir}
                            href={link + "?lang=" + lang}
                          >
                            {noticeLanguages[lang].native}
                          </ButtonLink>
                        ))}
                      </div>
                    </details>
                  )}
                  {!outdated && (
                    <>
                      <Button
                        leadingIcon={RiLink}
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(link);
                            copy(v.id);
                          } catch {
                            prompt("Copy public link", link);
                          }
                        }}
                      >
                        {copied === v.id ? "Copied" : "Copy link"}
                      </Button>
                      <ButtonLink
                        leadingIcon={RiWhatsappLine}
                        href={"https://wa.me/?text=" + encodeURIComponent(link)}
                        target="_blank"
                        rel="noopener"
                      >
                        WhatsApp
                      </ButtonLink>
                    </>
                  )}
                  <Button
                    variant="ghost"
                    className="text-text-error-primary"
                    onClick={() => run({ op: "withdraw", id: v.id })}
                  >
                    Unpublish
                  </Button>
                </>
              ) : (
                !outdated && (
                  <>
                    <Button leadingIcon={RiEditLine} onClick={() => edit(v)}>
                      Edit draft
                    </Button>
                    <Button
                      variant="primary"
                      onClick={() => {
                        if (
                          confirm(
                            "Publish this text to anyone with the link? Check for private information and outdated changes.",
                          )
                        )
                          void run({ op: "publish", id: v.id });
                      }}
                    >
                      Publish
                    </Button>
                  </>
                )
              )}
            </div>
          </section>
        );
      })}
      {n && draftMessage && (
        <Modal close={() => set(undefined)} title="Parent notice">
          <div className="row wrap bottom">
            <Select
              label="Editing language"
              selectedKey={language}
              onSelectionChange={(key) => {
                if (key === "en") setLanguage("en");
                else {
                  const parsed = translationLanguage.safeParse(key);
                  if (parsed.success) setLanguage(parsed.data);
                }
              }}
            >
              <SelectItem id="en">English</SelectItem>
              {availableLanguages.map((lang) => (
                <SelectItem key={lang} id={lang}>
                  {noticeLanguages[lang].name}
                </SelectItem>
              ))}
            </Select>
            {availableLanguages.length < translationLanguages.length && (
              <Select
                label="Add translation"
                placeholder="Choose a language"
                selectedKey={null}
                onSelectionChange={(key) => {
                  const parsed = translationLanguage.safeParse(key);
                  if (parsed.success) addTranslation(n, parsed.data);
                }}
              >
                {translationLanguages
                  .filter((lang) => !translations[lang])
                  .map((lang) => (
                    <SelectItem key={lang} id={lang}>
                      {noticeLanguages[lang].name}
                    </SelectItem>
                  ))}
              </Select>
            )}
          </div>
          <Field
            label={language === "en" ? "Title" : "Translated title"}
            dir={noticeLanguages[language].dir}
            lang={language}
            maxLength={130}
            value={draftMessage.title}
            onChange={(e) => {
              const title = e.target.value;
              set(
                language === "en"
                  ? { ...n, title }
                  : {
                      ...n,
                      translations: {
                        ...translations,
                        [language]: { ...draftMessage, title },
                      },
                    },
              );
            }}
          />
          <div
            className="noticeMessageEditor"
            dir={noticeLanguages[language].dir}
            lang={language}
          >
            <Textarea
              label={
                language === "en"
                  ? "Public message and parent instructions"
                  : "Translated message"
              }
              rows={7}
              maxLength={5000}
              value={draftMessage.body}
              onChange={(body) => {
                set(
                  language === "en"
                    ? { ...n, body }
                    : {
                        ...n,
                        translations: {
                          ...translations,
                          [language]: { ...draftMessage, body },
                        },
                      },
                );
              }}
            />
          </div>
          {language !== "en" && (
            <Button
              onClick={() => {
                const remaining = { ...translations };
                delete remaining[language];
                set({ ...n, translations: remaining });
                setLanguage("en");
              }}
            >
              Remove translation
            </Button>
          )}
          <p>
            Review each language before publishing. Remove private information
            and check times, names and room labels.
          </p>
          <Button
            variant="primary"
            disabled={
              !n.title.trim() ||
              !n.body.trim() ||
              Object.values(translations).some(
                (message) => !message.title.trim() || !message.body.trim(),
              )
            }
            onClick={async () => {
              if (await run({ op: "draft", ...n })) set(undefined);
            }}
          >
            Save draft
          </Button>
        </Modal>
      )}
    </>
  );
}
