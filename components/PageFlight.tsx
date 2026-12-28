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

  const reset = useCallback(() => {
    window.clearTimeout(timer.current);
    pending.current = null;
    if (scene.current) delete scene.current.dataset.phase;
  }, []);

  const arrive = useCallback(() => {
    const node = scene.current;
    if (node?.dataset.phase !== "holding") return;
    window.clearTimeout(timer.current);
    node.dataset.phase = "leaving";
    timer.current = window.setTimeout(reset, 700);
  }, [reset]);

  const cross = useCallback(() => {
    const navigate = pending.current;
    const node = scene.current;
    if (!navigate || !node) return;
    pending.current = null;
    node.dataset.phase = "holding";
    window.clearTimeout(timer.current);
    // If a request stalls, expose the destination's own loading/retry UI.
    timer.current = window.setTimeout(arrive, 2200);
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
      timer.current = window.setTimeout(arrive, 2200);
    }
    if (pathname !== "/planner") arrive();
  }, [pathname, arrive]);

  useEffect(() => {
    // Cancel a pending click if the user traverses history mid-flight.
    window.addEventListener("popstate", reset, true);
    return () => {
      window.removeEventListener("popstate", reset, true);
      reset();
    };
  }, [reset]);

  return (
    <DepartContext.Provider value={depart}>
      <ArriveContext.Provider value={arrive}>{children}</ArriveContext.Provider>
      <div
        className="pageFlight"
        aria-hidden="true"
        ref={scene}
        onAnimationEnd={(event) => {
          if (!(event.target instanceof SVGSVGElement)) return;
          const layer = event.target.dataset.layer;
          if (layer === "sky" && event.animationName === "flightCover") cross();
          if (layer === "mist" && event.animationName === "flightClear")
            reset();
        }}
      >
        <FlightScene />
      </div>
    </DepartContext.Provider>
  );
}
