/** JaskAi's face: three soft lights turning inside a circle. Only rotation and scale change. */
export const Orb = ({ mode = "idle", size = 24 }: { mode?: string; size?: number }) => (
  <span className={`orb ${mode}`} style={{ width: size, height: size }} aria-hidden="true"><span className="orb-in"><i /><i /><i /></span></span>
);
