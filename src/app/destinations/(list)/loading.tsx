export default function Loading() {
  return (
    <div className="wrap section" aria-busy="true">
      <div className="head"><h1>Destinations</h1><p role="status">Searching</p></div>
      <div className="results"><div className="filter-space" />
        <div className="places">{Array.from({ length: 6 }, (_, i) => <div key={i} className="place bones"><div className="bone board-bone" /><div className="bone" /><div className="bone short" /></div>)}</div>
      </div>
    </div>
  );
}
