"use client";
import { useState, useRef, useEffect } from "react";
import {
  RiArrowRightLine,
  RiScanLine,
  RiSparkling2Line,
} from "@remixicon/react";
import {
  Drawer,
  DrawerBody,
  DrawerHeader,
  DrawerFooter,
} from "@/components/base/drawer/drawer";
import { AgentThinking } from "@/components/application/agent-thinking/agent-thinking";
import { ComposerLoader } from "@/components/application/composer-loader/composer-loader";
import {
  RiArrowLeftLine,
  RiDoorOpenLine,
  RiCalendarCheckLine,
  RiArrowUpLine,
  RiChatNewLine,
  RiAttachment2,
  RiStopFill,
} from "@remixicon/react";
import { Textarea } from "@/components/base/textarea/textarea";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { FileUpload } from "@/components/base/file-upload/file-upload";
import { Button } from "@/components/ui";
import { ActivityFields } from "@/components/Forms";
import { day, type Workspace, type Forecast, type Activity } from "@/lib/model";
import { summary } from "@/lib/engine";
import {
  localIntent,
  answerPlan,
  roomsFor,
  draftRow,
  validateDraft,
  parseLines,
  intentSchema,
  scanSchema,
  type Proposal,
  type Intent,
  type ScanRow,
} from "@/lib/copilot";
import { readPage, renderPage } from "@/lib/scanner";
import { cx } from "@/utils/cx";

type Props = {
  w: Workspace;
  f: Forecast;
  date: string;
  busy: boolean;
  error: string;
  cloud: boolean;
  close: () => void;
  preview: (p: Proposal) => void;
  save: (items: Activity[]) => Promise<void>;
};
const note = "text-body-2-regular text-text-secondary";
const warning = "text-body-2-medium text-text-error-primary";
const stack = "flex min-w-0 flex-col gap-4";
async function request(
  input:
    | { date: string; question: string; previous?: string[] }
    | { date: string; image: string },
  signal?: AbortSignal,
) {
  const response = await fetch("/api/workspace", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ op: "copilot", input }),
    signal: signal
      ? AbortSignal.any([signal, AbortSignal.timeout(45000)])
      : AbortSignal.timeout(45000),
  });
  if (response.status === 413) throw Error("Try a smaller image.");
  const result = await response.json();
  if (!response.ok) throw Error(result.error || "Try on-device mode.");
  return result;
}

type ToolProps = Props & { wait: (value: boolean) => void };
type Turn = {
  question: string;
  reply: string;
  intent?: Intent;
  answer?: ReturnType<typeof answerPlan>;
  error?: boolean;
  groq: boolean;
};
export function Copilot(props: Props & { open: boolean }) {
  const { w, f, date, open, close, preview } = props;
  const [turns, setTurns] = useState<Turn[]>([]);
  const [scan, setScan] = useState(false);
  const [local, setLocal] = useState(false);
  const cloud = props.cloud && !local;
  const [working, wait] = useState(false);
  const busy = working || props.busy;
  const [text, setText] = useState("");
  const [pending, setPending] = useState("");
  const [adjust, setAdjust] = useState(false);
  const [rooms, choose] = useState<string[]>([]);
  const last = useRef<HTMLDivElement>(null);
  const roomQuestion = useRef<HTMLFieldSetElement>(null);
  const abort = useRef<AbortController | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const latest = turns.at(-1);
  const room = roomsFor(w)[0];
  const examples = [
    "What needs review?",
    room ? "What if " + room + " is closed?" : "Show tomorrow’s timetable",
  ];
  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => {
    if (open && !scan) {
      const frame = requestAnimationFrame(() => {
        if (adjust && !pending)
          roomQuestion.current?.scrollIntoView({ block: "nearest" });
        else last.current?.scrollIntoView({ block: "start" });
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [turns, pending, scan, open, adjust]);
  function stop() {
    abort.current?.abort();
    wait(false);
    setPending("");
  }
  async function ask(value: string, explicit?: Intent) {
    const question = value.trim();
    if (!question || busy) return;
    if (!explicit) setText("");
    setAdjust(false);
    if (!explicit && /\b(scan|import|upload)\b/i.test(question)) {
      setScan(true);
      return;
    }
    const controller = new AbortController();
    abort.current = controller;
    setPending(question);
    wait(true);
    const groq = cloud && !explicit;
    try {
      let reply = "";
      let intent = explicit;
      if (!intent && groq) {
        const previous = turns
          .filter((t) => t.groq && !t.error)
          .slice(-3)
          .map((t) => t.question);
        const result = await request(
          { question, date, previous },
          controller.signal,
        );
        intent = intentSchema.parse(result.intent);
        reply = result.reply;
      } else if (!intent) {
        const prior = latest?.intent;
        if (
          prior &&
          /^(and |what about |how about )?(tomorrow|today)\??$/i.test(question)
        ) {
          intent = { ...prior, date: localIntent(question, date, w).date };
        } else if (prior && /^(why|why is that|explain)\??$/i.test(question)) {
          intent = prior;
          reply =
            "AirBell checks indoor alternatives first, then looks for a free time below the review level. Each proposed move reserves its slot before the next check.";
        } else intent = localIntent(question, date, w);
      }
      if (controller.signal.aborted) return;
      if (intent.kind === "scan") {
        setScan(true);
        return;
      }
      if (intent.kind === "help" || intent.kind === "unsupported") {
        const help =
          "I can check a day’s timetable, show outdoor activities that need review or try a plan without a room. Which would you like?";
        setTurns((old) => [
          ...old,
          {
            question,
            groq,
            reply: intent.kind === "help" && reply ? reply : help,
          },
        ]);
        return;
      }
      const answer = answerPlan(intent, w, f);
      setTurns((old) => [...old, { question, groq, reply, intent, answer }]);
    } catch (e) {
      if (!controller.signal.aborted)
        setTurns((old) => [
          ...old,
          {
            question,
            groq,
            reply: e instanceof Error ? e.message : "Please try again.",
            error: true,
          },
        ]);
    } finally {
      if (!controller.signal.aborted) {
        setPending("");
        wait(false);
        requestAnimationFrame(() =>
          input.current?.focus({ preventScroll: true }),
        );
      }
    }
  }
  const bubble =
    "ms-auto max-w-4/5 rounded-2xl rounded-ee-md bg-background-secondary-default px-4 py-2.5 text-body-regular text-text-primary whitespace-pre-wrap wrap-anywhere";
  return (
    <Drawer
      size="lg"
      placement="end"
      isOpen={open}
      onOpenChange={(next) => {
        if (!next && !props.busy) {
          stop();
          setScan(false);
          close();
        }
      }}
      isDismissable={!busy && !scan}
      isKeyboardDismissDisabled={props.busy}
    >
      <DrawerHeader
        className="border-b border-separator-border pb-3 sm:px-6"
        showCloseButton={!props.busy}
        title={
          <span className="flex items-center gap-2">
            <RiSparkling2Line className="size-5 text-accent-600" aria-hidden />
            Ask AirBell
            <span className="ms-auto text-caption-1-regular text-text-tertiary">
              {day(date).toFormat("ccc, d LLL")}
            </span>
          </span>
        }
      />
      {scan ? (
        <DrawerBody key="scan" className="pt-3 sm:px-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <Button
              size="small"
              variant="ghost"
              leadingIcon={RiArrowLeftLine}
              onClick={() => setScan(false)}
              disabled={busy}
            >
              Back to chat
            </Button>
            <h2 className="text-body-medium text-text-primary">
              Scan my timetable
            </h2>
          </div>
          <Scanner {...props} busy={busy} wait={wait} cloud={cloud} />
        </DrawerBody>
      ) : (
        <>
          <DrawerBody key="chat" className="sm:px-6">
            <div
              role="log"
              aria-label="Conversation"
              className="flex min-h-full flex-col gap-6 py-4 text-text-primary"
            >
              {!turns.length && !pending && (
                <div className="my-auto flex flex-col items-center gap-5 py-4">
                  <div className="flex size-14 items-center justify-center rounded-2xl bg-accent-50 text-accent-600">
                    <RiSparkling2Line aria-hidden className="size-7" />
                  </div>
                  <div className="text-center">
                    <h2 className="text-title-2-medium">
                      How can I help with your day?
                    </h2>
                    <p className={cx(note, "mt-2")}>
                      {w.school.name} ·{" "}
                      {w.demo
                        ? "Demo forecast"
                        : day(date).toFormat("cccc, d LLL")}
                    </p>
                  </div>
                  <div className="flex w-full max-w-sm flex-col gap-2">
                    {examples.map((q, i) => (
                      <Button
                        key={q}
                        leadingIcon={i ? RiDoorOpenLine : RiCalendarCheckLine}
                        className="justify-start rounded-xl [&_svg]:text-accent-600"
                        disabled={busy}
                        onClick={() => void ask(q)}
                      >
                        {q}
                      </Button>
                    ))}
                    <Button
                      leadingIcon={RiScanLine}
                      className="justify-start rounded-xl [&_svg]:text-accent-600"
                      onClick={() => setScan(true)}
                    >
                      Scan my timetable
                    </Button>
                  </div>
                </div>
              )}
              {turns.map(({ question, answer, reply, error, groq }, i) => {
                const active = i === turns.length - 1 && !pending;
                return (
                  <div
                    key={i}
                    ref={active ? last : null}
                    className="flex flex-col gap-4 wrap-anywhere"
                  >
                    <p className={bubble} dir="auto">
                      {question}
                    </p>
                    <div className="flex items-center gap-2 text-body-medium">
                      <RiSparkling2Line
                        aria-hidden
                        className="size-4 text-accent-600"
                      />
                      AirBell
                    </div>
                    {reply && (
                      <p
                        dir="auto"
                        className={
                          error
                            ? warning
                            : "text-body-regular whitespace-pre-wrap"
                        }
                      >
                        {reply}
                      </p>
                    )}
                    {error && active && (
                      <div className="flex gap-2">
                        <Button size="small" onClick={() => void ask(question)}>
                          Retry
                        </Button>
                        {groq && (
                          <Button
                            size="small"
                            onClick={() => {
                              setLocal(true);
                              setText(question);
                            }}
                          >
                            Use on-device mode
                          </Button>
                        )}
                      </div>
                    )}
                    {!error && !answer && active && (
                      <div className="flex flex-wrap gap-2">
                        {examples.map((q) => (
                          <Button
                            key={q}
                            size="small"
                            onClick={() => void ask(q)}
                          >
                            {q}
                          </Button>
                        ))}
                      </div>
                    )}
                    {answer && (
                      <>
                        <div className="flex flex-col gap-1">
                          <p className={note}>
                            {day(answer.date).toFormat("cccc, d LLL yyyy")}
                            {f.demo ? " · Fictional forecast" : ""}
                          </p>
                          {!!answer.rooms.length && (
                            <p className={note}>
                              Excluded rooms · {answer.rooms.join(", ")}
                            </p>
                          )}
                          {answer.hold && (
                            <p className={note}>
                              Left unchanged · {answer.hold}
                            </p>
                          )}
                          <h3 className="text-headline-medium">
                            {answer.title}
                          </h3>
                          {answer.impact && <p>{answer.impact}</p>}
                        </div>
                        {w.school.restriction && (
                          <p className={warning}>
                            Local restriction · {w.school.restriction}
                          </p>
                        )}
                        {answer.lines.length > 0 && (
                          <div className="divide-y divide-separator-border rounded-3xl border border-border-button-default px-4">
                            {answer.lines.map((line) => (
                              <div key={line.id} className="py-3">
                                <p className="text-body-medium">{line.name}</p>
                                <p className={note}>{line.when}</p>
                                <p className="mt-1 text-body-2-regular">
                                  {line.detail}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                        {active &&
                          answer.proposal &&
                          (adjust ? (
                            <fieldset
                              ref={roomQuestion}
                              className="flex flex-col gap-3 rounded-3xl border border-border-button-default p-4"
                            >
                              <legend className="text-body-medium">
                                Which rooms are unavailable?
                              </legend>
                              {roomsFor(w).map((r) => (
                                <Checkbox
                                  key={r}
                                  isSelected={rooms.includes(r)}
                                  onChange={(checked) =>
                                    choose(
                                      checked
                                        ? [...rooms, r]
                                        : rooms.filter((s) => s !== r),
                                    )
                                  }
                                >
                                  {r}
                                </Checkbox>
                              ))}
                              <div className="flex gap-2">
                                <Button
                                  variant="primary"
                                  size="small"
                                  onClick={() =>
                                    void ask(
                                      rooms.length
                                        ? "Exclude " + rooms.join(", ")
                                        : "Use all available rooms",
                                      {
                                        ...latest!.intent!,
                                        unavailable: rooms,
                                      },
                                    )
                                  }
                                >
                                  Recalculate
                                </Button>
                                <Button
                                  size="small"
                                  onClick={() => setAdjust(false)}
                                >
                                  Cancel
                                </Button>
                              </div>
                            </fieldset>
                          ) : (
                            <div className="flex flex-wrap gap-2">
                              <Button
                                variant="primary"
                                trailingIcon={RiArrowRightLine}
                                onClick={() => preview(answer.proposal!)}
                              >
                                Review day plan
                              </Button>
                              {room && (
                                <Button
                                  onClick={() => {
                                    choose(answer.rooms);
                                    setAdjust(true);
                                  }}
                                >
                                  Adjust rooms
                                </Button>
                              )}
                            </div>
                          ))}
                      </>
                    )}
                  </div>
                );
              })}
              {pending && (
                <div ref={last} className={stack}>
                  <p className={bubble}>{pending}</p>
                  <AgentThinking
                    variant="stars"
                    tone="accent"
                    label="Checking your plan"
                  />
                </div>
              )}
            </div>
          </DrawerBody>
          <DrawerFooter className="block sm:block sm:px-6">
            <ComposerLoader
              active={!!pending}
              radius={22}
              className="w-full rounded-3xl border border-border-button-default"
            >
              <form
                className="flex flex-col gap-1 p-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  void ask(text);
                }}
              >
                <Textarea
                  aria-label="Message AirBell"
                  ref={input}
                  autoResize
                  rows={2}
                  maxRows={5}
                  maxLength={500}
                  value={text}
                  onChange={setText}
                  placeholder="Ask about your plan…"
                  fieldClassName="bg-transparent ring-0 shadow-none"
                  onKeyDown={(e) => {
                    if (
                      e.key === "Enter" &&
                      !e.shiftKey &&
                      !e.nativeEvent.isComposing
                    ) {
                      e.preventDefault();
                      void ask(text);
                    }
                  }}
                />
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    iconOnly
                    aria-label="Attach timetable"
                    title="Scan my timetable"
                    leadingIcon={RiAttachment2}
                    disabled={busy}
                    onClick={() => setScan(true)}
                  />
                  {props.cloud ? (
                    <Button
                      size="small"
                      variant="ghost"
                      disabled={busy}
                      onClick={() => {
                        setLocal(!local);
                      }}
                      title="Switch between Groq and on-device mode"
                    >
                      {cloud ? "Groq AI" : "On device"}
                    </Button>
                  ) : (
                    <span className="text-caption-1-medium text-text-tertiary">
                      On device
                    </span>
                  )}
                  <div className="ms-auto flex items-center gap-1">
                    {!!turns.length && (
                      <Button
                        variant="ghost"
                        iconOnly
                        leadingIcon={RiChatNewLine}
                        disabled={busy}
                        aria-label="New chat"
                        title="New chat"
                        onClick={() => {
                          setTurns([]);
                          setText("");
                          setAdjust(false);
                        }}
                      />
                    )}
                    {pending ? (
                      <Button
                        variant="primary"
                        iconOnly
                        className="rounded-full"
                        leadingIcon={RiStopFill}
                        aria-label="Stop"
                        onClick={stop}
                      />
                    ) : (
                      <Button
                        type="submit"
                        variant="primary"
                        iconOnly
                        className="rounded-full"
                        disabled={busy || !text.trim()}
                        leadingIcon={RiArrowUpLine}
                        aria-label="Send message"
                      />
                    )}
                  </div>
                </div>
              </form>
            </ComposerLoader>
            <p className="mt-2 text-center text-caption-1-regular text-text-tertiary">
              {cloud
                ? "Groq receives this and up to 3 prior AI questions. Keep student details out."
                : "Check suggestions before approving changes."}
            </p>
          </DrawerFooter>
        </>
      )}
    </Drawer>
  );
}

function Scanner({ w, date, cloud, save, busy, wait, error }: ToolProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  const [source, setSource] = useState<{
    file: File;
    page: number;
    pages: number;
  }>();
  const [text, setText] = useState("");
  const [rows, setRows] = useState<ReturnType<typeof draftRow>[]>([]);
  const [message, fail] = useState("");
  const [checked, confirm] = useState(false);
  const [status, setStatus] = useState("");
  const [fromDevice, setLocal] = useState(false);
  async function load(file: File, page = 1) {
    setSource(undefined);
    setText("");
    fail("");
    wait(true);
    setStatus("Opening page…");
    try {
      const pages = await renderPage(file, page, canvas.current!);
      setSource({ file, page, pages });
    } catch {
      fail("Couldn’t open that file. Try a clear photo or an unlocked PDF.");
    } finally {
      wait(false);
      setStatus("");
    }
  }
  function draft(data: ScanRow[], local: boolean) {
    if (!data.length || data.length > 60) {
      fail(
        "Use 1–60 activities with a start and end time. Try a smaller crop or correct the text below.",
      );
      return;
    }
    setLocal(local);
    setRows(data.map(draftRow));
    confirm(false);
    fail("");
  }
  async function scan() {
    wait(true);
    setStatus("Reading timetable…");
    fail("");
    const page = canvas.current!;
    try {
      if (cloud) {
        const image = page.toDataURL("image/jpeg", 0.85).split(",")[1];
        if (image.length > 3500000)
          throw Error("Crop the timetable to a smaller area first.");
        controller.current = new AbortController();
        draft(
          scanSchema.parse(
            await request({ date, image }, controller.current.signal),
          ).rows,
          false,
        );
      } else {
        controller.current = new AbortController();
        const value = await readPage(page, controller.current.signal);
        setText(value);
        draft(parseLines(value, date), true);
      }
    } catch (e) {
      fail(
        cloud && e instanceof Error
          ? e.message
          : "Couldn’t scan this page. Try a clearer image or paste the timetable.",
      );
    } finally {
      wait(false);
      setStatus("");
    }
  }
  const { issues, valid } = validateDraft(
    rows.map((r) => r.item),
    w,
  );
  function update(i: number, item?: Activity) {
    confirm(false);
    setRows(
      rows.flatMap((r, index) =>
        index !== i ? [r] : item ? [{ ...r, item }] : [],
      ),
    );
  }
  return (
    <div className={stack}>
      <div hidden={!!rows.length}>
        <div className={stack}>
          <p className={note}>
            {cloud
              ? "Choose a photo or PDF. Only the selected page and date go to Groq when you send."
              : "On-device scanner · Use printed English with one activity per line and start and end times. For a grid, crop to one day."}{" "}
            Keep student information out of scans.
          </p>
          {!source && (
            <FileUpload
              allowedExtensions={["jpg", "jpeg", "png", "pdf"]}
              maxBytes={8 * 1024 * 1024}
              onUploadComplete={(file) => load(file)}
            />
          )}
          <canvas
            hidden={!source}
            ref={canvas}
            aria-label="Selected timetable page"
            className="max-h-64 max-w-full self-center rounded-xl object-contain"
          />
          {source && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="small"
                  disabled={busy}
                  onClick={() => {
                    setSource(undefined);
                    setText("");
                    fail("");
                  }}
                >
                  Change file
                </Button>
                {source.pages > 1 && (
                  <>
                    <Button
                      size="small"
                      disabled={busy || source.page === 1}
                      onClick={() => load(source.file, source.page - 1)}
                    >
                      Previous
                    </Button>
                    <span>
                      Page {source.page} of {source.pages}
                    </span>
                    <Button
                      size="small"
                      disabled={busy || source.page === source.pages}
                      onClick={() => load(source.file, source.page + 1)}
                    >
                      Next
                    </Button>
                  </>
                )}
              </div>
              <Button
                variant="primary"
                leadingIcon={RiScanLine}
                disabled={busy}
                onClick={scan}
              >
                {cloud ? "Send page to Groq" : "Scan on device"}
              </Button>
            </>
          )}
          {status && <AgentThinking variant="stars" label={status} />}
          {message && (
            <p role="alert" className={warning}>
              {message}
            </p>
          )}
          <Textarea
            label="Paste or correct timetable text"
            hint="Use 24-hour times. Optional columns after the name are class, staff and room. Text is processed on this device."
            placeholder="12:00–12:30 Garden club | Grade 5 | School team | Garden"
            rows={3}
            value={text}
            onChange={setText}
            isDisabled={busy}
            maxLength={16000}
          />
          <Button
            disabled={busy || !text.trim()}
            onClick={() => draft(parseLines(text, date), true)}
          >
            Preview text
          </Button>
        </div>
      </div>
      {!!rows.length && (
        <>
          <div className="rounded-2xl bg-background-secondary-default p-4">
            <h3 className="text-headline-medium">
              Review {rows.length}{" "}
              {rows.length === 1 ? "activity" : "activities"}
            </h3>
            <p className={note}>
              {fromDevice ? "On-device" : "Groq AI"} · Check for missing rows
              and incorrect dates, times and locations. New activities default
              to flexible, moderate intensity and one date.
            </p>
          </div>
          {rows.map(({ item, warning: hint }, i) => (
            <div
              key={item.id}
              className="flex flex-col gap-2 border-b border-separator-border pb-3 wrap-anywhere"
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-body-medium">
                  {item.name || "Unnamed activity"}
                </h4>
                <Button
                  size="small"
                  variant="ghost"
                  disabled={busy}
                  onClick={() => update(i)}
                >
                  Remove
                </Button>
              </div>
              <p className={note}>
                {[item.date, summary(item), item.cohort, item.staff]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              {hint && (
                <p className="text-body-2-medium">Check original · {hint}</p>
              )}
              {issues[i] && (
                <p role="alert" className={warning}>
                  {issues[i]}
                </p>
              )}
              <details>
                <summary className="cursor-pointer text-body-2-medium">
                  Edit activity
                </summary>
                <fieldset
                  disabled={busy}
                  className="mt-3 flex min-w-0 flex-col gap-3"
                >
                  <ActivityFields a={item} w={w} set={(a) => update(i, a)} />
                </fieldset>
              </details>
            </div>
          ))}
          <Checkbox isDisabled={busy} isSelected={checked} onChange={confirm}>
            I checked these activities against the original timetable.
          </Checkbox>
          {error && (
            <p role="alert" className={warning}>
              {error}
            </p>
          )}
          <div className="flex flex-wrap justify-between gap-2">
            <Button disabled={busy} onClick={() => setRows([])}>
              Back to scan
            </Button>
            <Button
              variant="primary"
              disabled={!checked || busy || valid.length !== rows.length}
              onClick={() => save(valid)}
            >
              Import activities
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
