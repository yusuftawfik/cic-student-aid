// The small square badge on a course card. Figma shows the code on two lines ("IS" over "101").
// A course without a code shows the first letters of its name instead.
export function badgeLines(course: { code: string | null; name: string }): string[] {
  const code = course.code?.trim();
  if (code) {
    const [first, ...rest] = code.split(/\s+/);
    return rest.length > 0 ? [first, rest.join(" ")] : [first];
  }
  const initials = course.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => Array.from(word)[0]?.toUpperCase() ?? "")
    .join("");
  return [initials || "?"];
}
