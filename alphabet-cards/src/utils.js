// Pick one page of Unsplash results per visit (1-3 keeps the CDN cache effective).
export const randomPage = Math.floor(Math.random() * 3 + 1);

export function comboLetters(a, b) {
  return a + b;
}
