import { InfoPage } from "@/components/InfoPage";
import { FlightLink } from "@/components/PageFlight";
import { publicMetadata } from "@/lib/site";

export const metadata = publicMetadata(
  "/terms",
  "Terms of use · AirBell",
  "AirBell provides an air-quality-aware scheduling tool for school staff.",
);

export default function Page() {
  return (
    <InfoPage
      title="Terms of use"
      intro="AirBell provides an air-quality-aware scheduling tool for school staff."
    >
      <section>
        <h2>School responsibilities</h2>
        <p>
          Use accounts and school workspaces you are authorized to access. Keep
          credentials private and review the timetable and each language version
          before publishing a family notice.
        </p>
      </section>
      <section>
        <h2>Forecasts and decisions</h2>
        <p>
          AirBell uses area forecasts, which may differ from conditions at a
          school and may be incomplete. Staff decide whether to change an
          activity. Follow official advisories and your school’s health and
          emergency procedures. AirBell provides planning information and does
          not provide medical advice or diagnose illness.
        </p>
      </section>
      <section>
        <h2>Appropriate use</h2>
        <p>
          Keep student health records and other sensitive personal details out
          of workspace notes, requests and notices. Use the demo for fictional
          data. Do not attempt to access another school’s workspace or disrupt
          the service.
        </p>
      </section>
      <section>
        <h2>Questions</h2>
        <p>
          Contact the maintainers through{" "}
          <FlightLink href="/support">Support</FlightLink>.
        </p>
      </section>
    </InfoPage>
  );
}
