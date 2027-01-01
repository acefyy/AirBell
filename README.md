# AirBell

**Can we keep recess on a smog day?** AirBell helps schools in Punjab plan around outdoor air pollution. A school coordinator can move activities to hours with lower forecast pollution or to a suitable room, while keeping recess and PE on the timetable. Staff approve each change.

**Environmental Development** · [Check the 65-day results](docs/lahore-replay.csv) · [Run the demo](#run-the-demo) · [Review the pilot plan](docs/pilot.md#two-week-school-trial)

**What changes for students?** In the fictional Monday demo, the school can keep all 20 minutes of recess and 45 minutes of PE outside by moving both below its forecast review threshold. Even if the hall is unavailable, those 65 minutes can move. The 30-minute assembly still needs a decision. [UNICEF Pakistan](https://www.unicef.org/pakistan/press-releases/over-11-million-children-under-5-peril-they-breathe-toxic-air-punjab-pakistan-unicef) explains why children's developing lungs are particularly vulnerable to polluted air. The intended benefit is fewer outdoor sessions during high pollution while preserving physical activity. Exposure and health effects have yet to be measured.

**What does the timetable add?** [AirNow's flag program](https://www.airnow.gov/air-quality-flag-program/) helps schools recognize pollution levels and adjust activity. AirBell handles a scheduling problem that follows. When PE and recess both need the same teacher at noon, approving PE moves recess to 2 pm. Deselect PE and recess gets noon again. [See how the planner reserves each slot](lib/day-plan.ts).

**How would it reach a school?** We would approach one Punjab principal through a local school network and invite the timetable coordinator to a two-week shadow trial. The coordinator can import the existing timetable, print a staff brief and show families a draft in their preferred language. Families need no account. Our first development priority would be the room or staffing constraint that most often prevents a proposed change. No school partnership or completed pilot is claimed.

![AirBell showing the outdoor schedule and three suggested changes at a fictional school](docs/overview.png)

## Environmental Development · Can schools just move recess later?

In November 2024, smog-related school closures disrupted learning for almost 16 million children in Punjab, according to [UNICEF Pakistan](https://www.unicef.org/pakistan/press-releases/over-11-million-children-under-5-peril-they-breathe-toxic-air-punjab-pakistan-unicef). On days when schools can open, staff still need to decide what to do with each outdoor session.

In our Lahore simulation, changing start times alone removed **20 of 9,845 flagged outdoor minutes** across 65 weekdays. With a suitable hall and gym, including permission to use the hall for PE, the same timetable dropped to **4,095 flagged minutes**, a reduction of **5,750 minutes (58.4%)**. Both comparisons keep November changes paused.

A flagged minute is one scheduled minute of an outdoor activity at or above the example school's review level of 101 US AQI. Two simultaneous activities count separately. The result depends on room access. With standard rooms alone, 63 of 64 initially flagged days still had some flagged time.

| Timetable | Flagged outdoor minutes with November changes paused | Without the simulated pause |
| --- | ---: | ---: |
| Original | 9,845 | 9,845 |
| Change times only | 9,825 | 9,825 |
| Add hall for assembly and gym for football | 5,985 | 4,095 |
| Also allow PE in the hall | 4,095 | 1,260 |

Each row uses the same fictional schedule, staff conflicts and hourly estimates. The pause freezes the original schedule for November as a stress test. It makes no assumptions about actual attendance. The totals describe scheduling opportunities, with no measured change in personal exposure or health.

1. Open the [season comparison](http://localhost:3000/replay). Select **Nov** and toggle the simulated pause. Download the daily CSV to check the totals.
2. Choose **Full season** and **Inspect 2 Sep with indoor PE**. Turn off **Main hall suitable for PE**. The 45-minute PE period returns to the flagged total. Recess still needs a decision in both cases.
3. In the [school demo](http://localhost:3000/planner?demo), open **Preview day plan**. Exclude **Main hall** to simulate a failed room check. Approve the remaining changes and print the brief. The assembly stays under review.

The [comparison code](lib/replay.ts) runs the same [day planner](lib/day-plan.ts) as the school workspace. Run `npm test` to reproduce the archive totals and check approval behavior.

[Environmental Development pitch and demo sequence](docs/pitch.md) · [Methods and archive](#lahore-replay-and-implementation-checks) · [Development credits](docs/guide.md#project-notes)

## Explore the main workflow and supporting tools

| Workflow | Try it locally | What to check |
| --- | --- | --- |
| Environmental Development | [Lahore historical replay](http://localhost:3000/replay) or [Standard demo](http://localhost:3000/planner?demo) → Impact | Compare 20 September, 10 October and 15 November 2024. Toggle room availability and a simulated local restriction. |
| Health Education & Misinformation | [AirBell Learn](http://localhost:3000/learn) | Pick Students, Families or Staff. Answer three claims, review the sources and try three new questions. |
| Disease Detection & Prevention | [Respiratory demo](http://localhost:3000/planner?demo=respiratory) → Open prevention workflow | Enter fictional attendance and reports, choose a responsible role and action, then check the four-week view. |

The [field review guide](docs/pilot.md) includes staff, family, translation and health review tasks. These are proposed evaluations. No school pilot or professional endorsement is claimed.

## A Monday at Willow Grove

At this fictional school, the forecast puts **95 minutes of outdoor activities** at or above the school's review threshold of 101 US AQI. The first opening below the threshold is noon. PE and recess both fit there, but they need the same staff.

| Activity | Original schedule | Proposed change |
| --- | --- | --- |
| Morning assembly | 07:30–08:00 outside | Same time in the main hall |
| Grade 6 PE | 08:15–09:00 | 12:00–12:45 outside |
| Morning recess | 10:15–10:35 | 14:00–14:20 outside |

Open **Preview day plan** and deselect PE. Recess moves to noon because the slot is free again. With all three changes selected, **0 outdoor minutes** fall at or above the threshold. Every activity keeps its original duration.

Approvals change only that day. Staff can undo a decision, print the **Daily brief** or download a calendar file. Administrators can edit and publish a separate notice for families.

The landing page compares three scenarios using the same planning engine, with a preview of flagged and retained activity minutes. **No indoor rooms** leaves the assembly for staff review when there is nowhere to move it. **Respiratory prevention** compares two outdoor clubs at the same forecast hour with different school review thresholds. Open **Prevention** to check staff readiness, record a school-wide observation and track follow-up. Then approve a change and publish a family notice. Staff can add Spanish, French, Arabic or Urdu versions to the same link.

## Three ways to check the demo

1. **Environmental Development** — In the standard day plan, 30 flagged minutes move indoors and 65 shift to a lower forecast. With fictional group sizes, that removes **7,550 scheduled participant-minutes** from flagged outdoor periods (30 × 180 + 45 × 30 + 20 × 40). Deselect PE to leave 45 minutes flagged and reduce the change to 6,200 participant-minutes. Open the daily brief after approval to print the result. The same person can attend multiple activities. Missing group sizes suppress the weighted estimate for affected changes. Forecast gaps suppress the full comparison.
2. **Health Education & Misinformation** — Open the [sample family notice](http://localhost:3000/notice/sample) and expand **Why did the plan change?** Try the three true-or-false questions, check each explanation against its source and switch languages. Answers stay in the open page and reset on a language change. The score reflects current answers after retries.
3. **Disease Detection & Prevention** — In the respiratory demo, open **Prevention**. Fictional staff observations show reports on two of four matched weekdays versus one of four the previous week. Save Monday's observation and record follow-up. Unchecked days never count as days without reports. The comparison counts days, cannot identify an outbreak and does not attribute symptoms to pollution.

## Lahore replay and implementation checks

A [report hosted by UNICEF Pakistan](https://www.unicef.org/pakistan/media/7456/file/State-of-Children-Report%20Final%20%282%29.pdf.pdf#page=72) documents disruption to schooling during Punjab’s November 2024 smog. The replay applies a fictional school timetable to 65 weekdays drawn from [2,184 hourly values](lib/lahore.json) downloaded from [Open-Meteo](https://air-quality-api.open-meteo.com/v1/air-quality?latitude=31.52&longitude=74.36&hourly=us_aqi,pm2_5,pm10&timeformat=unixtime&timezone=GMT&start_date=2024-09-01&end_date=2024-11-30). It uses [CAMS global atmospheric modelling](https://atmosphere.copernicus.eu/) through Open-Meteo ([model resolution and attribution](https://open-meteo.com/en/docs/air-quality-api), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). School hours are displayed in Pakistan time. Neither campus measurements nor actual opening dates are available. The November restriction is an illustrative default. Replay is isolated from live approvals.

In **Impact**, mark what ran after the activity ends. A completed indoor move requires staff confirmation of a room check. Weekly and monthly summaries show implementation separately from planned time changes. Days without full forecast coverage are excluded from comparisons, and days without an archived decision may fall outside the available forecast. The classroom field lets the planner distinguish classes with different staff and no shared resources.

The longer lessons are in English. Family notices have a separate five-language practice quiz. Group practice stores totals in the open page only. The staff timeline counts reports, which may include repeat reports, and shows rates only for days with both counts and attendance. It cannot identify a cause.

## Evidence and a proposed school pilot

[AirNow’s school guidance](https://www.airnow.gov/publications/activity-guides/air-quality-and-outdoor-activity-guidance-for-schools/) explains how schools can adjust outdoor activities. [CDC guidance](https://www.cdc.gov/school-health-conditions/chronic/asthma.html) describes school support for asthma management. [EPA guidance](https://www.epa.gov/indoor-air-quality-iaq/introduction-indoor-air-quality) explains indoor pollution sources. Schools set their own review policies. The fictional thresholds illustrate scheduling choices.

For a two-week pilot, ask one school coordinator to compare each morning’s original and approved timetable, then log which changes actually ran and why others fell through. Track retained activity time, forecast gaps, staff review time and outstanding follow-ups. Invite families to explain the change in their preferred language and flag confusing translations. Review results with school staff before expanding. This pilot has not been run.

## Run the demo

The demo uses an embedded database and a fictional forecast. No account or API keys are needed. To run it with Node.js 26 and npm, use the following commands.

```sh
git clone https://github.com/acefyy/AirBell.git
cd AirBell
npm ci
npm run dev
```

Open [AirBell](http://localhost:3000) and choose **Try demo**. Each visit starts a fresh copy of Willow Grove School.

## How AirBell counts minutes

AirBell counts the part of each outdoor activity that overlaps a forecast hour at or above the school's threshold. It compares both timetables against the same forecast. Missing data is marked unknown and requires review.

Live forecasts come from [Open-Meteo](https://open-meteo.com/en/docs/air-quality-api) and [CAMS](https://atmosphere.copernicus.eu/). They cover an area, so conditions on campus can differ. The totals describe scheduled time. They cannot measure personal exposure or predict health outcomes. Local orders take priority.

[School setup and deployment](docs/guide.md) · [Running tests](docs/guide.md#testing) · [Planning rules](docs/guide.md#planning-rules)
