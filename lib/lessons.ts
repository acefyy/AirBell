const aqi = "https://www.airnow.gov/aqi/aqi-basics/";
const particles =
  "https://www.epa.gov/pm-pollution/particulate-matter-pm-basics";
const indoor =
  "https://www.epa.gov/indoor-air-quality-iaq/introduction-indoor-air-quality";
const source = "https://open-meteo.com/en/docs/air-quality-api";
const schools =
  "https://www.airnow.gov/publications/activity-guides/air-quality-and-outdoor-activity-guidance-for-schools/";
const asthma =
  "https://www.cdc.gov/school-health-conditions/chronic/asthma.html";
export const lessons = [
  {
    role: "Students",
    topic: "What you can see",
    claim: "A clear sky proves the air is clean.",
    answer: false,
    reason:
      "Some particles are too small to see. Check the local air quality report with an adult before deciding where to play.",
    url: particles,
    check: "Can tiny particles be present on a clear morning?",
    correct: true,
  },
  {
    role: "Students",
    topic: "Reading the scale",
    claim: "On the US AQI scale, a bigger number means worse air quality.",
    answer: true,
    reason:
      "The US Air Quality Index turns pollution levels into a number. A higher number means more concern. Compare values on the same scale.",
    url: aqi,
    check: "On the same US AQI scale, is 140 better than 80?",
    correct: false,
  },
  {
    role: "Students",
    topic: "A change of venue",
    claim: "Every room has clean air.",
    answer: false,
    reason:
      "Smoke and pollution can also be inside. Ask your teacher which space the school checked for your activity.",
    url: indoor,
    check: "Should staff check the hall before moving PE inside?",
    correct: true,
  },
  {
    role: "Families",
    topic: "Checking a screenshot",
    claim: "A regional model gives an exact reading at the playground.",
    answer: false,
    reason:
      "Check the source, date, location and scale. A model estimates a wider area. A campus monitor can give a different value.",
    url: source,
    check: "Can a school monitor and an area forecast disagree?",
    correct: true,
  },
  {
    role: "Families",
    topic: "Two clubs, one forecast",
    claim: "Two clubs can have different review rules at the same time.",
    answer: true,
    reason:
      "In our example a club with extra precautions uses 75 and another uses 101. At 88 US AQI only the first crosses its review threshold. These are example school rules.",
    url: schools,
    check:
      "At 88 US AQI, have both the 75 and 101 review thresholds been reached?",
    correct: false,
  },
  {
    role: "Families",
    topic: "Sensitive groups",
    claim: "A US AQI of 125 affects everybody equally.",
    answer: false,
    reason:
      "AirNow places 101 through 150 in the category for sensitive groups. A shared forecast cannot tell you how one person will feel. Follow school and individual care instructions.",
    url: aqi,
    check: "Does 110 US AQI fall in the sensitive groups category?",
    correct: true,
  },
  {
    role: "Staff",
    topic: "Keeping activities",
    claim: "Every flagged activity must be cancelled.",
    answer: false,
    reason:
      "Check local orders first. Where allowed, review timing, duration, intensity and the suitability of available rooms. Verify the plan with supervising staff.",
    url: schools,
    check:
      "Where local rules allow, can a school consider changing an activity’s time?",
    correct: true,
  },
  {
    role: "Staff",
    topic: "Forecast gaps",
    claim: "A missing forecast is enough to clear a session.",
    answer: false,
    reason:
      "Missing hours leave the forecast incomplete. Verify the relevant time and location using current local guidance before making a decision.",
    url: source,
    check: "Is an absent reading equivalent to zero US AQI?",
    correct: false,
  },
  {
    role: "Staff",
    topic: "Reports and causes",
    claim:
      "Staff should follow the school response plan when symptoms are reported.",
    answer: true,
    reason:
      "Follow the school’s procedures and applicable individual plans. A school-wide observation cannot establish a diagnosis or identify a trigger.",
    url: asthma,
    check: "Can one report establish that pollution caused a symptom?",
    correct: false,
  },
] as const;

export function lessonScore(role: string, answers: boolean[], after: boolean) {
  const set = lessons.filter((l) => l.role === role);
  return set.filter((l, i) => answers[i] === (after ? l.correct : l.answer))
    .length;
}
