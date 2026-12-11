// Fixed to UTC so the server and the browser always print the same date.
const dateFormat = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeZone: "UTC",
});

export function formatDate(value: Date | string) {
  return dateFormat.format(new Date(value));
}
