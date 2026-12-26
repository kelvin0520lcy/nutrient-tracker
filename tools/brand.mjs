// The plate, camera corners and yolk share a 100-unit artboard.
// Adaptive launchers can mask the outer 1/5 on every side.
export function mark(adaptive = false) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 100 100">
${adaptive ? "" : '<rect width="100" height="100" fill="#2046AA"/>'}
<g transform="translate(50 50) scale(${adaptive ? 0.67 : 0.94}) translate(-50 -50)">
 <path d="M28 15H23Q15 15 15 23V28 M15 72V77Q15 85 23 85H28 M72 85H77Q85 85 85 77V72" fill="none" stroke="#FFF6E3" stroke-width="6" stroke-linecap="round"/>
 <circle cx="80" cy="20" r="6.3" fill="#FF6043"/>
 <circle cx="50" cy="50" r="31.5" fill="#FFF6E3"/>
 <circle cx="50" cy="50" r="26.7" fill="#2046AA"/>
 <path d="M32 41C33 32 44 26 52 31C57 34 66 32 69 41C71 47 66 51 70 57C74 67 60 74 51 70C44 67 37 71 31 64C24 57 31 49 32 41Z" fill="#FFF9EE"/>
 <circle cx="50" cy="50" r="12.7" fill="#F57A16"/>
 <circle cx="50" cy="48.8" r="11.6" fill="#FFBB13"/>
 <path d="M43 47Q44 43 48 42" stroke="#FFF9EE" stroke-width="2.8" stroke-linecap="round" fill="none"/>
</g></svg>`;
}
