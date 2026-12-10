/**
 * One shared clock. Characters walk along paths that started at a moment in time, so both phones
 * must agree on "now". With Firebase this is corrected to the server's clock; locally it's the
 * device clock.
 */
let offset = 0

export const now = () => Date.now() + offset

export function setClockOffset(ms: number) {
  offset = Number.isFinite(ms) ? ms : 0
}
