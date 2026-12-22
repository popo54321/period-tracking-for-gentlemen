const LINE_BREAK = '\r\n';
const MOST_BYTES_ON_A_LINE = 74;
const bytesIn = (text) => new TextEncoder().encode(text).length;

const compactDate = (isoDate) => isoDate.replaceAll('-', '');
const nextDay = (isoDate) => {
  const date = new Date(`${isoDate}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
};
const escapeText = (text) => text.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');

function fold(line) {
  const parts = [''];
  for (const character of line) {
    if (bytesIn(parts.at(-1) + character) > MOST_BYTES_ON_A_LINE) parts.push(' ');
    parts[parts.length - 1] += character;
  }
  return parts.join(LINE_BREAK);
}

function eventLines({ uid, date, title, description = '', yearly = false, alarms = ['PT9H'] }, stamp) {
  return [
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${compactDate(date)}`,
    `DTEND;VALUE=DATE:${compactDate(nextDay(date))}`,
    `SUMMARY:${escapeText(title)}`,
    ...(description ? [`DESCRIPTION:${escapeText(description)}`] : []),
    ...(yearly ? ['RRULE:FREQ=YEARLY'] : []),
    'TRANSP:TRANSPARENT',
    ...alarms.flatMap((trigger) => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escapeText(title)}`, `TRIGGER:${trigger}`, 'END:VALARM']),
    'END:VEVENT',
  ];
}

export function calendarFile({ name, events, now = new Date() }) {
  const stamp = `${now.toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//${escapeText(name)}//EN`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeText(name)}`,
    ...events.flatMap((event) => eventLines(event, stamp)),
    'END:VCALENDAR',
  ];
  return lines.map(fold).join(LINE_BREAK) + LINE_BREAK;
}
