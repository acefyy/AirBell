// Small pen and paper details shared by the landing page.
export function Underline() {
  return (
    <svg
      className="inkLine"
      viewBox="0 0 330 21"
      aria-hidden="true"
      preserveAspectRatio="none"
    >
      <path
        d="M4 14 Q135 -5 325 8 Q238 6 105 18"
        pathLength="1"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
export function Glide() {
  return (
    <svg className="glide" viewBox="0 0 360 158" aria-hidden="true">
      <path
        className="trail"
        d="M-8 46C46 12 122 22 143 72S66 124 105 75S219 151 305 57"
        stroke="#1e65bd"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="6 8"
        fill="none"
      />
      <g className="fold">
        <path fill="#2159bb" d="M-26 0 -46 -39 35 0 -46 31 -26 6Z" />
        <path fill="#7eaffd" d="M-46 -39 35 0 -28 -6Z" />
        <path fill="#184491" d="M-28 -6 35 0 -26 13Z" />
        <path fill="#f1f9ff" d="M-17 2 35 0 -26 13Z" />
        <path fill="#3778ed" d="M-46 31 -17 2 35 0Z" />
        <path
          stroke="#c2dcff"
          strokeWidth="1.4"
          d="M-46 -39 35 0 -17 2"
          fill="none"
        />
      </g>
    </svg>
  );
}
export function PromptArrow() {
  return (
    <svg viewBox="0 0 86 56" aria-hidden="true">
      <path
        pathLength="1"
        d="M81 4 C96 42 31 22 49 12 C65 4 57 42 5 48 M15 35 Q8 41 5 48 L21 52"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}
export function Conversations() {
  return (
    <svg className="conversations" viewBox="0 0 277 151" aria-hidden="true">
      <path
        d="M1 118Q40 143 75 96 T150 86 T276 35"
        fill="none"
        stroke="#75a5db"
        strokeWidth="2"
        strokeDasharray="5 6"
      />
      <g className="bubbleOne">
        <path
          d="M46 70C40 4 166 -14 171 51Q179 103 100 103L73 121L75 99Q52 96 46 70"
          fill="#deedff"
          stroke="#3b82f6"
          strokeWidth="2"
        />
        <path
          d="M88 52C84 28 128 22 123 47C120 58 103 53 108 68"
          stroke="#245bca"
          strokeWidth="8"
          strokeLinecap="round"
          fill="none"
        />
        <circle cx="110" cy="81" r="4.2" fill="#245bca" />
      </g>
      <g className="bubbleTwo">
        <path
          fill="#2563eb"
          d="M134 87 C142 40 233 55 224 103 Q221 122 207 124L211 145L187 131C165 132 129 120 134 87"
        />
        <path
          d="M164 91l11 12 23 -21"
          fill="none"
          stroke="white"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <path
        d="m35 48-14-2m20-9L24 24m26 6L44 14M232 82l13-4m-16-6 9-10"
        stroke="#2271dd"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SchoolBell() {
  return (
    <svg
      aria-hidden="true"
      className="littleBell"
      viewBox="0 0 106 94"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M44 27C39 14 54 9 57 24" />
      <path
        d="M23 68C39 53 24 26 51 24C76 22 69 52 85 61Q88 68 76 69L31 74Q20 75 23 68Z"
        fill="var(--bell-paper)"
      />
      <path d="M43 74Q54 93 64 71M38 58C42 51 37 39 46 34M24 27L14 18M19 40L5 38M73 22L81 11M82 34L98 29" />
    </svg>
  );
}
