// Scenery drawn for places that have no photo yet. Each one is worked out from the place's name, so it never changes.
// It is an illustration, and is described as one: it never pretends to show the real place.
type Kind = "peaks" | "lake" | "hills" | "beach" | "forts" | "temple" | "city" | "harbour";
const KIND: Record<string, Kind> = {
  srinagar: "lake", leh: "peaks", shimla: "peaks", darjeeling: "hills", munnar: "hills", ooty: "hills", rishikesh: "lake", goa: "beach", puducherry: "beach", kochi: "harbour",
  jaipur: "forts", udaipur: "forts", hyderabad: "forts", hampi: "temple", mamallapuram: "temple", varanasi: "temple", bangkok: "temple", dubai: "city", singapore: "city",
};
const SKY: Record<Kind, [string, string, string]> = {
  peaks: ["#14306e", "#6c86c4", "#f6c6a4"], lake: ["#1a3a78", "#8c7fb8", "#ffb48c"], hills: ["#17466a", "#6fb0a8", "#ffe0a6"], beach: ["#27427f", "#f08a6c", "#ffd59a"],
  forts: ["#3d2a63", "#d56a5c", "#ffc47e"], temple: ["#2c2a66", "#c9688a", "#ffc08a"], city: ["#0b1a44", "#4b4a9a", "#f0906e"], harbour: ["#173b6b", "#5fa0b4", "#ffd2a0"],
};
const LAND: Record<Kind, string[]> = {
  peaks: ["#7f90bd", "#4a5f95", "#22386b", "#0f2047"], lake: ["#8a86b4", "#4d5890", "#25366a", "#101f45"], hills: ["#5f9c8c", "#38766a", "#1d5450", "#0f3638"], beach: ["#a8657a", "#5c4a7c", "#27406f", "#142c54"],
  forts: ["#a3505c", "#74365a", "#47224c", "#27163a"], temple: ["#8c4a78", "#5e3468", "#3a2456", "#1f1740"], city: ["#3a3d86", "#262b69", "#161c4c", "#0a1030"], harbour: ["#5c93a4", "#366b84", "#1c4664", "#0d2a44"],
};
function random(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
}
const W = 800, H = 600;
function ridge(r: () => number, base: number, height: number, sharp: boolean) {
  const n = sharp ? 11 : 7, pts = Array.from({ length: n + 1 }, (_, i) => [Math.round((i / n) * W), Math.round(base - r() * height)]);
  let d = `M0 ${H}L0 ${pts[0][1]}`;
  if (sharp) for (const [x, y] of pts.slice(1)) d += `L${x} ${y}`;
  else for (let i = 1; i <= n; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], m = (x0 + x1) / 2; d += `C${m} ${y0} ${m} ${y1} ${x1} ${y1}`; }
  return { d: `${d}L${W} ${H}Z`, pts };
}
const dome = (x: number, y: number, w: number) => `M${x - w / 2} ${y}v${-w * 0.55}q0 ${-w * 0.12} ${w * 0.1} ${-w * 0.2}q${w * 0.12} ${-w * 0.42} ${w * 0.4} ${-w * 0.62}q${w * 0.28} ${w * 0.2} ${w * 0.4} ${w * 0.62}q${w * 0.1} ${w * 0.08} ${w * 0.1} ${w * 0.2}v${w * 0.55}z M${x - 1.5} ${y - w * 1.62}h3v${w * 0.28}h-3z`;
const spire = (x: number, y: number, w: number) => { let d = "", k = w, h = 0; for (let i = 0; i < 7; i++) { const s = w * 0.27; d += `M${Math.round(x - k / 2)} ${Math.round(y - h)}h${Math.round(k)}v${-Math.round(s)}h${-Math.round(k)}z`; h += s - 1; k *= 0.8; } return `${d}M${x - 2} ${Math.round(y - h - w * 0.3)}h4v${Math.round(w * 0.34)}h-4z`; };

export function Drawing({ slug }: { slug: string }) {
  const kind = KIND[slug] ?? "hills", r = random(slug), sky = SKY[kind], land = LAND[kind], id = `s-${slug}`;
  const sunX = Math.round(180 + r() * 440), sunY = Math.round(170 + r() * 90), sharp = kind === "peaks" || kind === "lake";
  const water = ["lake", "beach", "harbour", "temple", "city"].includes(kind), sea = kind === "beach" ? 380 : 440;
  const back = ridge(r, water ? sea + 6 : 380, sharp ? 200 : kind === "beach" ? 50 : 120, sharp), mid = ridge(r, water ? sea + 14 : 450, sharp ? 120 : 80, sharp), front = ridge(r, 545, 60, false);
  let shapes = "", lights: [number, number][] = [];
  if (kind === "forts") { const x = 210 + Math.round(r() * 90); shapes = `${dome(x + 190, 455, 150)}${dome(x + 60, 465, 74)}${dome(x + 320, 465, 74)}M${x - 60} 465h500v${H}h-500z${Array.from({ length: 13 }, (_, i) => `M${x - 60 + i * 39} 465v-14h20v14z`).join("")}`; }
  if (kind === "temple") { const x = 250 + Math.round(r() * 200); shapes = `${spire(x, sea + 8, 150)}${spire(x + 150, sea + 8, 92)}${spire(x - 130, sea + 8, 80)}M0 ${sea + 2}h${W}v12h${-W}z`; }
  if (kind === "city") {
    let x = 20;
    while (x < W - 30) { const w = 26 + Math.round(r() * 40), h = 60 + Math.round(r() * 190 * (1 - Math.abs(x - 400) / 620)); shapes += `M${x} ${sea + 8}v${-h}h${w}v${h}z`; for (let y = sea - h + 24; y < sea - 6; y += 16) for (let k = x + 6; k < x + w - 6; k += 10) if (r() > 0.66) lights.push([k, y]); x += w + 3 + Math.round(r() * 10); }
    const t = 330 + Math.round(r() * 120); shapes += `M${t} ${sea + 8}l6 -250l6 -90l6 90l6 250z`; lights = lights.slice(0, 90);
  }
  if (kind === "harbour") for (let i = 0; i < 3; i++) { const x = 130 + i * 210 + Math.round(r() * 40); shapes += `M${x} ${sea + 40}l70 -190l5 2l-62 188z M${x + 72} ${sea - 150}q70 40 92 130q-66 -34 -108 -28z`; }
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={W} height={H} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={`${id}-k`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={sky[0]} /><stop offset=".5" stopColor={sky[1]} /><stop offset=".78" stopColor={sky[2]} /></linearGradient>
        <radialGradient id={`${id}-g`}><stop offset="0" stopColor="#fff3d6" stopOpacity=".95" /><stop offset=".16" stopColor="#ffe2b0" stopOpacity=".7" /><stop offset="1" stopColor="#ffd9a0" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-w`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={sky[2]} /><stop offset=".5" stopColor={land[1]} /><stop offset="1" stopColor={land[3]} /></linearGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#${id}-k)`} />
      <circle cx={sunX} cy={sunY + 60} r="230" fill={`url(#${id}-g)`} /><circle cx={sunX} cy={sunY + 60} r="34" fill="#fff6e2" />
      <path d={back.d} fill={land[0]} />
      {sharp && back.pts.filter(([, y]) => y < 270).map(([x, y]) => <path key={x} d={`M${x} ${y}l-24 34l12 -5l10 9l12 -11l14 8z`} fill="#fff" opacity=".85" />)}
      <path d={mid.d} fill={land[1]} />
      {kind !== "beach" && shapes && <path d={shapes} fill={land[2]} />}
      {lights.length > 0 && <path d={lights.map(([x, y]) => `M${x} ${y}h4v5h-4z`).join("")} fill="#ffd9a0" opacity=".85" />}
      {water && <><rect y={sea} width={W} height={H - sea} fill={`url(#${id}-w)`} />{Array.from({ length: 9 }, (_, i) => { const w = Math.round((30 + r() * 90) * (1 + i * 0.12)); return <rect key={i} x={sunX - w / 2 + Math.round((r() - 0.5) * 40)} y={sea + 8 + i * 15} width={w} height="3" rx="1.5" fill="#fff1d2" opacity={(0.75 - i * 0.07).toFixed(2)} />; })}</>}
      {kind === "harbour" && <path d={shapes} fill={land[3]} />}
      {kind === "hills" && Array.from({ length: 6 }, (_, i) => <path key={i} d={`M0 ${480 + i * 20}C200 ${440 + i * 22} 420 ${520 + i * 16} ${W} ${460 + i * 23}`} stroke={land[0]} strokeWidth="5" strokeDasharray="13 8" fill="none" opacity=".5" />)}
      {kind === "beach" && <g fill={land[3]}><path d={`M${W - 150} ${H}q-20 -190 -76 -300l9 -3q66 110 92 303z`} />{[-160, -120, -75, -30, 15, 55].map((a) => <path key={a} transform={`translate(${W - 222} ${H - 300}) rotate(${a})`} d="M0 0q50 -34 116 -6q-62 -2 -116 6z" />)}</g>}
      <path d={front.d} fill={land[3]} opacity={water ? 0.92 : 1} />
    </svg>
  );
}
export const SLUGS = Object.keys(KIND);
