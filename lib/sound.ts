import { createInstrument } from './instrument';

/**
 * The one sound switch of the page, shown on the eyes and on the arm. Off at every load. The choice stays while both are out of
 * view; only the sound rests until one of them is back.
 */
export const instrument = createInstrument();
const rooms = new Set<object>(), ears = new Set<() => void>(); let on = false;
export const isOn = () => on;
/** Runs when the switch is turned. Returns how to stop that. */
export const listen = (ear: () => void) => { ears.add(ear); return () => { ears.delete(ear); }; };
/** Only from a tap or a key: that is when a browser allows sound. */
export function toggleSound(fade?: number) {
  on = !on; if (on) void instrument.start(fade); else instrument.stop();
  ears.forEach((ear) => ear()); return on;
}
/** A scene that can sound comes into view or goes out of it. */
export function enter(scene: object, inside: boolean) {
  if (inside === rooms.has(scene)) return;
  if (inside) rooms.add(scene); else rooms.delete(scene);
  if (on) { if (rooms.size) void instrument.start(); else instrument.stop(); }
}
/** A touch brings the sound back after the tab was hidden. */
export const wake = async () => { if (on) await instrument.start(); };
