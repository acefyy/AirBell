# AirBell

AirBell helps schools decide when to hold outdoor activities. It checks the timetable against hourly air quality forecasts, then looks for an available indoor space or a time with a lower forecast. Staff decide which changes go on the timetable.

![AirBell showing the hourly forecast, three activities awaiting review and open times for the week at a fictional school](docs/overview.png)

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
