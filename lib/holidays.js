// Paid holidays written in each contract, and the day each one is observed in a given year.
// Only what the contract states: where it does not say how a weekend holiday moves, it is not moved.
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const nth = (y, m, wd, n) => { const d = new Date(y, m, 1, 12); let c = 0; while (true) { if (d.getDay() === wd && ++c === n) return d; d.setDate(d.getDate() + 1); } };
const last = (y, m, wd) => { const d = new Date(y, m + 1, 0, 12); while (d.getDay() !== wd) d.setDate(d.getDate() - 1); return d; };
function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  return new Date(y, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1, 12);
}
const DAYS = {
  newYear: (y) => new Date(y, 0, 1, 12),
  mlk: (y) => nth(y, 0, 1, 3),
  presidents: (y) => nth(y, 1, 1, 3),
  goodFriday: (y) => { const d = easter(y); d.setDate(d.getDate() - 2); return d; },
  memorial: (y) => last(y, 4, 1),
  juneteenth: (y) => new Date(y, 5, 19, 12),
  july4: (y) => new Date(y, 6, 4, 12),
  labor: (y) => nth(y, 8, 1, 1),
  indigenous: (y) => nth(y, 9, 1, 2),
  veterans: (y) => new Date(y, 10, 11, 12),
  thanksgiving: (y) => nth(y, 10, 4, 4),
  dayAfterThanks: (y) => { const d = nth(y, 10, 4, 4); d.setDate(d.getDate() + 1); return d; },
  xmasEve: (y) => new Date(y, 11, 24, 12),
  xmas: (y) => new Date(y, 11, 25, 12),
};
export const HOLIDAY_NAMES = {
  newYear: { en: "New Year's Day", es: 'Año Nuevo', pt: 'Ano Novo' },
  mlk: { en: 'Martin Luther King Jr. Day', es: 'Día de Martin Luther King Jr.', pt: 'Dia de Martin Luther King Jr.' },
  presidents: { en: "Presidents' Day", es: 'Día de los Presidentes', pt: 'Dia dos Presidentes' },
  goodFriday: { en: 'Good Friday', es: 'Viernes Santo', pt: 'Sexta-feira Santa' },
  memorial: { en: 'Memorial Day', es: 'Memorial Day', pt: 'Memorial Day' },
  juneteenth: { en: 'Juneteenth', es: 'Juneteenth', pt: 'Juneteenth' },
  july4: { en: 'Independence Day (July 4)', es: 'Día de la Independencia (4 de julio)', pt: 'Independência (4 de julho)' },
  labor: { en: 'Labor Day', es: 'Día del Trabajo', pt: 'Dia do Trabalho' },
  indigenous: { en: "Indigenous Peoples' Day", es: 'Día de los Pueblos Indígenas', pt: 'Dia dos Povos Indígenas' },
  veterans: { en: "Veterans' Day", es: 'Día de los Veteranos', pt: 'Dia dos Veteranos' },
  thanksgiving: { en: 'Thanksgiving Day', es: 'Día de Acción de Gracias', pt: 'Dia de Ação de Graças' },
  dayAfterThanks: { en: 'Day after Thanksgiving', es: 'Día después de Acción de Gracias', pt: 'Dia depois de Ação de Graças' },
  xmasEve: { en: 'Christmas Eve', es: 'Nochebuena', pt: 'Véspera de Natal' },
  xmas: { en: 'Christmas Day', es: 'Navidad', pt: 'Natal' },
};

// weekend: 'fri-mon' (Saturday → Friday, Sunday → Monday), 'mon' (Saturday or Sunday → Monday),
// 'sun-mon' (only Sunday → Monday), null (the contract does not say; the date is not moved).
export const CONTRACT_HOLIDAYS = {
  'wise-foods-berwick': { section: 'A13.S1', weekendSection: 'A13.S3', weekend: 'fri-mon', noMove: ['xmasEve', 'xmas'], days: ['newYear', 'goodFriday', 'memorial', 'july4', 'labor', 'thanksgiving', 'dayAfterThanks', 'xmasEve', 'xmas'],
    extra: { en: 'Plus one personal holiday a year (not in the year you were hired).', es: 'Más un día personal al año (no en el año en que te contrataron).', pt: 'Mais um feriado pessoal por ano (não no ano em que foi contratado).' } },
  'tyson-carthage-ufcw-540': { section: 'A13.S1', weekend: 'fri-mon', days: ['newYear', 'mlk', 'memorial', 'july4', 'labor', 'thanksgiving', 'xmasEve', 'xmas'],
    extra: { en: 'Plus a Personal Day (floater).', es: 'Más un Día Personal (flotante).', pt: 'Mais um Dia Pessoal (flutuante).' } },
  'daylee-santa-fe-springs-ufcw-324': { section: 'A10.S1', weekendSection: 'A10.S2', weekend: 'mon', days: ['newYear', 'mlk', 'presidents', 'memorial', 'july4', 'labor', 'thanksgiving', 'dayAfterThanks', 'xmas'],
    extra: { en: 'Plus a Floating Holiday (30 days notice).', es: 'Más un Feriado Flotante (aviso de 30 días).', pt: 'Mais um Feriado Flutuante (aviso de 30 dias).' } },
  'pa-wine-spirits-ufcw': { section: 'A15.SA', weekend: 'sun-mon', days: ['newYear', 'mlk', 'memorial', 'juneteenth', 'july4', 'labor', 'veterans', 'thanksgiving', 'xmas'], hiredBefore: ['presidents', 'indigenous'],
    extra: { en: "Presidents' Day and Indigenous Peoples' Day are also holidays only for employees hired before October 11, 2016.", es: 'El Día de los Presidentes y el Día de los Pueblos Indígenas también son feriados solo para quienes entraron antes del 11 de octubre de 2016.', pt: 'Dia dos Presidentes e Dia dos Povos Indígenas também são feriados só para quem entrou antes de 11 de outubro de 2016.' } },
  'pilgrims-lufkin-ufcw-540': { section: 'A21.S1', weekend: null, days: ['newYear', 'mlk', 'memorial', 'july4', 'labor', 'thanksgiving', 'xmas'],
    extra: { en: 'Plus your birthday holiday: on your birthday or within 30 days after, with 48 hours written notice and supervisor approval.', es: 'Más tu feriado de cumpleaños: el día o dentro de los 30 días siguientes, con aviso escrito de 48 horas y aprobación del supervisor.', pt: 'Mais o feriado de aniversário: no dia ou em até 30 dias depois, com aviso por escrito de 48 horas e aprovação do supervisor.' } },
  'danone-dallas-ufcw-540': { section: 'A27.S1', weekend: null, days: ['newYear', 'memorial', 'july4', 'labor', 'thanksgiving', 'xmas'],
    extra: { en: 'Plus a Birthday Holiday and two (2) Floating Holidays. 10-hour shifts get 1 extra floater; 8-hour shifts get 3 extra. The article also says "seven (7) paid holidays", which does not match its own list: confirm with your steward.', es: 'Más un Feriado de Cumpleaños y dos (2) Feriados Flotantes. Turnos de 10 horas reciben 1 flotante extra; turnos de 8 horas, 3 extra. El artículo también dice "siete (7) feriados pagados", que no coincide con su propia lista: confirma con tu delegado.', pt: 'Mais um Feriado de Aniversário e dois (2) Feriados Flutuantes. Turnos de 10 horas ganham 1 flutuante extra; turnos de 8 horas, 3 extras. O artigo também diz "sete (7) feriados pagos", o que não bate com a própria lista: confirme com seu steward.' } },
};

function observe(d, rule) {
  const o = new Date(d); const wd = o.getDay();
  if (rule === 'fri-mon') { if (wd === 6) o.setDate(o.getDate() - 1); if (wd === 0) o.setDate(o.getDate() + 1); }
  if (rule === 'mon') { if (wd === 6) o.setDate(o.getDate() + 2); if (wd === 0) o.setDate(o.getDate() + 1); }
  if (rule === 'sun-mon' && wd === 0) o.setDate(o.getDate() + 1);
  return o;
}

// [{ key, date, observed, moved, limited }] sorted by the observed day.
export function holidaysFor(slug, year) {
  const c = CONTRACT_HOLIDAYS[slug];
  if (!c) return [];
  const list = [...c.days.map((k) => [k, false]), ...(c.hiredBefore || []).map((k) => [k, true])].map(([key, limited]) => {
    const d = DAYS[key](year); const o = (c.noMove || []).includes(key) ? new Date(d) : observe(d, c.weekend);
    return { key, date: ymd(d), observed: ymd(o), moved: ymd(d) !== ymd(o), limited };
  });
  return list.sort((a, b) => a.observed.localeCompare(b.observed));
}
