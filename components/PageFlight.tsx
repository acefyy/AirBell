"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  type ComponentProps,
  type ReactNode,
} from "react";
import { FlightScene } from "./FlightScene";

type Depart = (navigate: () => void, returning?: boolean) => void;
const DepartContext = createContext<Depart>((navigate) => navigate());
const ArriveContext = createContext(() => {});
export const useDeparture = () => useContext(DepartContext);

// The planner gets its content after the route commits. Keep the sky up
// during that first request, including when the result is a sign-in form.
export function usePageReady(ready: boolean) {
  const arrive = useContext(ArriveContext);
  useLayoutEffect(() => {
    if (ready) arrive();
  }, [ready, arrive]);
}

export function FlightLink({
  href,
  ...props
}: Omit<ComponentProps<typeof Link>, "href" | "onNavigate"> & {
  href: string;
}) {
  const router = useRouter();
  const depart = useDeparture();
  return (
    <Link
      {...props}
      href={href}
      onNavigate={(event) => {
        if (location.pathname + location.search === href) return;
        event.preventDefault();
        depart(() => router.push(href), href === "/");
      }}
    />
  );
}

function motionAllowed() {
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function PageFlight({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const scene = useRef<HTMLDivElement>(null);
  const previousPath = useRef(pathname);
  const pending = useRef<(() => void) | null>(null);
  const timer = useRef<number>(0);
  const launchStarted = useRef<number | null>(null);

  const reset = useCallback(() => {
    window.clearTimeout(timer.current);
    pending.current = null;
    if (scene.current) delete scene.current.dataset.phase;
  }, []);

  const leave = useCallback(() => {
    const node = scene.current;
    if (!node || !["launching", "holding"].includes(node.dataset.phase || ""))
      return;
    window.clearTimeout(timer.current);
    node.dataset.phase = "leaving";
    timer.current = window.setTimeout(reset, 700);
  }, [reset]);

  const arrive = useCallback(() => {
    const node = scene.current;
    if (node?.dataset.phase === "launching") {
      if (!motionAllowed()) return reset();
      // Let the plane finish its approach even when hydration is very fast.
      launchStarted.current ??= performance.now();
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(
        leave,
        Math.max(0, 540 - (performance.now() - launchStarted.current)),
      );
    } else if (node?.dataset.phase === "holding") {
      leave();
    }
  }, [leave, reset]);

  const cross = useCallback(() => {
    const navigate = pending.current;
    const node = scene.current;
    if (!navigate || !node) return;
    pending.current = null;
    node.dataset.phase = "holding";
    window.clearTimeout(timer.current);
    // If a request stalls, expose the destination's own loading/retry UI.
    timer.current = window.setTimeout(arrive, 22000);
    navigate();
  }, [arrive]);

  const depart: Depart = useCallback(
    (navigate, returning = false) => {
      const node = scene.current;
      if (!node || !motionAllowed()) return navigate();
      if (node.dataset.phase === "leaving") return navigate();
      if (node.dataset.phase) return;
      node.dataset.direction = returning ? "back" : "forward";
      node.dataset.phase = "entering";
      pending.current = navigate;
      // Also works when a browser suppresses animation events in a hidden tab.
      timer.current = window.setTimeout(cross, 600);
    },
    [cross],
  );

  useLayoutEffect(() => {
    const changed = previousPath.current !== pathname;
    previousPath.current = pathname;
    const node = scene.current;
    // Browser Back/Forward already committed. Start at the covered frame
    // before paint instead of delaying history traversal.
    if (changed && node && !node.dataset.phase && motionAllowed()) {
      node.dataset.direction = pathname === "/" ? "back" : "forward";
      node.dataset.phase = "holding";
      timer.current = window.setTimeout(arrive, 22000);
    }
    if (node?.dataset.phase === "launching")
      launchStarted.current ??= performance.now();
    if (pathname === "/planner") return;

    // Wait for the eager landing artwork on the first visit. A slow asset
    // can continue loading after a bounded wait.
    if (
      node?.dataset.phase === "launching" &&
      document.readyState !== "complete" &&
      motionAllowed()
    ) {
      window.addEventListener("load", arrive, { once: true });
      const deadline = window.setTimeout(arrive, 2500);
      return () => {
        window.removeEventListener("load", arrive);
        window.clearTimeout(deadline);
      };
    }
    arrive();
  }, [pathname, arrive]);

  useEffect(() => {
    // Cancel a pending click if the user traverses history mid-flight.
    window.addEventListener("popstate", reset, true);
    return () => {
      window.removeEventListener("popstate", reset, true);
      window.clearTimeout(timer.current);
    };
  }, [reset]);

  return (
    <DepartContext.Provider value={depart}>
      <ArriveContext.Provider value={arrive}>
        <div
          className="pageFlight"
          aria-hidden="true"
          data-phase="launching"
          ref={scene}
          onAnimationEnd={(event) => {
            if (!(event.target instanceof SVGSVGElement)) return;
            const layer = event.target.dataset.layer;
            if (layer === "sky" && event.animationName === "flightCover")
              cross();
            if (layer === "mist" && event.animationName === "flightClear")
              reset();
          }}
        >
          <FlightScene />
        </div>
        <noscript>
          <style>{".pageFlight[data-phase] { display: none; }"}</style>
        </noscript>
        {children}
      </ArriveContext.Provider>
    </DepartContext.Provider>
  );
}
