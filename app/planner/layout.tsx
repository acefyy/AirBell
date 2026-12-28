import "@fontsource/instrument-serif/latin-400-italic.css";
import "./account.css";
import "./timetable.css";
import { Suspense } from "react";
import { DirectionProvider } from "@/components/foundations/direction/direction";

export default function PlannerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <DirectionProvider locale="en-US">
      <Suspense>{children}</Suspense>
    </DirectionProvider>
  );
}
