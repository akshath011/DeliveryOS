// Today's date at 00:00 UTC, matching how dates are stored in the database.
export function utcToday(): Date {
  const n = new Date();
  return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()));
}
