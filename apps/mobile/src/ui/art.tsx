import Svg, { Circle, Path, G, Ellipse, Rect } from "react-native-svg";

// Original two-colour diner crockery and breakfast illustration.
export function Plate({ size = 122 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 160 152" accessible={false}>
      <Ellipse cx="79" cy="85" rx="67" ry="62" fill="#E4D5B9" />
      <Circle
        cx="78"
        cy="75"
        r="68"
        fill="#FFFEF5"
        stroke="#1C4194"
        strokeWidth="3"
      />
      <Circle
        cx="78"
        cy="75"
        r="61"
        stroke="#224AB0"
        strokeWidth="8"
        strokeDasharray="2.8 6"
        fill="none"
      />
      <Circle
        cx="78"
        cy="75"
        r="53"
        stroke="#2144A0"
        strokeWidth="1.6"
        fill="#FFF3CE"
      />
      <G rotation={-21} origin="78,75">
        <Path
          d="M38 60 C20 45 46 26 64 29 C92 26 110 39 98 58 L98 94 Q98 102 90 102 L46 102 Q38 102 38 94Z"
          fill="#B34A1C"
          stroke="#622D1B"
          strokeWidth="2"
        />
        <Path
          d="M43 56 C24 40 57 29 72 33 C94 35 103 46 93 56 L93 93 H43Z"
          fill="#F6AA44"
        />
        <Path
          d="M49 61 Q38 49 57 41 M84 57 L86 86 M52 86H64"
          fill="none"
          stroke="#CF6B1C"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </G>
      <Path
        d="M58 56 C51 72 33 72 40 90 Q48 108 68 102 C82 115 105 104 105 88 C114 71 98 64 91 57 Q77 38 58 56Z"
        stroke="#C38232"
        strokeWidth="2"
        fill="#FFFFF8"
      />
      <Circle
        cx="72"
        cy="77"
        r="17"
        fill="#FFB600"
        stroke="#E88316"
        strokeWidth="2"
      />
      <Path
        d="M61 74 Q63 67 70 66"
        stroke="white"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
      <Path
        d="M92 114 Q118 111 121 85 Q106 84 92 114 M98 109 Q89 91 104 91 Q108 96 98 109"
        fill="#3C713C"
      />
      <Circle
        cx="114"
        cy="65"
        r="13"
        fill="#EB4625"
        stroke="#9A321B"
        strokeWidth="1.8"
      />
      <Circle cx="110" cy="61" r="2.5" fill="#FFB598" />
      <Path
        d="M111 48 L116 56 L123 55 L117 60 L115 66 L113 59 L105 59 L113 55Z"
        fill="#266341"
      />
      <Path
        d="M126 23 L136 8 M136 30 L152 26 M21 119 L7 126"
        stroke="#E04425"
        strokeLinecap="round"
        strokeWidth="3"
      />
    </Svg>
  );
}
export type IconName =
  "Diary" | "Saved" | "Week" | "More" | "Add" | "Back" | "Next" | "Goals";
const paths: Record<IconName, string> = {
  Diary: "M4 6h16v15H4z M8 3v6 M16 3v6 M4 11h16 M9 15h5",
  Saved: "M6 3h12v18l-6-4-6 4z",
  Week: "M3 20h18 M6 16V9 M12 16V4 M18 16v-5",
  More: "M4 6h16 M4 12h16 M4 18h16",
  Add: "M3 7h4l2-3h6l2 3h4v13H3Z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  Back: "M15 5l-7 7 7 7",
  Next: "M9 5l7 7-7 7",
  Goals: "M12 2v5 M12 17v5 M2 12h5 M17 12h5",
};
export function Icon({
  name,
  tint = "#192934",
  size = 23,
}: {
  name: IconName;
  tint?: string;
  size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
      {name === "Goals" && (
        <Circle
          cx="12"
          cy="12"
          r="8"
          stroke={tint}
          fill="none"
          strokeWidth="2"
        />
      )}
      <Path
        d={paths[name]}
        fill="none"
        stroke={tint}
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </Svg>
  );
}
export function Checks() {
  return (
    <Svg height={10} width="100%" accessible={false}>
      {Array.from({ length: 65 }, (_, i) => (
        <Rect
          key={i}
          x={i * 10}
          y={i % 2 ? 5 : 0}
          width={10}
          height={5}
          fill="#244DA8"
        />
      ))}
    </Svg>
  );
}
