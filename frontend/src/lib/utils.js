/**
 * Lightweight class name utility combining and filtering falsy values.
 */
export function cn(...inputs) {
  return inputs
    .flat(Infinity)
    .filter(Boolean)
    .join(" ")
    .trim();
}
