// Date of birth limits. A class has a minimum age in whole years; the latest
// date of birth allowed is "today, that many years ago". The server checks the
// same rule, this only stops the date picker offering dates that would fail.

function pad(n) { return String(n).padStart(2, "0"); }

// Today in the browser's own time zone, as YYYY-MM-DD.
export function todayLocal() {
  const d = new Date();
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}

// The latest allowed date of birth for a class (a row from /api/classes).
// With no class chosen, or no age rule, the limit is simply today.
export function latestBirthDate(cls) {
  const today = todayLocal();
  const age = cls && cls.min_age ? Number(cls.min_age) : 0;
  if (!age) return today;

  const [y, m, d] = today.split("-").map(Number);
  const year = y - age;
  const daysInMonth = new Date(year, m, 0).getDate();
  return year + "-" + pad(m) + "-" + pad(Math.min(d, daysInMonth));
}

// Text for a field hint.
export function dobHint(cls) {
  if (!cls) return "Choose the class first.";
  if (!cls.min_age) return "It cannot be a future date.";
  return "For " + cls.name + " the child must be at least " + cls.min_age +
    " years old (born on or before " + latestBirthDate(cls) + ").";
}
