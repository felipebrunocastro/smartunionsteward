// Overtime rules as each contract states them, for the personal hours log (an estimate, not payroll).
export const OT_RULES = {
  'wise-foods-berwick': { daily: 'scheduled', weekly: 40, weeklyCountsBreak: true, breakMin: 30,
    note: { en: 'Daily OT: time past your scheduled shift (8 or 12 h); lunch does not count. Weekly OT: over 40 h, and lunch counts. Sunday work off your schedule is 1.5x if you worked all scheduled hours that week.',
      es: 'Horas extra diarias: tiempo después de tu turno programado (8 o 12 h); el almuerzo no cuenta. Semanales: más de 40 h, y el almuerzo sí cuenta. El domingo fuera de tu horario es 1.5x si trabajaste todas tus horas programadas esa semana.',
      pt: 'Hora extra diária: tempo depois do seu turno programado (8 ou 12 h); o almoço não conta. Semanal: acima de 40 h, e o almoço conta. Domingo fora da sua escala é 1,5x se você trabalhou todas as horas programadas na semana.' } },
  'pa-wine-spirits-ufcw': { daily: 8, weekly: 40, breakMin: 30,
    note: { en: 'OT over 8 h a day (not for Liquor Store Clerk 2 or Retail Wine Specialist), over 40 h a week, or on the 6th day of the work week (not counting Sundays).',
      es: 'Horas extra después de 8 h al día (no para Liquor Store Clerk 2 ni Retail Wine Specialist), después de 40 h a la semana, o el 6º día de la semana (sin contar domingos).',
      pt: 'Hora extra acima de 8 h no dia (não vale para Liquor Store Clerk 2 nem Retail Wine Specialist), acima de 40 h na semana, ou no 6º dia da semana (sem contar domingos).' } },
  'pilgrims-lufkin-ufcw-540': { daily: 10, dailyNeedsFullWeek: true, weekly: 40, breakMin: 30,
    note: { en: 'OT over 40 h a week. Over 10 h in a day also counts, but only if you worked all your scheduled hours that week.',
      es: 'Horas extra después de 40 h a la semana. Más de 10 h en un día también cuenta, pero solo si trabajaste todas tus horas programadas esa semana.',
      pt: 'Hora extra acima de 40 h na semana. Acima de 10 h no dia também conta, mas só se você trabalhou todas as horas programadas na semana.' } },
  'tyson-carthage-ufcw-540': { daily: null, weekly: 40, breakMin: 60,
    note: { en: 'OT over 40 h a week. Assigned work on the 6th or 7th consecutive day is also 1.5x if you worked all scheduled hours that week. Lunch is 1 hour unpaid.',
      es: 'Horas extra después de 40 h a la semana. El trabajo asignado el 6º o 7º día seguido también es 1.5x si trabajaste todas tus horas programadas esa semana. El almuerzo es 1 hora sin pago.',
      pt: 'Hora extra acima de 40 h na semana. Trabalho no 6º ou 7º dia seguido também é 1,5x se você trabalhou todas as horas programadas na semana. O almoço é 1 hora não paga.' } },
  'danone-dallas-ufcw-540': { daily: null, weekly: 40, breakMin: 30,
    note: { en: 'OT over 40 h in the payroll week (Sunday 12:01 a.m. to Saturday midnight). Holiday hours do not count toward weekly OT.',
      es: 'Horas extra después de 40 h en la semana de pago (domingo 12:01 a.m. a sábado medianoche). Las horas de feriado no cuentan para las horas extra semanales.',
      pt: 'Hora extra acima de 40 h na semana de pagamento (domingo 0h01 a sábado meia-noite). Horas de feriado não contam para a hora extra semanal.' } },
  'daylee-santa-fe-springs-ufcw-324': { daily: 8, weekly: 40, double: 12, breakMin: 30,
    note: { en: 'OT over 8 h a day or 40 h a week. Double time over 12 h in a day and on the 7th consecutive workday (if no holiday that week).',
      es: 'Horas extra después de 8 h al día o 40 h a la semana. Doble tiempo después de 12 h en un día y el 7º día seguido (si no hay feriado esa semana).',
      pt: 'Hora extra acima de 8 h no dia ou 40 h na semana. Hora em dobro acima de 12 h no dia e no 7º dia seguido (se não houver feriado na semana).' } },
};

// Works out one week. days: [{ date, worked (h, after unpaid break), breakH }]
export function weekTotals(days, rule, opts = {}) {
  const sched = Number(opts.scheduled || 8);
  let regular = 0; let ot = 0; let dbl = 0; let worked = 0; let weeklyBasis = 0;
  for (const d of days) {
    worked += d.worked;
    let limit = rule.daily === 'scheduled' ? sched : rule.daily;
    if (rule.dailyNeedsFullWeek && !opts.fullWeek) limit = null;
    let dayDbl = 0; let dayOt = 0; let dayReg = d.worked;
    if (rule.double && d.worked > rule.double) dayDbl = d.worked - rule.double;
    if (limit != null && d.worked > limit) { dayOt = d.worked - limit - dayDbl; dayReg = limit; }
    else if (dayDbl) dayReg = d.worked - dayDbl;
    regular += dayReg; ot += dayOt; dbl += dayDbl;
    weeklyBasis += dayReg + (rule.weeklyCountsBreak ? d.breakH : 0);
  }
  if (rule.weekly && weeklyBasis > rule.weekly) {
    const extra = Math.min(regular, weeklyBasis - rule.weekly);
    regular -= extra; ot += extra;
  }
  const r = (x) => Math.round(x * 100) / 100;
  return { worked: r(worked), regular: r(regular), ot: r(ot), dbl: r(dbl) };
}

// Shift premiums per contract (dollars per hour worked). Labels are short and the same in all languages.
const SH = (id, en, es, pt, prem) => ({ id, label: { en, es, pt }, prem });
export const SHIFTS = {
  'wise-foods-berwick': [SH('1', '1st shift', '1er turno', '1º turno', 0), SH('2', '2nd shift (8 h)', '2º turno (8 h)', '2º turno (8 h)', 0.30), SH('3', '3rd shift (8 h)', '3er turno (8 h)', '3º turno (8 h)', 0.35), SH('am12', 'A.M. shift (12 h)', 'Turno A.M. (12 h)', 'Turno A.M. (12 h)', 0), SH('pm12', 'P.M. shift (12 h)', 'Turno P.M. (12 h)', 'Turno P.M. (12 h)', 0.35)],
  'tyson-carthage-ufcw-540': [SH('1', '1st shift', '1er turno', '1º turno', 0), SH('2', '2nd shift', '2º turno', '2º turno', 1), SH('3', '3rd shift', '3er turno', '3º turno', 1)],
  'pilgrims-lufkin-ufcw-540': [SH('1', '1st shift', '1er turno', '1º turno', 0), SH('2', '2nd shift', '2º turno', '2º turno', 1)],
  'daylee-santa-fe-springs-ufcw-324': [SH('1', '1st shift', '1er turno', '1º turno', 0), SH('2', '2nd shift', '2º turno', '2º turno', 0.5), SH('3', '3rd shift', '3er turno', '3º turno', 0)],
  'danone-dallas-ufcw-540': [SH('day', 'Day (most hours 6 AM–6 PM)', 'Día (casi todo 6 AM–6 PM)', 'Dia (maioria 6h–18h)', 0), SH('night', 'Night (most hours 6 PM–6 AM)', 'Noche (casi todo 6 PM–6 AM)', 'Noite (maioria 18h–6h)', 1)],
};
