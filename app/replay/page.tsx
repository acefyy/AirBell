import { InfoPage } from "@/components/InfoPage";
import { seasonReplay } from "@/lib/replay";
import { Replay } from "@/components/Replay";
import { FlightLink } from "@/components/PageFlight";
import { DirectionProvider } from "@/components/foundations/direction/direction";
import { publicMetadata } from "@/lib/site";

export const metadata = publicMetadata(
  "/replay",
  "Lahore air quality replay · AirBell",
  "Explore how a school timetable responds to three months of archived air quality estimates in Lahore.",
);

export default function ReplayPage() {
  return (
    <DirectionProvider locale="en-US">
      <InfoPage
        title="Can a later start beat the smog?"
        intro="We ran the same fictional timetable against 65 weekdays of archived air quality estimates in Lahore. See when a later start helps and when a school needs another option."
      >
        <div className="mt-6">
          <Replay season={seasonReplay()} />
        </div>
        <section>
          <h2>Try a day plan</h2>
          <p>
            In the fictional school demo, select changes, approve a timetable
            and see what families receive.
          </p>
          <FlightLink href="/planner?demo">Open the school demo</FlightLink>
        </section>
      </InfoPage>
    </DirectionProvider>
  );
}
