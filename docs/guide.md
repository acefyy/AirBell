# AirBell guide

[Back to AirBell](../README.md)

## School setup

1. Choose **Get started**, verify your email and sign in. For local testing, follow the link in the most recent file in `.local/mail/`. These files contain private verification or reset links.
2. Choose the school location, confirm the timezone and set teaching days, operating hours, available rooms and the review threshold. Enter any local restrictions.
3. In **Timetable**, add activities or choose **Import CSV** and download the template. Use ISO dates, 24-hour times and `yes` or `no` for flags. Fix row errors before importing. Each upload accepts up to 200 rows and 200 KB.
4. To join an existing school, a teacher signs up and gives the administrator their account ID before creating a school. The administrator verifies the teacher's identity and grants access in **Settings**. Each account belongs to one school.

Teachers can edit schedules and review changes. Administrators also manage school settings, membership and public notices.

In **Overview → Forecast**, open **Forecast details** for the data source, update time and guidance. Choose **Refresh forecast** to reload the forecast and schedule for your school.

## AirBell Copilot

Choose **Ask AirBell** in the sidebar footer. On a phone, open **Menu** first. Send a question with Enter. Shift+Enter starts a new line. Use **Adjust rooms** to try other exclusions, or attach a timetable with the paperclip. The conversation stays in memory while you work on the same day and schedule. **New chat** clears it. The demo uses the same AI service as school accounts.

The chat handles one day at a time. Try “What needs review?”, “What if Main hall is closed tomorrow?” or “Skip Grade 6 PE”. Skip leaves the activity unchanged and reserves its existing time. Check the date, exclusions and activities in the answer. Expand an activity to see why AirBell suggested a change. Choose **Review day plan** to select changes for approval. **Back to chat** returns to the conversation without saving or changing the selected day. Approving the plan opens that date in Overview.

Use **Scan my timetable** or the paperclip to select **Photo or image**, **PDF document** or **Paste timetable**. Attach a JPG, PNG, WebP or PDF up to 8 MB, or paste up to 16,000 characters. For a PDF, select the page to send. Check the preview and press **Scan timetable**. Review up to 60 activities in the chat, correct missing or misread fields and fix conflicts before confirming the import. Keep student names, health records and other sensitive details out of messages and attachments.

### Server configuration

Set `GROQ_API_KEY` on the server and redeploy. Locally use `.env.local` and restart the server. The key enables chat and timetable extraction in school and demo workspaces. Without the key, Ask AirBell reports that it needs configuration. The rest of the planner remains available.

Groq receives the current question, up to three previous exchanges with dates and brief results, or the selected timetable page or pasted text and date. The browser computes schedule results. Staff review and approve every change. The school database does not store raw attachments or chat messages.

Demo traffic uses your API quota. Each server instance allows six requests a minute per member or demo workspace, with a combined limit of 30 demo requests a minute per instance. Set project spending limits and deployment-wide rate limits before opening a public demo.

The npm dev and build scripts copy the PDF.js worker from installed packages into `public/scanner`. Run `node tests/copilot-browser.mjs` against a running local server to check both tools. Set `TEST_URL` when using another port.

## Review the school day

Start in **Overview**. **Activities** shows the current times and proposed changes. Select a row to edit the activity. Choose **Preview day plan** to approve changes together, or **Review individually** to decide one at a time. Open **Why this change?** for the reason behind a suggestion.

Choose **Forecast** to see hourly air quality and upcoming reviews. **Find time** shows available times for a new activity. After saving, check its new time in **Activities**. The **Timetable** includes indoor sessions as well.

## Plan a school week

Choose **Plan my week** in **Overview** or in the **Week** view of **Timetable**. The week starts on Monday and uses the school’s timezone. Use the arrows to browse weeks or **This week** to return. The demo opens on Monday 28 December 2026 with a fictional five-day forecast.

The arrows beside the minutes compare your current timetable with all remaining proposals. Week totals include only days with full coverage of upcoming outdoor sessions. An uncovered session stays available for manual review. **Refresh forecast** updates live school data. A local restriction pauses suggestions.

Open a date to check activities, exclude rooms and approve changes. Only that date changes. Returning without approving discards the draft. Room exclusions from an approval stay in the weekly preview until you close it. For lasting room blocks, use **Settings**. Select **Open day** to see a completed schedule, print the brief or prepare a separate notice. Use **Review** to undo individual changes.

## Planning rules

- **Forecast coverage.** The server requests five days of hourly US AQI, PM₂.₅ and PM₁₀ from [Open-Meteo](https://open-meteo.com/en/docs/air-quality-api), using [CAMS](https://atmosphere.copernicus.eu/) data. [Location search](https://open-meteo.com/en/docs/geocoding-api) uses Open-Meteo and GeoNames. Times display in the school timezone. The server caches forecasts for 15 minutes and rechecks at approval, reusing data up to one minute old. Open dashboards mark data unknown after an hour.
- **Review policy.** Schools can set a threshold between 51 and 101 US AQI. The default is 101. Schools can also set a lower respiratory threshold for activities marked extra precautions. This is a school review policy, with a simulated threshold of 75 in the demo. Staff enter local restrictions, which suspend automated suggestions. Check [AirNow school guidance](https://document.airnow.gov/air-quality-and-outdoor-activity-guidance-for-schools.pdf) and local authorities such as [Punjab EPA](https://aqi.punjab.gov.pk/health-advisory). Check indoor conditions, supervision and capacity before approving an indoor move.
- **Scheduling.** The planner checks the assigned indoor alternative first. For flexible activities it then looks for the nearest free five-minute start with full forecast coverage below the threshold for the entire activity. Fixed activities keep their time. Some activities require a manual decision.
- **Day plans.** In **Preview day plan**, select any unsuitable rooms under **Exclude rooms from this plan**. The planner recalculates alternatives and the server rechecks those exclusions at approval. This choice applies to that proposal only. Use Schedule settings for ongoing closures. High priority activities go first, followed by earlier starts. Each selected change reserves its time or room for subsequent decisions. This approach does not explore every combination. The server checks all selected changes before saving them together. Undo applies to individual decisions. Editing a weekly series affects future occurrences as well.
- **Outdoor time finder.** Choose a duration of 20, 30, 45 or 60 minutes. For each of five dates the finder selects the free interval with the lowest peak AQI below the threshold, preferring earlier ties.
- **Impact.** Concurrent activities count separately. Unknown intervals are excluded and reported separately. The baseline reverses current approvals. Manual edits appear on both sides of the comparison.

## Planning with groups and rooms

The optional CSV column `cohort` corresponds to **Class or group**. Give each class, staff member and room a consistent name. For a move into an occupied interval, both activities must have distinct known classes and staff. Matching activity names or matching assigned spaces still block the move. The general time finder has no class context and uses entirely free intervals.

Use **Impact** to compare weeks or calendar months. The latest active approval on each day supplies its original model run and school policy for both versions of the timetable. Other days use the current forecast. A school can mark a change as carried out, changed or cancelled, and clear an entry by selecting Unconfirmed. Changed and cancelled results flag linked notices for review. Administrators review and publish the revised message separately.

The **Prevention** timeline keeps the first available school-hours forecast peak saved for each day. Missing peaks remain unknown until a covered save. Responsibility is a role assignment within the workspace and sends no message. Follow school procedures independently. See the [field review guide](pilot.md).

Choose **Extra precautions** on the timetable to see activities marked for extra precautions. The day plan counts retained time only for selected indoor moves and reschedules. The Impact page shows approved changes with the review policy used for each respiratory activity.

Use **Settings → Schedule** to set an optional capacity and multiple unavailable dates and recurring full weekdays per indoor alternative. Enter group size including staff in the activity editor or the optional `groupSize` CSV column. When a room has a capacity, suggested moves require a known group size that fits. These checks apply to recommendations. Staff verify room conditions and manual bookings.

For weekly activities, select **Only** followed by the date to edit or cancel one occurrence. A saved exception becomes an independent activity. Leaving the box clear edits the series.

## Respiratory prevention

Open **Prevention** to see flagged outdoor activities and missing forecast coverage for the selected day. Mark staff readiness checks and save the day’s school-wide observation. When someone reports breathing symptoms, the screen prompts staff to use their school’s health procedures and existing asthma action plans. Record follow-up when the school has responded. Seven-day history shows which days still need follow-up. Keep names, diagnoses and medical details in the school’s existing systems.

AirBell supports asthma flare-up prevention and response to reported symptoms. AQI forecasts describe environmental conditions, and symptom reports can have many causes. See [CDC asthma guidance for schools](https://www.cdc.gov/school-health-conditions/chronic/asthma.html) and [AirNow school activity guidance](https://document.airnow.gov/air-quality-and-outdoor-guidance-for-schools.pdf).

### Follow-up reminders and printing

The oldest open report appears in notifications. Open **Prevention** to see all unresolved days through today, including days outside the four-week chart. A report stays open until someone records the school response. Choosing **Further action needed** keeps the reminder open even after staff respond. The assigned role receives no automatic message.

Save the day's check before choosing **Print prevention summary**. The printout includes the selected day, the four weeks ending on that day and open tasks through today. Keep it with staff. A checked day with no reports counts in the weekly comparison. An unchecked day does not. Missing counts stay unknown. The rate uses only days with both counts and attendance. A person can be reported more than once.

## Classroom lessons

Open [Learn](http://localhost:3000/learn) in English or [Urdu](http://localhost:3000/learn?lang=ur). Choose Students, Families or Staff. For a group, select **Classroom**, enter the class size and ask everyone to vote on each claim. Record the number who chose True. After the explanations, count Yes votes on three new questions. Use the same group for both rounds.

For ten students there are 30 possible correct answers per round. A change from 18 to 30 correct answers is a change from 60% to 100%, or 40 percentage points. Different questions can vary in difficulty. The comparison describes one session and cannot measure long-term learning.

Open a claim and choose **Share card** or **Copy card link**. The link includes the card ID and language. Student answers and school records stay out of the link. Ask a fluent Urdu speaker to review the wording before using it in a school.

## Sharing

The **Daily brief** includes approved changes and pending reviews. Print it or download a calendar snapshot. Calendar times are converted to UTC and pending activities are marked tentative. The exports omit assigned staff and private notes. Review names and locations before sharing, and export again after changes.

**Notices** drafts a message from the selected day's approved changes. Notices start in English. Use **Add translation** to add Spanish, French, Arabic or Urdu, then review and edit the translated message. Families can switch between published languages on the same link. Notices include the forecast source and the review threshold used for each activity. Check the text for private information. Publishing makes it readable by anyone with the link. If an approval changes, AirBell warns the administrator. The public link stays active with an outdated notice warning. Use **Needs review** to see the changes. **Update notice** regenerates the message and selected translations, replacing custom edits. Review the text and choose **Publish update** to keep the same link. If no approvals remain, choose **Unpublish**. New approvals for a notice’s day also trigger the warning.

## Configuration

Use [the environment template](../.env.example) for local configuration. Keep secrets in `.env.local` or the hosting provider's secret settings. Restart after changing them.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string for a hosted instance |
| `BETTER_AUTH_URL` | Exact public HTTPS origin, including the port if needed |
| `BETTER_AUTH_SECRET` | Random server secret of at least 32 bytes |
| `RESEND_API_KEY` | Server key for verification and password reset messages |
| `RESEND_FROM` | Sender address on a verified domain |
| `AIRBELL_LOCAL_DB` | Optional directory for an isolated local database |

Without `DATABASE_URL`, local development uses embedded PostgreSQL in `.local/airbell` and generates `.local/secret`. Only one process can use each local database. Stop the server before running a separate migration or seed command.

With both email settings empty, localhost uses private email previews with the embedded database. Hosted deployments need both email settings. Verification links last one hour. Password reset links expire after 30 minutes and work once. A successful reset signs out existing sessions.

## Optional morning emails

Apply the database migration and configure Resend. Set `CRON_SECRET` to a random private value and schedule an authenticated POST to `/api/digest` every 15 minutes with the `Authorization: Bearer <secret>` header. Keep the secret in the scheduler and server environment. Staff can opt in or out under **Daily brief**. The delivery window starts an hour before opening on teaching days in the school’s timezone. A failed send releases its reservation for the next run. Local email preview writes to `.local/mail/`. Demo schools are excluded.

## Deployment

Configure PostgreSQL, the public origin, the authentication secret and email delivery before deploying. Install development dependencies for migrations and the build.

```sh
npm ci
npm run migrate
npm run build
npm start
```

For Vercel, use the Next.js preset and run migrations against the target database before deployment. Serve over HTTPS. On supported browsers, choose Settings → App installation → Install AirBell or use the browser’s installation menu. When disconnected, the app displays a reconnect screen. School pages and records are fetched from the server. The demo cookie lasts 24 hours, but demo records persist. Configure backups, data retention and access controls before using school data. Keep student records out of the planner.

## School impact simulator

Open **School simulator** on the replay page. The simulator repeats four outdoor sessions and two fixed classes across the selected weekdays in Lahore. Start times and shared staff follow the sample school. Change the number of people in each session, its duration, the school's hours and review level, room capacity, and permission to move activities. The opening and closing ranges keep the original timetable inside the school day.

The two bars compare the original and proposed schedules using the same inputs. A smaller group can fit in a room that was previously unavailable. A change in group size can also affect participant-minutes even if the schedule stays the same. The simulator multiplies each session's reduction in flagged minutes by that session's group size, then adds the results. A person who attends two sessions can count in both.

The month and November pause apply to both comparisons. Custom settings stay in the open page and leave the standard replay, daily inspector and live school records unchanged. The simulation CSV includes daily totals and inputs. Zero room capacity indicates an unavailable room. Incomplete days have blank result cells. These estimates do not measure air quality indoors, attendance or health outcomes.

## Testing

```sh
npm run check
npm run lint
npm test
npm run build
```

Start a disposable local server with email previews enabled. In a second terminal, run the browser and account suites in sequence.

```sh
npm run browser
npm run browser:tracks
node tests/education-browser.mjs
node tests/simulator.mjs
node tests/week-browser.mjs
npm run accounts
npm run accounts:browser
```

These tests create fictional records. Browser tests use local Chrome and write screenshots to `screens/`. Set `CHROME_CHANNEL` to select another installed browser channel or `TEST_URL` for another local origin. Account tests require local email previews.

## Project notes

AirBell was built for HackTheCure 2026. The respiratory scenario connects Environmental Development, Health Education & Misinformation, and Disease Detection & Prevention through one school decision. [Dependencies](../package.json) and [locked versions](../package-lock.json) cover the application and test tools. The interface uses adapted open-source components, Remix Icon and Lucide. Inter, Manrope, Caveat and Instrument Serif are self-hosted through Fontsource. The AirBell wordmark and icons come from the supplied brand kit.

AI assisted with development, design, testing and documentation. The schoolyard illustrations were generated with AI. The [scheduling engine](../lib/engine.ts) uses deterministic rules.
