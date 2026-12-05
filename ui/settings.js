// Interface settings in one place, so they are easy to change later.

// Every button commits on a single tap (Build Spec → Controls). To guard
// against mistakes, taps are ignored for this long after the screen changes,
// so one tap never lands twice. In milliseconds.
export const TAP_GUARD_MS = 300;

// A touch that moves farther than this (in screen pixels) is a swipe, not a tap.
export const TAP_SLOP_PX = 24;
