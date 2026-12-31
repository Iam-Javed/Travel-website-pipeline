"use client";
import { useLinkStatus } from "next/link";
/** A bar at the top the moment a link is tapped, until its page is ready. */
export const Pending = () => (useLinkStatus().pending ? <span className="loading-bar" aria-hidden="true" /> : null);
