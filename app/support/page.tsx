import { InfoPage } from "@/components/InfoPage";
import { FlightLink } from "@/components/PageFlight";
import { publicMetadata } from "@/lib/site";

export const metadata = publicMetadata(
  "/support",
  "Support · AirBell",
  "Get help with AirBell or report a problem to the project maintainers.",
);

export default function Page() {
  return (
    <InfoPage
      title="Support"
      intro="Get help with AirBell or report a problem to the project maintainers."
    >
      <section>
        <h2>Help with a school workspace</h2>
        <p>
          Start with your school administrator for access, timetable changes and
          family notices. For a published notice, check the school name and
          contact that school through its usual channels.
        </p>
      </section>
      <section>
        <h2>Report a website problem</h2>
        <p>
          Open an{" "}
          <a href="https://github.com/acefyy/AirBell/issues">
            AirBell GitHub issue
          </a>{" "}
          with the page and steps to reproduce it. GitHub issues are public.
          Keep account details, student information and private notice links out
          of the report.
        </p>
      </section>
      <section>
        <h2>Private or privacy requests</h2>
        <p>
          For school data, contact your school administrator directly. For
          project-level requests, ask the maintainers on GitHub for a private
          contact channel before sharing details.
        </p>
      </section>
      <section>
        <h2>Explore AirBell</h2>
        <p>
          Read the{" "}
          <FlightLink href="/notice/sample">sample family notice</FlightLink> or
          open the{" "}
          <a href="https://github.com/acefyy/AirBell/blob/main/docs/guide.md">
            school setup guide
          </a>
          .
        </p>
      </section>
    </InfoPage>
  );
}
