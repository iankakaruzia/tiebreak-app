export function formatClosesLabel(dateValue: string) {
  const date = new Date(dateValue);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const closingDay = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  );
  const dayOffset = Math.round(
    (closingDay.getTime() - today.getTime()) / (24 * 60 * 60 * 1000),
  );
  const time = new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);

  if (dayOffset === 0) return `Closes today at ${time}`;
  if (dayOffset === 1) return `Closes tomorrow at ${time}`;

  return `Closes ${new Intl.DateTimeFormat(undefined, { weekday: "long" }).format(date)} at ${time}`;
}
