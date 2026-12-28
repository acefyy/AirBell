# AirBell guide

[Back to AirBell](../README.md)

## School setup

1. Choose **Get started**, verify your email and sign in. For local testing, follow the link in the most recent file in `.local/mail/`. These files contain private verification or reset links.
2. Choose the school location, confirm the timezone and set teaching days, operating hours, available rooms and the review threshold. Enter any local restrictions.
3. In **Timetable**, add activities or choose **Import CSV** and download the template. Use ISO dates, 24-hour times and `yes` or `no` for flags. Fix row errors before importing. Each upload accepts up to 200 rows and 200 KB.
4. To join an existing school, a teacher signs up and gives the administrator their account ID before creating a school. The administrator verifies the teacher's identity and grants access in **Settings**. Each account belongs to one school.

Teachers can edit schedules and review changes. Administrators also manage school settings, membership and public notices.

## Planning rules

- **Forecast coverage.** The server requests five days of hourly US AQI, PM₂.₅ and PM₁₀ from [Open-Meteo](https://open-meteo.com/en/docs/air-quality-api), using [CAMS](https://atmosphere.copernicus.eu/) data. [Location search](https://open-meteo.com/en/docs/geocoding-api) uses Open-Meteo and GeoNames. Times display in the school timezone. The server caches forecasts for 15 minutes and rechecks at approval, reusing data up to one minute old. Open dashboards mark data unknown after an hour.
- **Review policy.** Schools can set a threshold between 51 and 101 US AQI. The default is 101. Schools can also set a lower early-years threshold for activities marked ages 3–4. This is a school review policy, with a simulated threshold of 75 in the demo. Staff enter local restrictions, which suspend automated suggestions. Check [AirNow school guidance](https://document.airnow.gov/air-quality-and-outdoor-activity-guidance-for-schools.pdf) and local authorities such as [Punjab EPA](https://aqi.punjab.gov.pk/health-advisory). Check indoor conditions, supervision and capacity before approving an indoor move.
- **Scheduling.** The planner checks the assigned indoor alternative first. For flexible activities it then looks for the nearest free five-minute start with full forecast coverage below the threshold for the entire activity. Fixed activities keep their time. Some activities require a manual decision.
- **Day plans.** High priority activities go first, followed by earlier starts. Each selected change reserves its time or room for subsequent decisions. This approach does not explore every combination. The server checks all selected changes before saving them together. Undo applies to individual decisions. Editing a weekly series affects future occurrences as well.
- **Outdoor time finder.** Choose a duration of 20, 30, 45 or 60 minutes. For each of five dates the finder selects the free interval with the lowest peak AQI below the threshold, preferring earlier ties.
- **Impact.** Concurrent activities count separately. Unknown intervals are excluded and reported separately. The baseline reverses current approvals. Manual edits appear on both sides of the comparison.

## Sharing

The **Daily brief** includes approved changes and pending reviews. Print it or download a calendar snapshot. Calendar times are converted to UTC and pending activities are marked tentative. The exports omit assigned staff and private notes. Review names and locations before sharing, and export again after changes.

**Notices** drafts a message from the selected day's approved changes. The English and Urdu versions use the same link. Staff can edit both, add Urdu activity names ahead of time and open either language directly. Notices include the forecast source and the review threshold used for each activity. Check the text for private information. Publishing makes it readable by anyone with the link. If an approval changes, AirBell warns the administrator. The public link stays active with an outdated notice warning until the administrator chooses **Unpublish**. New approvals for a notice’s day also trigger the warning.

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

## Deployment

Configure PostgreSQL, the public origin, the authentication secret and email delivery before deploying. Install development dependencies for migrations and the build.

```sh
npm ci
npm run migrate
npm run build
npm start
```

For Vercel, use the Next.js preset and run migrations against the target database before deployment. Serve over HTTPS. On supported browsers, choose Install AirBell in the planner sidebar or use the browser’s installation menu. When disconnected, the app displays a reconnect screen. School pages and records are fetched from the server. The demo cookie lasts 24 hours, but demo records persist. Configure backups, data retention and access controls before using school data. Keep student records out of the planner.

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
npm run accounts
npm run accounts:browser
```

These tests create fictional records. Browser tests use local Chrome and write screenshots to `screens/`. Set `CHROME_CHANNEL` to select another installed browser channel or `TEST_URL` for another local origin. Account tests require local email previews.

## Project notes

AirBell was built for the Environmental Development track at HackTheCure 2026. [Dependencies](../package.json) and [locked versions](../package-lock.json) cover the application and test tools. The interface uses adapted open-source components, Remix Icon and Lucide. Inter, Manrope, Caveat and Instrument Serif are self-hosted through Fontsource. The AirBell wordmark and icons come from the supplied brand kit.

AI assisted with development, design, testing and documentation. The schoolyard illustrations were generated with AI. The [scheduling engine](../lib/engine.ts) uses deterministic rules.
