"use client";
import { useState } from "react";
import { source, applied } from "@/lib/engine";
import { today, type Notice, type Workspace } from "@/lib/model";
import { Brand, Button, Field, Modal } from "./ui";
import type { Run } from "./Forms";
export function PublicNotice({ n }: { n: Notice }) {
  return (
    <div className="paper">
      <Brand />
      <small>
        {n.demo ? "Fictional school demo · " : ""}
        {n.school} · {n.date}
      </small>
      <h1>{n.title}</h1>
      <p className="whitespace-pre-wrap">{n.body}</p>
      <Button className="print:hidden" onClick={() => window.print()}>
        Print or save PDF
      </Button>
    </div>
  );
}
export function Notices({ w, run }: { w: Workspace; run: Run }) {
  const [n, set] = useState<Notice>(),
    [copied, copy] = useState("");
  const changes = applied(w);
  function create() {
    set({
      decisions: changes.map((h) => h.id),
      title: "Outdoor activity update",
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
              (a!.outdoor ? a!.intensity + " activity outdoors" : "Indoors") +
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
        <p>{changes.length} approved changes available</p>
        <Button disabled={!changes.length} variant="primary" onClick={create}>
          Create notice
        </Button>
      </div>
      {!changes.length && (
        <p>Approve a schedule change to create a parent notice.</p>
      )}
      {w.notices.map((v) => {
        const link = location.origin + "/notice/" + v.id;
        return (
          <section className="panel" key={v.id}>
            <small>
              {v.published ? "Published" : "Draft"} · {v.date}
            </small>
            <h2>{v.title}</h2>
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
                  <Button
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
                  <Button onClick={() => run({ op: "withdraw", id: v.id })}>
                    Unpublish
                  </Button>
                </>
              ) : (
                <>
                  <Button onClick={() => set(v)}>Edit draft</Button>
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
          <label>
            Public message and parent instructions
            <textarea
              rows={10}
              value={n.body}
              onChange={(e) => set({ ...n, body: e.target.value })}
            />
          </label>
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
