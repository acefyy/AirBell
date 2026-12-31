"use client";
import {
  Table,
  TableHeader,
  TableColumn,
  TableBody,
  TableRow,
  TableCell,
} from "@/components/base/table/table";
import { AlertDialog } from "@/components/base/modal/modal";
import { ButtonLink } from "@/components/base/buttons/button";

import { Chip } from "@/components/base/badges/chip";
import {
  RiAddLine,
  RiLink,
  RiWhatsappLine,
  RiEditLine,
  RiEyeLine,
  RiExternalLinkLine,
  RiMegaphoneLine,
} from "@remixicon/react";
import { Textarea } from "@/components/base/textarea/textarea";
import { useState } from "react";
import { applied, outdatedNotice, noticeOutcomes } from "@/lib/engine";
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
import { NoticeMessage } from "./NoticeMessage";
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
    [preview, setPreview] = useState(false),
    [filter, setFilter] = useState("all"),
    [language, setLanguage] = useState<NoticeLanguage>("en");
  const [confirmation, confirmNotice] = useState<{
    action: "publish" | "update" | "withdraw";
    notice: Notice;
  }>();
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
    setPreview(false);
    set({ ...draft, urdu: undefined, translations: noticeTranslations(draft) });
  }

  function refresh(previous: Notice) {
    const linked = current
      .filter((h) => h.before.date === previous.date)
      .sort((a, b) => a.before.start.localeCompare(b.before.start));
    const translations = Object.fromEntries(
      translationLanguages
        .filter((lang) => noticeTranslations(previous)[lang])
        .map((lang) => [
          lang,
          familyDraft(linked, previous.date, w.demo, lang),
        ]),
    );
    edit({
      ...previous,
      ...familyDraft(linked, previous.date, w.demo),
      translations,
      decisions: linked.map((h) => h.id),
      outcomes: noticeOutcomes(linked),
    });
  }

  function create() {
    edit({
      outcomes: noticeOutcomes(changes),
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

  const needsReview = w.notices.filter((v) => outdatedNotice(v, current));
  const visibleNotices = w.notices.filter(
    (notice) =>
      filter === "all" ||
      (filter === "review"
        ? needsReview.includes(notice)
        : filter === "published"
          ? notice.published
          : !notice.published),
  );

  return (
    <>
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-separator-border bg-accent-50 p-4 sm:p-5">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-background-primary-default text-accent-600">
            <RiMegaphoneLine className="size-5" aria-hidden />
          </span>
          <div>
            <h2 className="text-title-3-semibold">Update families</h2>
            {changes.length > 0 && (
              <p className="text-body-2-regular text-text-secondary">
                {changes.length} approved{" "}
                {changes.length === 1 ? "change" : "changes"} for{" "}
                {day(date).toFormat("cccc, d LLL yyyy")}
              </p>
            )}
            {!changes.length && (
              <p className="text-body-2-regular text-text-secondary">
                No changes for this day. Approve a change in Review first.
              </p>
            )}
          </div>
        </div>
        <Button
          leadingIcon={RiAddLine}
          disabled={!changes.length}
          variant="primary"
          onClick={create}
        >
          Create notice
        </Button>
      </section>
      {w.notices.length > 0 && (
        <section className="panel @container">
          <div className="row spread wrap">
            <h2>Notice history</h2>
            <Select
              aria-label="Notice status"
              selectedKey={filter}
              onSelectionChange={(key) => {
                if (key) setFilter(String(key));
              }}
            >
              <SelectItem id="review">
                Needs review ({needsReview.length})
              </SelectItem>
              <SelectItem id="all">All notices</SelectItem>
              <SelectItem id="published">Published</SelectItem>
              <SelectItem id="draft">Drafts</SelectItem>
            </Select>
          </div>
          {!visibleNotices.length && (
            <p className="text-body-2-regular text-text-secondary">
              No notices with this status.
            </p>
          )}
          {!!visibleNotices.length && (
            <Table aria-label="Notice history">
              <TableHeader>
                <TableColumn isRowHeader>Notice</TableColumn>
                <TableColumn className="@max-[680px]:hidden">
                  Actions
                </TableColumn>
              </TableHeader>
              <TableBody>
                {visibleNotices.map((v) => {
                  const outdated = outdatedNotice(v, current);
                  const linked = current.filter(
                    (h) => h.before.date === v.date,
                  );
                  const outcomes = noticeOutcomes(linked);
                  const removed = w.history.filter(
                    (h) =>
                      v.decisions?.includes(h.id) &&
                      !linked.some((c) => c.id === h.id),
                  );
                  const link = location.origin + "/notice/" + v.id;
                  const languages = translationLanguages.filter(
                    (lang) => noticeTranslations(v)[lang],
                  );
                  const actions = (
                    <div className="flex flex-wrap items-center gap-2 py-2">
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
                                href={
                                  "https://wa.me/?text=" +
                                  encodeURIComponent(link)
                                }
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
                            onClick={() =>
                              confirmNotice({ action: "withdraw", notice: v })
                            }
                          >
                            Unpublish
                          </Button>
                        </>
                      ) : (
                        !outdated && (
                          <>
                            <Button
                              leadingIcon={RiEditLine}
                              onClick={() => edit(v)}
                            >
                              Edit draft
                            </Button>
                            <Button
                              variant="primary"
                              onClick={() =>
                                confirmNotice({ action: "publish", notice: v })
                              }
                            >
                              Publish
                            </Button>
                          </>
                        )
                      )}
                    </div>
                  );
                  return (
                    <TableRow
                      key={v.id}
                      id={v.id}
                      textValue={v.title}
                      className="@max-[680px]:flex @max-[680px]:flex-col"
                    >
                      <TableCell>
                        <div className="flex min-w-0 flex-col gap-2 py-2">
                          <div className="row wrap">
                            <Chip color={v.published ? "lime" : "neutral"}>
                              {v.published ? "Published" : "Draft"}
                            </Chip>
                            <time
                              className="text-caption-1-regular text-text-secondary"
                              dateTime={v.date}
                            >
                              {day(v.date).toFormat("d LLL yyyy")}
                            </time>
                            {languages.length > 0 && (
                              <Chip color="blue">
                                {languages.length + 1} languages
                              </Chip>
                            )}
                          </div>
                          <h3 className="wrap-anywhere text-headline-medium">
                            {v.title}
                          </h3>
                          {outdated && (
                            <div className="flex flex-col gap-2 wrap-anywhere">
                              <p className="error">
                                Needs review.{" "}
                                {v.published && "This link is still public."}
                              </p>
                              <ul className="text-body-2-regular">
                                {removed.map((h) => (
                                  <li key={h.id}>
                                    {h.before.name} · Approval no longer applies
                                  </li>
                                ))}
                                {linked.map((h) => {
                                  const added = !v.decisions?.includes(h.id);
                                  if (
                                    !added &&
                                    outcomes[h.id] === v.outcomes?.[h.id]
                                  )
                                    return null;
                                  return (
                                    <li key={h.id}>
                                      {h.before.name} ·{" "}
                                      {added && "New approval · "}
                                      {outcomes[h.id] ??
                                        (added ? h.action : "Result updated")}
                                      {h.after &&
                                        !outcomes[h.id] &&
                                        " · " +
                                          h.after.start +
                                          "–" +
                                          h.after.end +
                                          " " +
                                          h.after.room}
                                    </li>
                                  );
                                })}
                              </ul>
                              {linked.length ? (
                                <Button
                                  variant="primary"
                                  onClick={() => refresh(v)}
                                >
                                  {v.published
                                    ? "Update notice"
                                    : "Refresh draft"}
                                </Button>
                              ) : (
                                <p>
                                  No approvals remain for this day.{" "}
                                  {v.published && "Unpublish this notice."}
                                </p>
                              )}
                            </div>
                          )}
                          <details>
                            <summary className="cursor-pointer text-body-2-medium text-text-secondary">
                              Read message
                            </summary>
                            <div className="pt-3">
                              <NoticeMessage body={v.body} language="en" />
                            </div>
                          </details>
                        </div>
                      </TableCell>
                      <TableCell className="@[680px]:w-1/2">
                        {actions}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </section>
      )}
      {n && draftMessage && (
        <Modal close={() => set(undefined)} title="Parent notice">
          {n.published && (
            <p className="text-body-2-regular">
              Review the regenerated text and translations. Publishing replaces
              the message at the same link, including previous custom edits.
            </p>
          )}
          <div className="row spread wrap">
            <p className="text-body-2-regular text-text-secondary">
              {day(n.date).toFormat("cccc, d LLL yyyy")}
            </p>
            <Button
              leadingIcon={preview ? RiEditLine : RiEyeLine}
              size="small"
              onClick={() => setPreview(!preview)}
            >
              {preview ? "Back to editor" : "Preview notice"}
            </Button>
          </div>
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
          {preview ? (
            <section
              lang={language}
              dir={noticeLanguages[language].dir}
              className="grid gap-3 rounded-2xl border border-separator-border p-4"
            >
              <h3 className="wrap-anywhere text-title-3-semibold">
                {draftMessage.title}
              </h3>
              <NoticeMessage body={draftMessage.body} language={language} />
            </section>
          ) : (
            <>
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
            </>
          )}
          <p className="text-caption-1-regular text-text-secondary">
            Check times, room names and each translation before sharing with
            families.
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
              if (n.published) {
                confirmNotice({ action: "update", notice: n });
                return;
              }
              if (
                await run({ op: "draft", ...n, replacePublished: n.published })
              )
                set(undefined);
            }}
          >
            {n.published ? "Publish update" : "Save draft"}
          </Button>
        </Modal>
      )}
      {confirmation && (
        <AlertDialog
          isOpen
          onOpenChange={(open) => {
            if (!open) confirmNotice(undefined);
          }}
          variant={confirmation.action === "withdraw" ? "danger" : "default"}
          icon={RiMegaphoneLine}
          title={
            confirmation.action === "withdraw"
              ? "Unpublish this notice?"
              : confirmation.action === "update"
                ? "Replace the public notice?"
                : "Publish this notice?"
          }
          description={
            confirmation.action === "withdraw"
              ? "Families will lose access through the shared link. You can still edit the draft."
              : confirmation.action === "update"
                ? "Anyone with the current link will see the updated message and translations."
                : "Anyone with the link can read this notice. Check the schedule and remove any private information before sharing."
          }
          confirmLabel={
            confirmation.action === "withdraw"
              ? "Remove public access"
              : confirmation.action === "update"
                ? "Replace notice"
                : "Publish notice"
          }
          pendingLabel="Saving..."
          onConfirm={async () => {
            const { action, notice } = confirmation;
            const ok = await run(
              action === "update"
                ? { op: "draft", ...notice, replacePublished: true }
                : { op: action, id: notice.id },
            );
            if (ok && action === "update") set(undefined);
          }}
        >
          <p className="wrap-anywhere text-body-medium">
            {confirmation.notice.title}
          </p>
        </AlertDialog>
      )}
    </>
  );
}
