## Inspiration

It’s 7 a.m. The air quality forecast is in. A student has one question. **Do we still get recess?**

In November 2024, [UNICEF Pakistan](https://www.unicef.org/pakistan/press-releases/over-11-million-children-under-5-peril-they-breathe-toxic-air-punjab-pakistan-unicef) reported that smog closures disrupted learning for almost 16 million children in Punjab. On days schools stay open, how can teachers protect time for play while avoiding the most polluted hours?

## What AirBell does

[AirBell](https://airbell.me/) helps schools in Punjab decide which outdoor activities to move, bring indoors or leave in place on a smog day. A coordinator reviews the options and decides what to approve. Teachers get a printable plan. Families can read a notice in their preferred language without creating an account.

**Try the [school demo](https://airbell.me/planner?demo).** At our fictional school, noon looks better for both PE and recess. They need the same teacher. Open **Preview day plan** and deselect PE. Recess gets noon. Select PE again and recess moves to 2 p.m. The children keep all 20 minutes of play.

Open **Ask AirBell** in the sidebar and ask **“What if Main hall is closed?”** PE and recess can still move, but assembly needs a staff decision. The school can see the trade-off before changing a single activity.

**Scan my timetable** turns a photo, PDF page or pasted text into a draft. Staff check entries and resolve conflicts before importing. Use a sample without student details in the demo.

## How we built it

We built AirBell with Next.js, React, TypeScript and PostgreSQL. We use [Open-Meteo](https://open-meteo.com/en/docs/air-quality-api) and CAMS forecasts to check each outdoor activity against the school’s review level, hour by hour.

Ask AirBell uses Groq to interpret questions and extract timetable entries. The planner applies school rules and rechecks staff, rooms, classes and hours before approval. Local restrictions take priority. Missing forecasts trigger manual review.

Families can also check common air quality claims in [AirBell Learn](https://airbell.me/learn). The [prevention workflow](https://airbell.me/planner?demo=respiratory) lets staff record school-wide breathing concerns and assign follow-up without collecting student names or making a diagnosis.

## Challenges we ran into

Two reasonable suggestions could double-book a teacher. We now reserve shared resources as we build the plan and recalculate whenever staff change a selection.

## What we learned

We expected changing start times to do most of the work. Our [Lahore replay](https://airbell.me/replay) surprised us.

We ran a fictional timetable across 65 weekdays using historical air quality estimates. We counted outdoor activity minutes at or above the school’s example review level of 101 US AQI. We held November’s timetable fixed to simulate a restriction.

- The original schedule had **9,845 flagged outdoor minutes**.
- Changing start times alone removed **20 minutes** across the entire period.
- Allowing assembly and PE in a suitable hall and football in a gym brought the total down to **4,095 minutes**, a **58.4% reduction**.

The biggest difference came from which rooms staff could actually use. These [daily results](https://github.com/acefyy/AirBell/blob/main/docs/lahore-replay.csv) describe a simulated schedule. We haven’t measured what children breathed or whether illness changed.

## What’s next

We’d run a [two-week pilot](https://github.com/acefyy/AirBell/blob/main/docs/pilot.md) alongside one Punjab school’s usual process. We’d compare planning time, track which activities ran as approved and address the most common obstacle before inviting another school.

_AI helped with development, design, testing, documentation and media production. AirBell’s scheduling decisions use deterministic rules._
