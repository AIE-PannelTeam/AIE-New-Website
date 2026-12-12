/** https://wa.me/<digits>?text=<message>. Returns null without a number. */
export function waLink(number: string | null | undefined, message: string): string | null {
  if (!number) return null;
  const digits = number.replace(/\D/g, "");
  if (digits.length < 10) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
