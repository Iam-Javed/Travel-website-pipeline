const D = {
  pin: "M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.800 7 11 7 11zM12 12.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z", plane: "M10.500 13.500 3 11l1.500-1.500 7 .5L16 5.500a1.800 1.800 0 0 1 2.500 2.500L14 12.500l.5 7L13 21z",
  bed: "M3 18v-5h18v5M3 13V6M5 13V9.500h6a3 3 0 0 1 3 3V13M3 18v2M21 18v2", bag: "M4 8h16v12H4zM9 8V5h6v3M4 13h16", star: "M12 4l2.300 5 5.200.6-3.900 3.700 1.100 5.300L12 16l-4.700 2.600 1.100-5.300L4.500 9.600 9.700 9z",
  home: "M4 11 12 4l8 7v9h-5v-6H9v6H4z", you: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20c1-4 4-5 8-5s7 1 8 5", swap: "M4 8h14l-3.500-3.500M20 16H6l3.500 3.500", left: "M15 5l-7 7 7 7", right: "M9 5l7 7-7 7", close: "M6 6l12 12M18 6 6 18",
  mic: "M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zM6 11.500a6 6 0 0 0 12 0M12 17.500V21", keys: "M3 7h18v10H3zM6.500 10.500h.01M10 10.500h.01M14 10.500h.01M17.500 10.500h.01M8 14h8", sound: "M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11", mute: "M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5",
  tune: "M4 7h9M17 7h3M4 17h3M11 17h9M15 9.500v-5M9 19.500v-5", heart: "M12 20S4 15 4 9.300A4.300 4.300 0 0 1 12 7a4.300 4.300 0 0 1 8 2.300C20 15 12 20 12 20z", pause: "M9 6v12M15 6v12", play: "M8 5l11 7-11 7z", grow: "M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5", stop: "M7 7h10v10H7z",
};
export type IconName = keyof typeof D;
export const Icon = ({ name, size = 22, fill }: { name: IconName; size?: number; fill?: boolean }) => (
  <svg className="ico" viewBox="0 0 24 24" width={size} height={size} fill={fill ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.800" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={D[name]} /></svg>
);
