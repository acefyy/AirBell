"use client";
import { useState, useRef, useEffect } from "react";
import dynamic from "next/dynamic";
import {
  RiArrowDownSLine,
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
  RiClipboardLine,
  RiImageLine,
  RiFilePdf2Line,
  RiCloseLine,
  RiDoorOpenLine,
  RiCalendarCheckLine,
  RiArrowUpLine,
  RiChatNewLine,
  RiAttachment2,
  RiStopFill,
} from "@remixicon/react";
import { Textarea } from "@/components/base/textarea/textarea";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { FileTrigger, Button as AriaButton } from "react-aria-components";
import {
  Dropdown,
  DropdownTrigger,
  DropdownPopover,
  DropdownItem,
} from "@/components/base/dropdown/dropdown";
import {
  MENU_ITEM,
  MENU_ITEM_INTERACTIVE,
} from "@/components/base/dropdown/menu-styles";
import { Button } from "@/components/ui";
import { ActivityFields } from "@/components/Forms";
import { day, type Workspace, type Forecast, type Activity } from "@/lib/model";
import { summary } from "@/lib/engine";
import {
  answerPlan,
  respond,
  conversationHistory,
  type HistoryEntry,
  type ConversationTurn,
  roomsFor,
  draftRow,
  validateDraft,
  intentSchema,
  scanSchema,
  type Proposal,
  type Intent,
} from "@/lib/copilot";
import { renderPage } from "@/lib/scanner";
import { cx } from "@/utils/cx";

type Props = {
  w: Workspace;
  f: Forecast;
  date: string;
  busy: boolean;
  error: string;

  close: () => void;
  preview: (p: Proposal) => void;
  save: (items: Activity[]) => Promise<void>;
};
const note = "text-body-2-regular text-text-secondary";
const warning = "text-body-2-medium text-text-error-primary";
const stack = "flex min-w-0 flex-col gap-4";
const Markdown = dynamic(() => import("react-markdown"), {
  loading: () => (
    <AgentThinking variant="stars" tone="accent" label="Preparing reply" />
  ),
});

function ReplyText({ text }: { text: string }) {
  if (!/[\n*_`#<>\[\]]/.test(text) && !/^\s*(?:[-+]|\d+[.)])\s/.test(text)) {
    return (
      <p dir="auto" className="text-body-regular text-text-primary">
        {text}
      </p>
    );
  }
  return (
    <div
      dir="auto"
      className="flex flex-col gap-2 text-body-regular text-text-primary [&_li+li]:mt-1 [&_ol]:list-decimal [&_ol]:ps-5 [&_strong]:text-body-semibold [&_ul]:list-disc [&_ul]:ps-5"
    >
      <Markdown
        skipHtml
        allowedElements={[
          "p",
          "strong",
          "em",
          "ul",
          "ol",
          "li",
          "br",
          "h1",
          "h2",
          "h3",
          "h4",
          "h5",
          "h6",
        ]}
        unwrapDisallowed
        components={{
          h1: ReplyHeading,
          h2: ReplyHeading,
          h3: ReplyHeading,
          h4: ReplyHeading,
          h5: ReplyHeading,
          h6: ReplyHeading,
        }}
      >
        {text}
      </Markdown>
    </div>
  );
}

function ReplyHeading({ children }: { children?: React.ReactNode }) {
  return <h3 className="text-body-semibold">{children}</h3>;
}

async function request(
  input:
    | { date: string; question: string; previous?: HistoryEntry[] }
    | { date: string; image: string }
    | { date: string; timetable: string },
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
  if (!response.ok) throw Error(result.error || "Please try again.");
  return result;
}

type ToolProps = Props & { wait: (value: boolean) => void };

export function Copilot(props: Props & { open: boolean }) {
  const { w, f, date, open, close, preview } = props;
  const [turns, setTurns] = useState<ConversationTurn[]>([]);
  const [menu, setMenu] = useState(false);
  const [attachment, attach] = useState<Attachment>();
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
  const room = roomsFor(w)[0];
  const examples = [
    "What needs review?",
    room ? "What if " + room + " is closed?" : "Show tomorrow’s timetable",
  ];
  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => {
    if (open && !attachment) {
      const frame = requestAnimationFrame(() => {
        if (adjust && !pending)
          roomQuestion.current?.scrollIntoView({ block: "nearest" });
        else last.current?.scrollIntoView({ block: "start" });
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [turns, pending, attachment, open, adjust]);
  function stop() {
    abort.current?.abort();
    wait(false);
    setPending("");
  }
  async function ask(value: string, explicit?: Intent) {
    const question = value.trim();
    if (!question || busy || attachment) return;
    if (!explicit) setText("");
    setAdjust(false);
    const controller = new AbortController();
    abort.current = controller;
    setPending(question);
    wait(true);
    const adjustment = !!explicit && explicit.kind === "plan";
    try {
      let reply = "";
      let intent = explicit;
      if (!intent) {
        const previous = conversationHistory(turns);
        const result = await request(
          { question, date, previous },
          controller.signal,
        );
        intent = intentSchema.parse(result.intent);
        reply = result.reply;
      }
      if (controller.signal.aborted) return;
      if (intent.kind === "scan") {
        setMenu(true);
        return;
      }
      const prior = turns.findLast((t) => !t.error);
      const response = respond(question, intent, reply, prior, w, f);
      setTurns((old) => [...old, { ...response, adjustment }]);
    } catch (e) {
      if (!controller.signal.aborted)
        setTurns((old) => [
          ...old,
          {
            question,
            adjustment,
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
          setMenu(false);
          attach(undefined);
          close();
        }
      }}
      isDismissable={!busy && !attachment && !menu}
      isKeyboardDismissDisabled={props.busy}
    >
      <DrawerHeader
        className="border-b border-separator-border pb-3 sm:px-6"
        showCloseButton={!props.busy}
        actions={
          <Button
            variant="ghost"
            size="xs"
            iconOnly
            leadingIcon={RiChatNewLine}
            disabled={busy}
            title="New chat"
            aria-label="New chat"
            onClick={() => {
              setTurns([]);
              setAdjust(false);
              setText("");
              setMenu(false);
              attach(undefined);
              requestAnimationFrame(() => input.current?.focus());
            }}
          />
        }
        title={
          <span className="flex items-center gap-2">
            <RiSparkling2Line className="size-5 text-accent-600" aria-hidden />
            Ask AirBell
          </span>
        }
      />
      <DrawerBody key="chat" className="sm:px-6">
        <div
          role="log"
          aria-label="Conversation"
          className="flex min-h-full flex-col gap-6 py-4 text-text-primary"
        >
          {!turns.length && !pending && !attachment && (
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
                  {w.demo ? "Demo forecast" : day(date).toFormat("cccc, d LLL")}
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
                  onClick={() => setMenu(true)}
                >
                  Scan my timetable
                </Button>
              </div>
            </div>
          )}
          {turns.map(
            (
              { question, answer, reply, error, intent, offer, locations },
              i,
            ) => {
              const active = i === turns.length - 1 && !pending && !attachment;
              return (
                <div
                  key={i}
                  ref={active ? last : null}
                  className="flex flex-col gap-5 wrap-anywhere"
                >
                  <p className={bubble} dir="auto">
                    {question}
                  </p>
                  <div className="flex items-start gap-2.5">
                    <RiSparkling2Line
                      aria-hidden
                      className="size-5 shrink-0 text-accent-600"
                    />
                    <div className="flex min-w-0 flex-1 flex-col gap-3">
                      <span className="sr-only">AirBell</span>
                      {reply &&
                        (error ? (
                          <p dir="auto" className={warning}>
                            {reply}
                          </p>
                        ) : (
                          <ReplyText text={reply} />
                        ))}
                      {locations && (
                        <dl className="flex flex-col gap-3">
                          {locations.map(
                            ({ place, names, note: hint }, index) => (
                              <div key={index} className="flex flex-col gap-1">
                                <dt className="flex flex-wrap items-baseline gap-x-2 text-body-semibold">
                                  {place}
                                  {hint && (
                                    <span className="text-caption-1-regular text-text-tertiary">
                                      {hint}
                                    </span>
                                  )}
                                </dt>
                                <dd className="text-body-regular text-text-secondary">
                                  {new Intl.ListFormat("en").format(names)}
                                </dd>
                              </div>
                            ),
                          )}
                        </dl>
                      )}
                      {error && active && (
                        <div className="flex gap-2">
                          <Button
                            size="small"
                            onClick={() => void ask(question)}
                          >
                            Retry
                          </Button>
                        </div>
                      )}
                      {active && offer && (
                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="small"
                            onClick={() => void ask("Yes", offer)}
                          >
                            Show {day(offer.date).toFormat("ccc, d LLL")}
                          </Button>
                          <Button
                            variant="ghost"
                            size="small"
                            onClick={() => void ask("No", offer)}
                          >
                            No thanks
                          </Button>
                        </div>
                      )}
                      {answer && (
                        <>
                          <div className="flex flex-col gap-1.5">
                            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                              <h3 className="text-body-semibold">
                                {day(answer.date).toFormat("cccc, d LLL yyyy")}
                              </h3>
                              {intent?.kind === "schedule" && (
                                <span className={note}>{answer.title}</span>
                              )}
                              {f.demo &&
                                intent?.kind !== "location" &&
                                answer.hasForecast && (
                                  <span className="text-caption-1-regular text-text-tertiary">
                                    Demo forecast
                                  </span>
                                )}
                            </div>
                            {intent?.kind === "plan" && (
                              <p className="text-body-medium">{answer.title}</p>
                            )}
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
                          </div>
                          {w.school.restriction && (
                            <p className={warning}>
                              Local restriction · {w.school.restriction}
                            </p>
                          )}
                          {answer.lines.length > 0 && (
                            <div className="divide-y divide-separator-border">
                              {answer.lines.map((line) => (
                                <PlanLine key={line.id} line={line} />
                              ))}
                            </div>
                          )}
                          {answer.impact && (
                            <p className={note}>{answer.impact}</p>
                          )}
                          {active &&
                            intent &&
                            answer.proposal &&
                            (adjust ? (
                              <fieldset
                                ref={roomQuestion}
                                className="flex min-w-0 flex-col gap-3 rounded-3xl border border-border-button-default p-4"
                              >
                                <legend className="px-1 text-body-medium">
                                  Which rooms are unavailable?
                                </legend>
                                <div className="flex flex-wrap gap-x-5 gap-y-3">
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
                                </div>
                                <div className="flex flex-wrap justify-end gap-2 border-t border-separator-border pt-3">
                                  <Button
                                    size="small"
                                    variant="ghost"
                                    onClick={() => setAdjust(false)}
                                  >
                                    Cancel
                                  </Button>
                                  <Button
                                    variant="primary"
                                    size="small"
                                    onClick={() =>
                                      void ask(
                                        rooms.length
                                          ? "Exclude " + rooms.join(", ")
                                          : "Use all available rooms",
                                        {
                                          ...intent,
                                          unavailable: rooms,
                                        },
                                      )
                                    }
                                  >
                                    Recalculate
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
                  </div>
                </div>
              );
            },
          )}
          {attachment && (
            <Scanner
              {...props}
              busy={busy}
              wait={wait}
              attachment={attachment}
              remove={() => attach(undefined)}
            />
          )}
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
      {!adjust && !attachment && (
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
                rows={1}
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
                <AttachmentMenu
                  open={menu}
                  toggle={setMenu}
                  select={attach}
                  disabled={busy}
                />
                <div className="ms-auto flex items-center gap-1">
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
            Keep student details out of messages and files.
          </p>
        </DrawerFooter>
      )}
    </Drawer>
  );
}

function PlanLine({
  line,
}: {
  line: ReturnType<typeof answerPlan>["lines"][number];
}) {
  const content = (
    <span className="flex min-w-0 flex-1 items-baseline gap-3">
      <span
        className="shrink-0 text-body-2-regular whitespace-nowrap text-text-secondary tabular-nums"
        dir="ltr"
      >
        {line.when}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex flex-wrap items-baseline justify-between gap-x-2">
          <span className="text-body-medium">{line.name}</span>
          {line.place && <span className={note}>{line.place}</span>}
        </span>
        {line.detail && <span className={note}>{line.detail}</span>}
      </span>
    </span>
  );
  if (!line.reason)
    return <div className={cx("py-2.5", line.place && "pe-6")}>{content}</div>;
  return (
    <details className="group py-2.5">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring [&::-webkit-details-marker]:hidden">
        {content}
        <RiArrowDownSLine
          aria-hidden
          className="size-4 shrink-0 text-foreground-icon-tertiary group-open:rotate-180"
        />
      </summary>
      <p className={cx(note, "mt-2")}>{line.reason}</p>
    </details>
  );
}

type Attachment = File | "paste";
function AttachmentMenu({
  open,
  toggle,
  select,
  disabled,
}: {
  open: boolean;
  toggle: (open: boolean) => void;
  select: (attachment: Attachment) => void;
  disabled: boolean;
}) {
  function pick(files: FileList | null) {
    const file = files?.item(0);
    if (file) {
      select(file);
      toggle(false);
    }
  }
  return (
    <Dropdown isOpen={open} onOpenChange={toggle}>
      <DropdownTrigger
        isDisabled={disabled}
        aria-label="Attach timetable"
        className="flex size-9 items-center justify-center rounded-full text-foreground-icon-secondary hover:bg-background-secondary-hover aria-expanded:bg-accent-50 aria-expanded:text-accent-600 disabled:opacity-50"
      >
        <RiAttachment2 className="size-5" aria-hidden />
      </DropdownTrigger>
      <DropdownPopover
        placement="top start"
        aria-label="Attach a timetable"
        className="w-60"
      >
        <FileTrigger
          acceptedFileTypes={["image/jpeg", "image/png", "image/webp"]}
          onSelect={pick}
        >
          <AriaButton
            className={cx(MENU_ITEM, MENU_ITEM_INTERACTIVE, "text-body-medium")}
          >
            <RiImageLine
              className="size-5 text-foreground-icon-secondary"
              aria-hidden
            />
            Photo or image
          </AriaButton>
        </FileTrigger>
        <FileTrigger acceptedFileTypes={["application/pdf"]} onSelect={pick}>
          <AriaButton
            className={cx(MENU_ITEM, MENU_ITEM_INTERACTIVE, "text-body-medium")}
          >
            <RiFilePdf2Line
              className="size-5 text-foreground-icon-secondary"
              aria-hidden
            />
            PDF document
          </AriaButton>
        </FileTrigger>
        <DropdownItem
          onSelect={() => {
            select("paste");
            toggle(false);
          }}
        >
          <RiClipboardLine
            className="size-5 text-foreground-icon-secondary"
            aria-hidden
          />
          Paste timetable
        </DropdownItem>
      </DropdownPopover>
    </Dropdown>
  );
}

function Scanner({
  w,
  date,
  attachment,
  save,
  busy,
  wait,
  error,
  remove,
}: ToolProps & { attachment: Attachment; remove: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const controller = useRef<AbortController | null>(null);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(0);
  const [text, setText] = useState("");
  const [rows, setRows] = useState<ReturnType<typeof draftRow>[]>([]);
  const [message, fail] = useState("");
  const [checked, confirm] = useState(false);
  const [reading, setReading] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  const pasted = attachment === "paste";
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    card.current?.scrollIntoView({ block: "start" });
  }, [rows.length, pages, message]);
  useEffect(() => {
    if (attachment === "paste") return;
    const job = new AbortController();
    renderPage(attachment, page, canvas.current!, job.signal)
      .then((n) => {
        if (!job.signal.aborted) setPages(n);
      })
      .catch(() => {
        if (!job.signal.aborted)
          fail(
            "Couldn’t read this file. Choose a JPG, PNG, WebP or unlocked PDF up to 8 MB.",
          );
      });
    return () => job.abort();
  }, [attachment, page]);
  function changePage(n: number) {
    setPages(0);
    fail("");
    setPage(n);
  }
  async function scan() {
    wait(true);
    setReading(true);
    fail("");
    const current = new AbortController();
    controller.current = current;
    try {
      const image = pasted
        ? ""
        : canvas.current!.toDataURL("image/jpeg", 0.85).split(",")[1];
      if (image.length > 3500000)
        throw Error("Crop the timetable to a smaller area first.");
      const result = await request(
        pasted ? { date, timetable: text.trim() } : { date, image },
        current.signal,
      );
      const data = scanSchema.parse(result).rows;
      if (!data.length || data.length > 60)
        throw Error("Use 1–60 activities with clear start and end times.");
      setRows(data.map(draftRow));
      confirm(false);
    } catch (e) {
      if (!current.signal.aborted)
        fail(
          e instanceof Error
            ? e.message
            : "Couldn’t read this timetable. Please try again.",
        );
    } finally {
      if (!current.signal.aborted) {
        wait(false);
        setReading(false);
      }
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
    <div
      ref={card}
      className="flex min-w-0 flex-col gap-3 rounded-3xl border border-border-button-default p-4"
    >
      <div className="flex items-center gap-2">
        <RiScanLine className="size-5 shrink-0 text-accent-600" aria-hidden />
        <span className="flex-1 truncate text-body-medium">
          {pasted ? "Paste timetable" : attachment.name}
        </span>
        <Button
          variant="ghost"
          size="small"
          iconOnly
          leadingIcon={RiCloseLine}
          disabled={busy}
          aria-label="Remove attachment"
          onClick={remove}
        />
      </div>
      <div hidden={!!rows.length}>
        <div className={stack}>
          {pasted ? (
            <Textarea
              aria-label="Timetable text"
              placeholder="12:00–12:30 Garden club, Grade 5"
              rows={4}
              maxLength={16000}
              value={text}
              onChange={setText}
              isDisabled={busy}
            />
          ) : (
            <>
              <canvas
                ref={canvas}
                key={page}
                hidden={!pages}
                aria-label="Selected timetable page"
                className="max-h-48 max-w-full self-center rounded-xl object-contain"
              />
              {!pages && !message && <p role="status">Opening page…</p>}
              {pages > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Button
                    size="small"
                    disabled={busy || page === 1}
                    onClick={() => changePage(page - 1)}
                  >
                    Previous
                  </Button>
                  <span className={note}>
                    Page {page} of {pages}
                  </span>
                  <Button
                    size="small"
                    disabled={busy || page === pages}
                    onClick={() => changePage(page + 1)}
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
          {message && (
            <p role="alert" className={warning}>
              {message}
            </p>
          )}
          {reading ? (
            <AgentThinking variant="stars" label="Reading timetable" />
          ) : (
            <>
              <p className={note}>
                Check for private details before sending{" "}
                {pasted ? "this text" : "this page"}. You’ll review the
                activities before importing.
              </p>
              <Button
                variant="primary"
                leadingIcon={RiScanLine}
                disabled={busy || (pasted ? !text.trim() : !pages)}
                onClick={scan}
              >
                Scan timetable
              </Button>
            </>
          )}
        </div>
      </div>
      {!!rows.length && (
        <>
          <div className="flex flex-col gap-1">
            <h3 className="text-headline-medium">
              Review {rows.length}{" "}
              {rows.length === 1 ? "activity" : "activities"}
            </h3>
            <p className={note}>
              Check each row against the timetable. Activities start as one-time
              events with flexible times and moderate intensity.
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
            I checked these activities against the timetable.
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
