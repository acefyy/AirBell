# AirBell

AirBell helps schools plan outdoor time around hourly air quality forecasts. Staff review proposed changes, approve individual occurrences or a coordinated day plan and publish notices for families. Created for HackTheCure 2026, Environmental Development.

## Run locally

Use recent Node.js and npm. Development was tested on Windows with Node 26.13.1 and npm 11.20.

```sh
npm ci
npm run dev
```

Open the localhost URL printed by Next.js. The local demo and local account previews run without API keys. Start scripts run the Drizzle migration. Without DATABASE_URL, AirBell uses embedded PostgreSQL in .local/airbell and a generated auth secret in .local/secret. These files are ignored by Git. Run one process per database. Stop the server before migrating or seeding. Set AIRBELL_LOCAL_DB to isolate another local directory.

## Judge walkthrough

1. Choose **Try demo**. Each visit creates a separate fictional Willow Grove School in Okara, Pakistan. Monday, December 28, 2026 is a fixed simulation in Asia/Karachi. No external forecast service is required.
2. Open **Timetable**. Monday has 95 flagged outdoor minutes. Choose **Review** and approve moving assembly into the main hall after checking the space. **Impact** should show 95 minutes reduced to 65.
3. Review Grade 6 PE. The first suggestion preserves 45 minutes by moving PE to noon. Reject, undo, then approve. Decisions affect one occurrence. Editor changes affect the weekly series.
4. In **Notices**, draft a message from approved changes, check every line, then publish. Open the link in a private window. Try print or PDF, then unpublish to revoke access. WhatsApp opens a share screen. Nothing is sent automatically. Withdraw obsolete notices manually if the timetable changes.
5. Download the CSV template from **Timetable**. Retain headers, ISO dates, 24-hour times and yes/no flags. Import up to 200 rows and 200 KB at once. Correct flagged rows first. Types include Assembly, Recess, Sports, Physical education, Classroom, Event and Custom.

## Planning a day

- Open **Preview day plan** from Overview or Review. High priority activities are evaluated first, then earlier starts. Each selected proposal reserves its room or time before the next one is evaluated. Deselect a change to recalculate the rest. Individual reviews still show standalone alternatives.
- On the fictional Monday, the plan moves assembly to the Main hall, PE to noon and recess to 14:00. This changes modeled outdoor minutes at or above 101 US AQI from 95 to 0. The server rechecks the selected proposals against one forecast before saving them together. Undo any individual change in Review.
- **Outdoor time finder** checks five dates from the selected date for a free 20, 30, 45 or 60 minute interval. It minimizes peak US AQI on a five minute grid, preferring earlier ties. Select an interval to prefill an activity, then review and save it.
- **Daily brief** shows the selected school day with previous times, approved changes and unresolved reviews. Print or save a PDF, or download an .ics calendar snapshot. Calendar events use school-local times converted to UTC and pending reviews are tentative. The exports omit assigned staff and private notes. Review activity names and room details before distributing a brief. Re-export after changes.
- **Parent notices** creates a draft from approved changes on the selected date. All previous notices remain listed. If an included approval changes, a warning appears and sharing controls are disabled. Existing public links remain accessible until an administrator unpublishes them.

## Accounts and deployment

Choose **Get started**, open the verification email, and sign in. Use **Forgot password?** to reset a password. Search for a city or enter coordinates and an IANA timezone manually. Confirm location, days, hours, indoor spaces, policy and restrictions. Teachers sign up separately and share the displayed account ID with their administrator before creating a school. Administrators can grant or revoke access in Settings. Verify identity independently. Each user belongs to at most one school. Unverified users cannot access a school. Accounts created before email verification was enabled can request a link after entering their credentials.

### Email delivery

Set `RESEND_API_KEY` and `RESEND_FROM` on the server. Use an address on a verified Resend domain such as `AirBell <hello@notify.yourschool.org>`. Set `BETTER_AUTH_URL` to the public HTTPS origin, including any nonstandard port. Use .env.local for local secrets and restart after changes. The key is only used by the server. Disable link tracking on the sending domain to keep account tokens out of click tracking.

On localhost with embedded PostgreSQL and neither Resend setting, account emails go to the private `.local/mail/` folder. Open the latest JSON file and follow its `url` locally. These files contain sensitive links. Keep them private and delete them after testing. No messages are sent externally in this mode. Hosted and partially configured environments require both settings. Verification links expire in one hour. Reset links expire after 30 minutes, work once and revoke existing sessions after the password changes.

For hosted Node.js or Vercel, provision PostgreSQL such as Neon. Set DATABASE_URL to the secure connection string, BETTER_AUTH_URL to the exact public origin and BETTER_AUTH_SECRET to a securely generated random secret of at least 32 bytes. See .env.example. Keep credentials outside Git. Install development dependencies for migrations and build. Run `npm run migrate` against the intended database, then `npm run build`. Use `npm start` on a conventional Node host or the Next.js preset on Vercel. Serve over HTTPS for clipboard and installation support. The manifest supports installation where available. Scheduling requires server access.

`npm run seed` stores a reference fixture under school ID example. The demo creates private copies using the same seed function. Demo cookies last 24 hours. Records persist and published links remain available until withdrawn. Configure retention, abuse limits, backups and identity verification before real school use.

## Method and limitations

- [Open-Meteo](https://open-meteo.com/en/docs/air-quality-api) supplies hourly US AQI and particulate concentrations in µg/m³ from [CAMS](https://atmosphere.copernicus.eu/). [Location search](https://open-meteo.com/en/docs/geocoding-api) uses Open-Meteo and GeoNames. Check provider attribution and usage terms before hosting. The model covers an area. Conditions on campus can differ.
- The server requests five days in UTC, validates units and spacing, and uses Luxon to interpret local times. Retrieval time is displayed. The process cache lasts 15 minutes with one-minute reuse at approval. Open workspaces mark data unknown after an hour. Refresh for updated forecasts. Missing, stale or partial coverage requires staff review.
- [AirNow school guidance](https://document.airnow.gov/air-quality-and-outdoor-guidance-for-schools.pdf) informs the planning rules. The default review threshold of 101 US AQI is a conservative product choice. Schools can lower it to 51. National scales differ. Consult the [Punjab dashboard](https://aqi.punjab.gov.pk/) and [advisories](https://aqi.punjab.gov.pk/health-advisory) or local authorities. Staff must enter restrictions. Active restrictions suspend suggestions. Closure orders override plans.
- The engine prefers the assigned indoor alternative, then the nearest unoccupied same-day five-minute start below the threshold throughout. Fixed events cannot shift. When no alternative fits and the peak is at most 150, staff can consider lighter activity with breaks. Otherwise review manually. Check indoor air, supervision and room capacity independently. Priority informs staff judgment. Day plans reserve slots sequentially and do not search every possible combination.
- Impact sums overlap minutes per outdoor activity for each known interval meeting the threshold. Concurrent activities count separately. Unknown intervals contribute no assumed minutes and incomplete activities are counted separately. Both schedules use one displayed forecast and policy. Active approvals are reversed for the baseline. Manual edits apply to both sides. Preserved minutes sum durations moved indoors or rescheduled. History saves decision-time forecasts and totals. Modeled schedule minutes cannot establish personal exposure or health effects.
- Better Auth records, school memberships and publications have separate tables. Each school's timetable, policies, drafts, decisions and snapshots form a versioned JSONB document. Transactional writes check the version. Long histories would benefit from separate indexed tables and snapshot deduplication. Keep student information out of the app. Administrators must check editable public text before publishing.

## Verification

```sh
npm run check
npm run lint
npm test
npm run build
```

With a disposable server running on localhost port 3000, run `npm run browser`, `npm run accounts`, and `npm run accounts:browser`. Run the account suites separately with local email preview enabled. They refuse to send to live recipients. Set TEST_URL for another local origin. Tests create fictional records. Browser checks use Playwright with local Chrome or CHROME_CHANNEL and write screenshots into screens/. Account checks cover registration, verification, resend, sign-in, password recovery, session revocation, school isolation and teacher permissions.

## Credits

OpenAI Codex assisted with implementation, interface design, original SVG artwork, tests and documentation. The deterministic planner makes no runtime AI calls. Schedules and forecasts in demo mode are synthetic. Dependencies and versions are listed in package.json and package-lock.json. Main libraries include Next.js, React, TypeScript, Tailwind CSS, React Aria Components, Remix Icon, Lucide, Recharts, Better Auth, Resend, Drizzle, pg, PGlite, Zod, Papa Parse and Luxon. The planner adapts free [BoardUI components](https://www.boardui.com/components) for navigation, cards, tables, forms and dialogs. The air quality chart uses Recharts.

The supplied AirBell Breeze Bell 1.1 kit provides the wordmark and web icons. Inter, Manrope, Caveat and Instrument Serif are self-hosted via Fontsource under the SIL Open Font License. The morning and afternoon schoolyard panoramas are original AI-generated illustrations. The interactive landing page uses the same fictional timetable and forecast as the demo.
