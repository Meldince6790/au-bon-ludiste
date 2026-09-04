function pad(value) {
  return String(value).padStart(2, '0');
}

function formatDate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function addDays(dateStr, days) {
  const [year, month, day] = dateStr.split('-').map(Number);
  return formatDate(new Date(year, month - 1, day + days));
}

function parseLocalDateTime(value) {
  const raw = String(value).trim().replace('T', ' ').slice(0, 19);
  const [datePart, timePart = '00:00:00'] = raw.split(' ');
  const [year, month, day] = datePart.split('-').map(Number);
  const [hours, minutes, seconds] = timePart.split(':').map(Number);
  return new Date(year, month - 1, day, hours || 0, minutes || 0, seconds || 0);
}

function toDateString(value) {
  if (value instanceof Date) {
    return formatDate(value);
  }
  return String(value).slice(0, 10);
}

function toMinutes(time) {
  const [hours, minutes] = String(time).slice(0, 5).split(':').map(Number);
  return hours * 60 + minutes;
}

function crossesMidnight(ouverture, fermeture) {
  return toMinutes(fermeture) < toMinutes(ouverture);
}

function intersectIntervals(leftStart, leftEnd, rightStart, rightEnd) {
  const start = leftStart > rightStart ? leftStart : rightStart;
  const end = leftEnd < rightEnd ? leftEnd : rightEnd;
  if (end <= start) {
    return null;
  }
  return { start, end };
}

function durationMinutes(start, end) {
  return Math.max(0, (end.getTime() - start.getTime()) / 60000);
}

function splitByCivilDays(start, end) {
  const pieces = [];
  let cursor = new Date(start.getTime());
  while (cursor < end) {
    const civilDate = formatDate(cursor);
    const dayEnd = parseLocalDateTime(`${addDays(civilDate, 1)} 00:00:00`);
    const pieceEnd = end < dayEnd ? end : dayEnd;
    pieces.push({ start: new Date(cursor.getTime()), end: pieceEnd, civilDate });
    cursor = pieceEnd;
  }
  return pieces;
}

function openingWindowForDay(dayStr, horaire) {
  if (!horaire || Number(horaire.ferme) || !horaire.heure_ouverture || !horaire.heure_fermeture) {
    return null;
  }

  const start = parseLocalDateTime(`${dayStr} ${horaire.heure_ouverture}`);
  const endDay = crossesMidnight(horaire.heure_ouverture, horaire.heure_fermeture)
    ? addDays(dayStr, 1)
    : dayStr;
  const end = parseLocalDateTime(`${endDay} ${horaire.heure_fermeture}`);
  if (end <= start) {
    return null;
  }
  return { start, end };
}

function buildAvailableOpeningIntervals(dateDebut, dateFin, horaires, fermetureDates) {
  const byDay = new Map(
    horaires.map((horaire) => [Number(horaire.jour_semaine), horaire]),
  );
  const closed = new Set([...fermetureDates].map(toDateString));
  const periodStart = parseLocalDateTime(`${dateDebut} 00:00:00`);
  const periodEnd = parseLocalDateTime(`${addDays(dateFin, 1)} 00:00:00`);
  const intervals = [];

  let cursor = addDays(dateDebut, -1);
  const lastServiceDay = dateFin;
  while (cursor <= lastServiceDay) {
    const [year, month, day] = cursor.split('-').map(Number);
    const jsDay = new Date(year, month - 1, day).getDay();
    const isoDay = jsDay === 0 ? 7 : jsDay;
    const window = openingWindowForDay(cursor, byDay.get(isoDay));
    cursor = addDays(cursor, 1);
    if (!window) {
      continue;
    }

    for (const piece of splitByCivilDays(window.start, window.end)) {
      if (closed.has(piece.civilDate)) {
        continue;
      }
      const clipped = intersectIntervals(
        piece.start,
        piece.end,
        periodStart,
        periodEnd,
      );
      if (clipped) {
        intervals.push(clipped);
      }
    }
  }

  return intervals;
}

function clipOccupationToAvailable(arrivee, depart, availableIntervals) {
  const slices = [];
  for (const interval of availableIntervals) {
    const clipped = intersectIntervals(arrivee, depart, interval.start, interval.end);
    if (clipped) {
      slices.push(clipped);
    }
  }
  return slices;
}

module.exports = {
  addDays,
  parseLocalDateTime,
  toDateString,
  durationMinutes,
  buildAvailableOpeningIntervals,
  clipOccupationToAvailable,
  formatDate,
};
