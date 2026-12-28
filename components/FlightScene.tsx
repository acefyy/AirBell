// The scalloped edges extend beyond both sides while the route changes.
const bank =
  "M96 -4 C140 41 158 124 98 171 C180 175 212 287 140 341 C190 410 138 509 72 512 C156 566 169 629 117 687 C179 709 192 772 165 804 L1316 804 C1369 758 1364 690 1312 654 C1426 614 1417 460 1315 432 C1373 387 1364 292 1292 270 C1375 240 1389 137 1328 91 Q1370 49 1353 -4Z";
const puff =
  "M0 109C0 84 26 66 53 70C51 27 84 0 123 0C159 0 182 18 193 49C223 35 252 47 262 74C290 67 318 84 318 109Q318 128 291 128H25Q0 128 0 109Z";

function CloudLayer({ layer }: { layer: "mist" | "breeze" | "sky" }) {
  return (
    <svg
      className="flightBank"
      data-layer={layer}
      viewBox="0 0 1400 800"
      preserveAspectRatio="none"
    >
      {layer === "sky" ? (
        <>
          <defs>
            <linearGradient id="flightSky" x1="0" y1="0" x2=".35" y2="1">
              <stop stopColor="var(--deep)" />
              <stop offset=".42" stopColor="var(--blue)" />
              <stop offset="1" stopColor="var(--color-sky-300)" />
            </linearGradient>
            <linearGradient id="flightMist" x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="var(--color-white)" stopOpacity=".65" />
              <stop offset="1" stopColor="var(--color-white)" stopOpacity="0" />
            </linearGradient>
            <radialGradient id="sunlit" cx=".78" cy=".1" r=".58">
              <stop stopColor="var(--color-sky-200)" stopOpacity=".48" />
              <stop
                offset="1"
                stopColor="var(--color-sky-200)"
                stopOpacity="0"
              />
            </radialGradient>
            <clipPath id="skyEdge">
              <path d={bank} />
            </clipPath>
          </defs>
          <path d={bank} fill="url(#flightSky)" />
          <path d={bank} fill="url(#sunlit)" />
          <g clipPath="url(#skyEdge)" fill="url(#flightMist)">
            <g className="flightDistant">
              <g transform="translate(222 144) scale(.64)" opacity=".28">
                <path className="flightPuff" d={puff} />
              </g>
              <g transform="translate(911 469) scale(.76)" opacity=".35">
                <path className="flightPuff" d={puff} />
              </g>
              <g transform="translate(700 195) scale(.31)" opacity=".26">
                <path className="flightPuff" d={puff} />
              </g>
            </g>
            <g className="flightNear">
              <g transform="translate(-130 460) scale(2.1)" opacity=".55">
                <path className="flightPuff" d={puff} />
              </g>
              <g transform="translate(902 54) scale(1.92)" opacity=".38">
                <path className="flightPuff" d={puff} />
              </g>
              <g transform="translate(680 651) scale(2.5)" opacity=".62">
                <path className="flightPuff" d={puff} />
              </g>
              <g transform="translate(135 707) scale(1.75)" opacity=".4">
                <path className="flightPuff" d={puff} />
              </g>
            </g>
          </g>
        </>
      ) : (
        <path d={bank} fill="currentColor" />
      )}
    </svg>
  );
}

export function FlightScene() {
  return (
    <>
      <CloudLayer layer="mist" />
      <CloudLayer layer="breeze" />
      <CloudLayer layer="sky" />
      <div className="flightCruise">
        <div className="flightCourse">
          <svg
            className="flightWake"
            viewBox="0 0 620 240"
            preserveAspectRatio="none"
            fill="none"
          >
            <path
              d="M-5 136C152 31 278 222 366 128C427 63 322 44 329 105C337 174 503 176 620 95"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray="7 11"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          <svg
            className="flightGleam"
            viewBox="0 0 360 200"
            fill="currentColor"
          >
            <path
              d="M0 -14 Q1 -1 10 0Q1 1 0 14Q-1 1 -10 0Q-1 -1 0 -14"
              transform="translate(60 44)"
            />
            <path
              d="M0 -14 Q1 -1 10 0Q1 1 0 14Q-1 1 -10 0Q-1 -1 0 -14"
              transform="translate(289 115) scale(.67)"
            />
            <circle cx="80" cy="32" r="2.4" />
            <circle cx="277" cy="132" r="2" />
          </svg>
          <div className="flightPlane">
            <svg viewBox="-112 -73 224 146" fill="none">
              <defs>
                <linearGradient id="paperLight" x1="0" y1="0" x2=".25" y2="1">
                  <stop stopColor="currentColor" />
                  <stop offset="1" stopColor="var(--color-blue-100)" />
                </linearGradient>
                <linearGradient id="paperShade" x1="0" y1="1" x2=".6" y2=".1">
                  <stop stopColor="var(--color-blue-400)" />
                  <stop offset="1" stopColor="var(--color-blue-200)" />
                </linearGradient>
              </defs>
              <path
                d="M-106 -17h32M-87 -7h22M-105 14h28"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                opacity=".78"
              />
              <path d="M-102 -52 103 -8 -60 4Z" fill="currentColor" />
              <path d="M-60 4 103 -8 -43 42Z" fill="url(#paperShade)" />
              <path d="M-43 42 -27 17 103 -8Z" fill="var(--deep)" />
              <path d="M-27 17 -93 68 103 -8Z" fill="url(#paperLight)" />
              <path
                d="M-60 4 103 -8 -27 17"
                stroke="currentColor"
                strokeWidth="1.5"
              />
            </svg>
          </div>
        </div>
      </div>
    </>
  );
}
