import type { ReactNode } from "react";
import { noticeHeadings, type NoticeLanguage } from "@/lib/notice-language";
import "./notice-message.css";

export function NoticeMessage({
  body,
  language,
  renderChange,
}: {
  body: string;
  language: NoticeLanguage;
  renderChange?: (line: string) => ReactNode;
}) {
  const [changes, instructions] = noticeHeadings[language];
  return (
    <div className="noticeMessage">
      {body
        .trim()
        .split(/\r?\n(?:[ \t]*\r?\n)+/)
        .map((block, index) => {
          const [heading, ...lines] = block.split(/\r?\n/);
          if (
            !lines.length ||
            (heading !== changes && heading !== instructions)
          ) {
            return (
              <p key={index} className="whitespace-pre-wrap">
                {block}
              </p>
            );
          }
          return (
            <section
              key={index}
              className={
                heading === changes ? "noticeChanges" : "noticeInstructions"
              }
            >
              <h2>{heading}</h2>
              {heading === changes ? (
                <ul>
                  {lines.map((line, i) => (
                    <li key={i}>{renderChange ? renderChange(line) : line}</li>
                  ))}
                </ul>
              ) : (
                <p className="whitespace-pre-wrap">{lines.join("\n")}</p>
              )}
            </section>
          );
        })}
    </div>
  );
}
