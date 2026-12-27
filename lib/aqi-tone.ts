export function tone(q: number | null) {
  return q === null
    ? "unknown"
    : q <= 50
      ? "good"
      : q <= 100
        ? "moderate"
        : q <= 150
          ? "sensitive"
          : q <= 200
            ? "bad"
            : q <= 300
              ? "very-unhealthy"
              : "hazardous";
}
