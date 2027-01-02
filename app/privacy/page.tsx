import { InfoPage } from "@/components/InfoPage";
import { FlightLink } from "@/components/PageFlight";
import { publicMetadata } from "@/lib/site";

export const metadata = publicMetadata(
  "/privacy",
  "Privacy policy · AirBell",
  "How AirBell handles account, workspace and public notice data.",
);

export default function Page() {
  return (
    <InfoPage
      title="Privacy policy"
      intro="How AirBell handles account, workspace and public notice data."
    >
      <section>
        <h2>Account and workspace data</h2>
        <p>
          AirBell stores account details, school settings and location, staff
          membership, timetables, scheduling decisions and prevention checklists
          so staff can use the planner. Keep student names, diagnoses and
          medical details out of AirBell. Prevention records are intended for
          school-wide status. Staff can record attendance totals, respiratory
          report counts, forecast peaks, responsible roles and action outcomes.
          These records stay in the staff workspace. AirBell Learn keeps group
          practice scores in the open page only.
        </p>
      </section>
      <section>
        <h2>Public notices and exports</h2>
        <p>
          Anyone with a published notice link can read it. Check each language
          for private information before publishing. Staff can withdraw a
          notice. Copies that people have already downloaded or shared can still
          exist.
        </p>
      </section>
      <section>
        <h2>Ask AirBell</h2>
        <p>
          On-device mode reads timetable pages and interprets questions in your
          browser. When configured, Groq AI is the default for signed-in school
          members. You can switch to on-device mode before sending. Groq
          receives your question, up to three previous Groq questions and dates,
          or the selected page image and date when you send a scan. Remove
          student names, health details and other sensitive information first.
          AirBell saves only the activities you import and the changes you
          approve in the workspace. Pasted timetable text is processed on your
          device.
        </p>
      </section>
      <section>
        <h2>Service providers and cookies</h2>
        <p>
          The hosted app uses Vercel and PostgreSQL. We use Vercel Web Analytics
          to count visitors and page views. School coordinates and location
          searches are sent to Open-Meteo for forecasts and geocoding. Resend
          handles account emails and optional staff digests. Sign-in and demo
          cookies maintain sessions. The demo cookie lasts 24 hours, and demo
          workspace records may remain after it expires.
        </p>
      </section>
      <section>
        <h2>Access, corrections and deletion requests</h2>
        <p>
          Ask your school administrator about workspace records. For account or
          privacy requests, use the contact options on{" "}
          <FlightLink href="/support">Support</FlightLink>. Keep sensitive
          information out of public issues and initial messages.
        </p>
      </section>
    </InfoPage>
  );
}
