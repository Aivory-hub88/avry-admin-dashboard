// Without characters that are easily misread: 0/O, 1/l/I.
const GROUPS = ["ABCDEFGHJKLMNPQRSTUVWXYZ", "abcdefghijkmnpqrstuvwxyz", "23456789", "!@#$%*-_+?"];

function pick(max: number): number {
  // Drop the values that would make low numbers slightly more likely.
  const limit = Math.floor(2 ** 32 / max) * max;
  const box = new Uint32Array(1);
  do crypto.getRandomValues(box);
  while (box[0] >= limit);
  return box[0] % max;
}

/** A random password with at least one upper, lower, digit and symbol. */
export function generatePassword(length = 16): string {
  const all = GROUPS.join("");
  const chars = Array.from({ length }, (_, i) => {
    const from = GROUPS[i] ?? all;
    return from[pick(from.length)];
  });
  for (let i = chars.length - 1; i > 0; i--) {
    const j = pick(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}
