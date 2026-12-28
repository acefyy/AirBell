"use client";
import { Chip } from "@/components/base/badges/chip";
import {
  RiAddLine,
  RiLink,
  RiEditLine,
  RiMegaphoneLine,
} from "@remixicon/react";
import { Textarea } from "@/components/base/textarea/textarea";
import { useState } from "react";
import { applied, outdatedNotice } from "@/lib/engine";
import { familyDraft } from "@/lib/family-notice";
import { day, today, type Notice, type Workspace } from "@/lib/model";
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
    [copied, copy] = useState("");
  const current = applied(w);
  const changes = current
    .filter((h) => h.before.date === date)
    .sort((a, b) => a.before.start.localeCompare(b.before.start));
  function addUrdu(draft: Notice) {
    const linked = current
      .filter((h) => draft.decisions?.includes(h.id))
      .sort((a, b) => a.before.start.localeCompare(b.before.start));
    return {
      ...draft,
      urdu: familyDraft(linked, linked[0]?.before.date ?? date, w.demo).urdu,
    };
  }

  function create() {
    set({
      decisions: changes.map((h) => h.id),
      ...familyDraft(changes, date, w.demo),
      date: today(w.school, w.demo),
      school: w.school.name,
      demo: w.demo,
      id: crypto.randomUUID(),
      published: false,
    });
  }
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
          <p>Approve a schedule change to create a parent notice.</p>
        </section>
      )}
      {w.notices.length > 0 && <h2>All notices</h2>}
      {w.notices.map((v) => {
        const outdated = outdatedNotice(v, current);
        const link = location.origin + "/notice/" + v.id;
        return (
          <section className="panel" key={v.id}>
            <div className="row">
              <Chip color={v.published ? "lime" : "neutral"}>
                {v.published ? "Published" : "Draft"}
              </Chip>
              <small>{v.date}</small>
              {v.urdu && <Chip color="blue">English + Urdu</Chip>}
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
            <p className="whitespace-pre-wrap">{v.body}</p>
            <div className="row wrap">
              {v.published ? (
                <>
                  <a
                    className="link"
                    target="_blank"
                    rel="noopener"
                    href={link}
                  >
                    View notice
                  </a>
                  {v.urdu && (
                    <a
                      className="link"
                      target="_blank"
                      rel="noopener"
                      href={link + "?lang=ur"}
                    >
                      View in Urdu
                    </a>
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
                      <a
                        className="link"
                        href={"https://wa.me/?text=" + encodeURIComponent(link)}
                        target="_blank"
                        rel="noopener"
                      >
                        WhatsApp
                      </a>
                    </>
                  )}
                  <Button onClick={() => run({ op: "withdraw", id: v.id })}>
                    Unpublish
                  </Button>
                </>
              ) : (
                !outdated && (
                  <>
                    <Button leadingIcon={RiEditLine} onClick={() => set(v)}>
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
      {n && (
        <Modal close={() => set(undefined)} title="Parent notice">
          <Field
            label="Title"
            maxLength={130}
            value={n.title}
            onChange={(e) => set({ ...n, title: e.target.value })}
          />
          <Textarea
            label="Public message and parent instructions"
            rows={7}
            maxLength={5000}
            value={n.body}
            onChange={(body) => set({ ...n, body })}
          />
          {n.urdu ? (
            <>
              <Field
                label="Urdu title"
                dir="rtl"
                lang="ur"
                maxLength={130}
                value={n.urdu.title}
                onChange={(e) =>
                  set({ ...n, urdu: { ...n.urdu!, title: e.target.value } })
                }
              />
              <div className="noticeUrduEditor">
                <Textarea
                  label="Urdu message and parent instructions"
                  rows={7}
                  maxLength={5000}
                  value={n.urdu.body}
                  onChange={(body) => set({ ...n, urdu: { ...n.urdu!, body } })}
                />
              </div>
              <Button onClick={() => set({ ...n, urdu: undefined })}>
                Remove Urdu version
              </Button>
            </>
          ) : (
            <Button onClick={() => set(addUrdu(n))}>Add Urdu version</Button>
          )}
          <p>
            Review any names or room labels kept in English. Remove private
            information and verify all changes before publishing.
          </p>
          <Button
            variant="primary"
            disabled={
              !n.title.trim() ||
              !n.body.trim() ||
              !!(n.urdu && (!n.urdu.title.trim() || !n.urdu.body.trim()))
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
