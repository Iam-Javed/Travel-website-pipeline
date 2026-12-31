/** Drawn scenery for places without a photo yet. An illustration: it never pretends to show the real place. */
const DRAWN = new Set("srinagar leh shimla darjeeling munnar ooty rishikesh goa puducherry kochi jaipur udaipur hyderabad hampi mamallapuram varanasi bangkok dubai singapore".split(" "));
export function Scene({ slug, first = false }: { slug: string; first?: boolean }) {
  const file = `/scenes/${DRAWN.has(slug) ? slug : "munnar"}`;
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="scene" src={`${file}-1600.webp`} srcSet={`${file}-640.webp 640w, ${file}-1600.webp 1600w`} sizes={first ? "100vw" : "(max-width: 640px) 45vw, 300px"} alt="" width={800} height={600} decoding="async" loading={first ? "eager" : "lazy"} fetchPriority={first ? "high" : "auto"} draggable={false} />;
}
