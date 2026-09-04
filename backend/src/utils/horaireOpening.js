function toMinutes(time) {
  const [hours, minutes] = String(time).slice(0, 5).split(':').map(Number);
  return hours * 60 + minutes;
}

function isoWeekday(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number);
  const jsDay = new Date(year, month - 1, day).getDay();
  return jsDay === 0 ? 7 : jsDay;
}

function previousIsoWeekday(jourSemaine) {
  return jourSemaine === 1 ? 7 : jourSemaine - 1;
}

function crossesMidnight(ouverture, fermeture) {
  return toMinutes(fermeture) < toMinutes(ouverture);
}

function isWithinDaySchedule(horaire, minutes) {
  if (!horaire || horaire.ferme) {
    return false;
  }

  const open = toMinutes(horaire.heure_ouverture);
  const close = toMinutes(horaire.heure_fermeture);

  if (close > open) {
    return minutes >= open && minutes <= close;
  }

  return minutes >= open;
}

function isWithinOvernightFromPrevious(previous, minutes) {
  if (!previous || previous.ferme) {
    return false;
  }

  if (!crossesMidnight(previous.heure_ouverture, previous.heure_fermeture)) {
    return false;
  }

  return minutes <= toMinutes(previous.heure_fermeture);
}

function isWithinOpeningHours(dateStr, timeStr, horaires) {
  const byDay = new Map(
    horaires.map((horaire) => [Number(horaire.jour_semaine), horaire]),
  );
  const day = isoWeekday(dateStr);
  const minutes = toMinutes(timeStr);

  if (isWithinDaySchedule(byDay.get(day), minutes)) {
    return true;
  }

  return isWithinOvernightFromPrevious(byDay.get(previousIsoWeekday(day)), minutes);
}

module.exports = {
  toMinutes,
  isoWeekday,
  previousIsoWeekday,
  crossesMidnight,
  isWithinOpeningHours,
};
