# AirBell

**Can we keep recess on a smog day?**

[Try the school demo](https://airbell.me/planner?demo) · [Explore Lahore's air quality](https://airbell.me/replay) · [Project story](docs/submission.md) · [Read the pilot plan](docs/pilot.md) · [Run locally](#run-locally)

At Willow Grove, both PE and recess could move to noon. The same teacher covers both. Give PE the noon slot and AirBell finds room for recess at 2 pm. Take PE off the list and recess gets noon back.

That's the problem we built AirBell to solve for schools in Punjab. An air quality alert tells staff when to review outdoor activities. A timetable tells them what they can actually change. AirBell checks both, then leaves the decision with the school.

[![Willow Grove School timetable with three outdoor activities up for review](docs/overview.png)](https://airbell.me/planner?demo)

## Try it in a minute

Open the [fictional school](https://airbell.me/planner?demo). You can try the demo without an account.

1. Choose **Preview day plan**. Monday starts with **95 outdoor minutes** at or above the school's review level.
2. Deselect Grade 6 PE. Watch recess move from 2 pm to noon.
3. Select PE again and exclude the main hall. The school can still keep **65 minutes of outdoor play** at lower forecast levels. Assembly needs a separate decision.

| Monday activity | Original time | With the hall available |
| --- | --- | --- |
| Assembly | 7:30 to 8 am | Same time, indoors |
| Grade 6 PE | 8:15 to 9 am | Noon to 12:45 pm |
| Recess | 10:15 to 10:35 am | 2 to 2:20 pm |

After approval, staff can print the daily brief, download a calendar file and share a [family notice](https://airbell.me/notice/sample) in five languages. Families can read it without signing in.

Open **Ask AirBell** at the bottom of the planner sidebar and ask “What if Main hall is closed?” or “Skip Grade 6 PE”. Choose **Scan my timetable** to read a photo or a PDF page and check the activities before importing. Both tools require the server AI key, including in the demo. See the [Copilot guide](docs/guide.md#airbell-copilot) for file formats, limitations and server setup.

## Would moving activities later work all season?

In November 2024, smog-related closures disrupted learning for [almost 16 million children in Punjab](https://www.unicef.org/pakistan/press-releases/over-11-million-children-under-5-peril-they-breathe-toxic-air-punjab-pakistan-unicef). We wanted to know how much a school could change on days it could open.

We ran one fictional timetable against **65 weekdays of hourly air quality estimates for Lahore**, from September through November 2024. Moving activities to different hours saved just **20 flagged minutes**. The biggest change came from letting PE use the hall.

| School timetable | Flagged outdoor minutes | With November changes allowed |
| --- | ---: | ---: |
| Original | 9,845 | 9,845 |
| Change times only | 9,825 | 9,825 |
| Open the hall for assembly and the gym for football | 5,985 | 4,095 |
| Also allow PE in the hall | **4,095** | **1,260** |

The middle column holds November's schedule fixed to test a restriction. The last column lets the planner suggest changes all season. Neither scenario reconstructs school attendance or closure dates.

**What does 58.4% mean?** With November fixed, the final plan removes 5,750 of 9,845 flagged minutes. We count each outdoor activity minute at or above the example school's review level of 101 US AQI. Two classes outside at the same time count separately. These are timetable estimates. We have no measurements of student exposure or health outcomes.

[Download the daily results](docs/lahore-replay.csv) · [Inspect the hourly inputs](lib/lahore.json) · [Read the comparison code](lib/replay.ts)

### Try your own constraints

| Plan the school week | Test a smaller hall |
| --- | --- |
| [![Five days of suggested timetable changes](docs/school-week.png)](https://airbell.me/planner?demo) | [![School simulator with hall capacity, gym capacity and a comparison of outdoor minutes](docs/simulator.png)](https://airbell.me/replay) |
| Choose **Plan my week**. Approve Tuesday's three changes and check Monday. It still needs review. Move ahead a week to see how forecast gaps appear. | Choose **School simulator**. Set hall capacity to 179. The 180 people at assembly no longer fit. PE can still use the room. |

## Two more things to try

### Who still needs a follow-up?

In the [respiratory demo](https://airbell.me/planner?demo=respiratory), choose **Open prevention workflow**. Check staff readiness, record a school-wide observation and assign a role. Save a report without a response to see it in the reminders. Record the response and check what remains open.

The printable summary compares four weeks. A day with no check stays separate from a day with no reports. Reports can repeat, and changes in attendance can affect the numbers. Staff cannot use these counts to diagnose illness, identify an outbreak or establish a cause. Reminders appear inside AirBell. Staff contact the responsible person themselves.

### How do we explain a change to families?

Try [AirBell Learn](https://airbell.me/learn) or [اردو](https://airbell.me/learn?lang=ur). One of the 15 claims is *“A clear sky proves the air is clean.”* Open the explanation, follow the source and share the card with a parent.

In **Classroom**, a teacher enters a show-of-hands count for each question. The class answers three questions, reviews the evidence and tries three new situations. The comparison stays on the page. It shows how the group did in that session. No student names are needed.

## How it works

| Part | Where to look |
| --- | --- |
| Forecast | [Forecast handling](lib/forecast.ts) uses [Open-Meteo](https://open-meteo.com/en/docs/air-quality-api) and [CAMS](https://atmosphere.copernicus.eu/) regional estimates. Conditions at the school can differ. Missing hours stay unknown. |
| Scheduling | [Conflict checks](lib/engine.ts) and the [day planner](lib/day-plan.ts) reserve staff, rooms and time slots. The [week planner](lib/week-plan.ts) and [simulator](lib/simulation.ts) reuse the scheduling rules. |
| Follow-up | [Prevention records](lib/prevention.ts) track unresolved checks. [Impact reports](lib/results.ts) separate approved changes from activities staff confirm took place. |
| Education | [Lesson content and scoring](lib/lessons.ts) link each explanation to its source, including [AirNow](https://www.airnow.gov/aqi/aqi-basics/), [EPA](https://www.epa.gov/pm-pollution/particulate-matter-pm-basics) and [CDC](https://www.cdc.gov/school-health-conditions/chronic/asthma.html). |

The replay uses [2,184 hourly estimates](https://air-quality-api.open-meteo.com/v1/air-quality?latitude=31.52&longitude=74.36&hourly=us_aqi,pm2_5,pm10&timeformat=unixtime&timezone=GMT&start_date=2024-09-01&end_date=2024-11-30) in Pakistan time. [Data license](https://creativecommons.org/licenses/by/4.0/). Local orders and school procedures take priority. Staff must check a room before using it.

## What we'd test at one school

We'd ask a principal in Punjab to let a timetable coordinator run AirBell alongside the school's usual process for two weeks. Each afternoon we'd compare what staff planned with what actually happened. Did recess run? Was the room available? How long did the review take? Could families explain why the time changed?

We haven't run that trial yet. The [pilot plan](docs/pilot.md) explains how we would check the translations, record missed changes and decide what to fix first.

## Run locally

Use Node.js 26 and npm. The demo includes an embedded database and a fictional forecast. No API keys are required.

```sh
git clone https://github.com/acefyy/AirBell.git
cd AirBell
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000) and choose **Try demo**. For a quick check of the scheduling rules and the Lahore totals, run `npm test`.

[School setup and deployment](docs/guide.md) · [Browser tests](docs/guide.md#testing) · [Project credits](docs/guide.md#project-notes)

Built for HackTheCure 2026. Our main track is **Environmental Development**. The staff workflow covers **Disease Detection & Prevention**, and the lessons cover **Health Education & Misinformation**.
