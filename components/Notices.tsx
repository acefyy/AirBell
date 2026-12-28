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
import { source, applied, outdatedNotice } from "@/lib/engine";
import { day, today, type Notice, type Workspace } from "@/lib/model";
import { Brand, Button, Field, Modal } from "./ui";
import type { Run } from "./Forms";
export function PublicNotice({
  n,
  outdated = false,
}: {
  n: Notice;
  outdated?: boolean;
}) {
  return (
    <div className="paper">
      <Brand />
      <small>
        {n.demo ? "Fictional school demo · " : ""}
        {n.school} · {n.date}
      </small>
      {outdated && (
        <p role="alert" className="error">
          This notice may be outdated. Contact your school for the current
          timetable.
        </p>
      )}
      <h1>{n.title}</h1>
      <p className="whitespace-pre-wrap">{n.body}</p>
      <Button className="print:hidden" onClick={() => window.print()}>
        Print or save PDF
      </Button>
    </div>
  );
}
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
  function create() {
    set({
      decisions: changes.map((h) => h.id),
      title: "Outdoor activity update for " + day(date).toFormat("d LLL yyyy"),
      body:
        "We adjusted these activities because of the air quality forecast (" +
        source(w.demo) +
        ", US AQI).\n\n" +
        changes
          .map(
            ({ before: b, after: a }) =>
              b.date +
              " · " +
              b.name +
              " (" +
              b.start +
              "–" +
              b.end +
              ") → " +
              (a!.outdoor
                ? a!.intensity + " activity outdoors"
                : "Indoors" + (a!.room ? " in " + a!.room : "")) +
              " at " +
              a!.start +
              "–" +
              a!.end,
          )
          .join("\n") +
        "\n\nPlease follow the revised timetable.",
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
            value={n.title}
            onChange={(e) => set({ ...n, title: e.target.value })}
          />
          <Textarea
            label="Public message and parent instructions"
            rows={10}
            value={n.body}
            onChange={(body) => set({ ...n, body })}
          />
          <p>
            Remove private information and verify all changes before publishing.
          </p>
          <Button
            variant="primary"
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
