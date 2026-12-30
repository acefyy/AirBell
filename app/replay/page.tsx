import { InfoPage } from "@/components/InfoPage";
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
        title="One school day, 65 forecasts"
        intro="What happens to assembly, PE and recess on a smoggy day? Pick a weekday, then change the available rooms or local rules."
      >
        <div className="mt-6">
          <Replay />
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
