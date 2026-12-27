export default function Campus() {
  return (
    <svg
      className="campus"
      viewBox="0 0 1600 640"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden
    >
      <defs>
        <g id="tree">
          <path fill="#367777" d="M-3 0h6v-77h-6z" />
          <path fill="#369789" d="M0-146C-20-144-57-24 0-32Q57-24 0-146" />
          <path fill="#65b495" d="M0-146C-21-144-55-27 0-32Z" />
        </g>
        <g id="window">
          <rect width="30" height="44" fill="#567d98" />
          <path stroke="#d4e3ec" strokeWidth="3" d="M15 0v44M0 14h30" />
          <path stroke="#fff" strokeWidth="6" d="M-4 46h38" />
        </g>
        <g id="cloud" fill="white">
          <path d="M0 0q12-19 48-16 20-47 65-34 45-90 125-28 20 18 23 40 55-14 78 20Q395-21 404 0Z" />
        </g>
      </defs>
      <g opacity=".78">
        <use href="#cloud" transform="translate(-85 135)" />
        <use href="#cloud" transform="translate(1280 103) scale(.9)" />
        <use href="#cloud" transform="translate(1090 185) scale(.38)" />
      </g>
      <path
        fill="#bddded"
        d="M0 268Q180 187 416 331T890 300T1290 281Q1488 177 1600 211V640H0Z"
      />
      <path
        fill="#94cbc9"
        d="M0 367Q289 241 580 411T1100 354T1600 294V640H0Z"
      />
      <path
        fill="#6ab4ad"
        d="M0 394Q350 365 602 479T1200 402T1600 370V640H0Z"
      />
      <path fill="#a7d4a0" d="M0 485Q971 414 1600 460V640H0Z" />
      <g transform="translate(0 273)">
        <path fill="#fcf3dd" d="M0 14H409V231H0Z" />
        <path fill="#abc7d5" d="M0 14H409V34H0Z" />
        <path fill="#426896" d="M0-35H370L426 18H0Z" />
        <path fill="#254e7b" d="M0 10H426V21H0Z" />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <g key={i}>
            <use href="#window" x={i * 58 + 12} y="56" />
            <use href="#window" x={i * 58 + 12} y="142" />
          </g>
        ))}
        <path fill="#d09d72" d="M80 0l108-81L287 0v237H80Z" />
        <path fill="#ffeac6" d="M106 0l87-82L280 0v237H106Z" />
        <path
          stroke="#345784"
          strokeWidth="16"
          fill="none"
          d="M86 7l107-98L300 7"
        />
        <path fill="#345784" d="M147 237v-82a46 46 0 0192 0v82" />
        <circle
          fill="white"
          cx="193"
          cy="34"
          r="37"
          stroke="#587891"
          strokeWidth="6"
        />
        <path
          fill="none"
          stroke="#345784"
          strokeWidth="5"
          d="M193 8v26l18 9M193-92v-86"
        />
        <path fill="#2674da" d="M196-178q32-14 70 4l-2 36q-36-18-68-3Z" />
      </g>
      <path fill="#7fbe91" d="M0 500Q365 532 720 508T1600 490V640H0Z" />
      <path fill="#deebce" d="M160 510Q455 564 646 640H314Q291 554 160 510" />
      <g fill="none" stroke="white" strokeWidth="5">
        <path d="M1230 510V390h214v120M1444 390l52 107h-52M1110 523l470 32" />
      </g>
      {[
        [-5, 539, 2],
        [73, 535, 1.45],
        [343, 522, 1.1],
        [418, 503, 1.6],
        [484, 512, 0.9],
        [1182, 504, 1],
        [1510, 519, 1.6],
        [1591, 526, 2.3],
      ].map(([x, y, k]) => (
        <use
          key={x}
          href="#tree"
          transform={"translate(" + x + " " + y + ") scale(" + k + ")"}
        />
      ))}
      <path
        fill="#438f79"
        d="M0 517Q300 531 492 640H0ZM1600 528Q1369 514 1082 640H1600Z"
      />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
        <g key={i} fill={i % 2 ? "#286f68" : "#398673"}>
          <circle cx={i * 45} cy={557 + i * 16} r="60" />
          <circle cx={1600 - i * 50} cy={565 + i * 13} r="66" />
        </g>
      ))}
      <g stroke="#527997" fill="none" strokeWidth="3" strokeLinecap="round">
        {[
          [390, 83],
          [437, 56],
          [1230, 124],
          [1265, 143],
        ].map(([x, y]) => (
          <path key={x} d={"M" + x + " " + y + "q9-2 15 7 4-11 15-12"} />
        ))}
      </g>
    </svg>
  );
}
