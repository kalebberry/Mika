export type TransactionStatus = "scheduled" | "pending" | "cleared" | "posted";
export type TransactionKind = "standard" | "transfer" | "payment";

export function isLedgerStatus(status?: string): boolean {
  return status === "pending" || status === "cleared" || status === "posted";
}

export type Transaction = {
  id: string;
  name: string;
  amount: number;
  category: string;
  date: string;
  billId?: string;
  billDueDate?: string;
  status?: TransactionStatus;
  postedDate?: string;
  accountId?: string;
  kind?: TransactionKind;
  targetAccountId?: string;
  isLegacyDebt?: boolean;
  createdAt?: string;
};

export type Budget = {
  id: string;
  name?: string;
  category: string;
  limit: number;
  color: string;
};

export type Pot = {
  id: string;
  name: string;
  saved: number;
  target: number;
  color: string;
};

export type Bill = {
  id: string;
  name: string;
  amount: number;
  day: number;
  protected?: boolean;
  settledDueDates?: string[];
  trackingStartDate?: string; // YYYY-MM-DD
};

export type BillSettlement = {
  billId: string;
  dueDate: string;
  settledAt?: string;
};

export type AccountType = "checking" | "savings" | "credit";

export interface PaymentReservation {
  id: string;
  amount: number; // Integer cents: positive = reserve added, negative = reserve released
  date: string; // YYYY-MM-DD
  createdAt: string; // ISO timestamp
}

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  opening: number; // Integer cents. Baseline opening balance for the account
  balance?: number; // Integer cents. For manual accounts without transaction ledgers, holds current balance
  creditLimit?: number; // Integer cents (credit card only)
  dueDay?: number; // 1-31 (credit card only)
  minPayment?: number; // Integer cents (credit card only)
  includeInSafeToSpend: boolean; // True for primary checking, default false for savings/credit
  archived?: boolean; // Soft-delete / hide from active views
  createdAt: string;
  updatedAt: string;
  lastVerifiedAt?: string; // ISO date YYYY-MM-DD or timestamp of explicit balance verification
  assignedPaymentReserve?: number; // Integer cents (credit card only). Current net manual reserve
  paymentReservations?: PaymentReservation[]; // Chronological manual reservation entries
  coveredCreditBaselineAt?: string; // ISO timestamp of baseline
  confirmedMinimumDueDates?: string[]; // YYYY-MM-DD confirmed paid minimum due dates
  protected?: boolean; // Credit card following-payday protection flag (mirrors Bill.protected)
  minimumObligations?: Record<string, number>; // Maps YYYY-MM-DD due date to required minimum in integer cents
}

export type PaydayFrequency =
  | "manual"
  | "weekly"
  | "biweekly"
  | "semimonthly"
  | "monthly";

export type WeekendRule = "exact" | "preceding_friday";

export interface PaydayOverride {
  id: string;
  scheduledDate: string; // YYYY-MM-DD (nominal scheduled occurrence)
  overrideDate: string; // YYYY-MM-DD (actual substitute payday date)
  note?: string;
  createdAt: string; // ISO timestamp
}

export interface PaydaySchedule {
  frequency: PaydayFrequency;
  anchorDate: string; // YYYY-MM-DD
  dayOfMonth?: number; // 1-31 (monthly)
  firstDay?: number; // 1-31 (semimonthly)
  secondDay?: number; // 1-31 (semimonthly)
  weekendRule: WeekendRule; // "exact" (default) | "preceding_friday"
  manualFollowingPayday?: string; // YYYY-MM-DD (manual mode)
  overrides: PaydayOverride[];
  configured?: boolean;
}

export interface OverrideValidationResult {
  valid: boolean;
  error?: string;
}

export type State = {
  version: 2 | 3 | 4 | 5;
  demo: boolean;
  opening: number;
  payday: string;
  followingPayday?: string;
  paydaySchedule: PaydaySchedule;
  transactions: Transaction[];
  budgets: Budget[];
  pots: Pot[];
  bills: Bill[];
  settledBills?: BillSettlement[];
  accounts: Account[];
  setupDismissed?: boolean;
  workspaceCreatedAt?: string;
  lastBackupAt?: string;
  lastBackupDate?: string;
  restoredBackupExportedAt?: string;
};

export interface ThemeColor {
  name: string;
  value: string;
}

export function updatePot(
  s: State,
  id: string,
  updates: { name?: string; target?: number; color?: string },
): Pot | null {
  const pot = (s.pots || []).find((p) => p.id === id);
  if (!pot || !updates || typeof updates !== "object") return null;

  // Validate all provided metadata fields before mutating
  let nextName: string | undefined;
  if (updates.name !== undefined) {
    if (typeof updates.name !== "string" || updates.name.trim().length === 0) {
      return null;
    }
    nextName = updates.name.trim();
  }

  let nextTarget: number | undefined;
  if (updates.target !== undefined) {
    if (
      typeof updates.target !== "number" ||
      !Number.isFinite(updates.target) ||
      updates.target <= 0 ||
      updates.target > 10000000000
    ) {
      return null;
    }
    nextTarget = Math.round(updates.target);
  }

  let nextColor: string | undefined;
  if (updates.color !== undefined) {
    if (
      typeof updates.color !== "string" ||
      !/^#[0-9a-fA-F]{6}$/.test(updates.color.trim())
    ) {
      return null;
    }
    nextColor = updates.color.trim();
  }

  // Ensure legacy compatibility fields are in sync without modifying saved balance
  const preservedSaved =
    pot.saved !== undefined
      ? pot.saved
      : typeof (pot as any).amount === "number"
        ? (pot as any).amount
        : 0;

  if (nextName !== undefined) pot.name = nextName;
  if (nextTarget !== undefined) pot.target = nextTarget;
  if (nextColor !== undefined) pot.color = nextColor;

  pot.saved = preservedSaved;
  if ((pot as any).amount !== undefined) {
    (pot as any).amount = preservedSaved;
  }
  return pot;
}

export const themeColors: ThemeColor[] = [
  { name: "Teal (Green)", value: "#277c78" },
  { name: "Cyan (Sky)", value: "#82c9d7" },
  { name: "Slate (Navy)", value: "#626070" },
  { name: "Peach (Yellow)", value: "#f2cdac" },
  { name: "Purple (Lavender)", value: "#826cb0" },
  { name: "Turquoise", value: "#597c7c" },
  { name: "Coral (Red)", value: "#c94736" },
  { name: "Magenta (Berry)", value: "#934f6f" },
  { name: "Blue (Cobalt)", value: "#3f82b2" },
  { name: "Gold (Amber)", value: "#cab361" },
  { name: "Orange (Terracotta)", value: "#be6c49" },
  { name: "Army Green", value: "#7f9161" },
  { name: "Rose Pink", value: "#af81ba" },
  { name: "Steel Grey", value: "#97a0ac" },
  { name: "Brown (Tan)", value: "#93674f" },
  { name: "Emerald (Forest)", value: "#1e824c" },
];

export const colors = themeColors.map((tc) => tc.value);

export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const cents = (v: number) => Math.round(v * 100);

export function parseAmount(val: unknown): number {
  if (typeof val === "number") return Number.isFinite(val) ? val : NaN;
  if (typeof val !== "string") return NaN;
  const cleaned = val.replace(/[$,\s]/g, "");
  if (!cleaned) return NaN;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : NaN;
}

export const uid = () => crypto.randomUUID();

export function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(Date.UTC(y!, m! - 1, d! + days));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

export function daysBetween(dateA: string, dateB: string): number {
  const [y1, m1, d1] = dateA.split("-").map(Number);
  const [y2, m2, d2] = dateB.split("-").map(Number);
  const utc1 = Date.UTC(y1!, m1! - 1, d1!);
  const utc2 = Date.UTC(y2!, m2! - 1, d2!);
  return Math.round((utc2 - utc1) / 86400000);
}

export function getDaysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function formatYMD(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function isValidDateString(dateStr?: string | null): dateStr is string {
  if (typeof dateStr !== "string") return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return false;
  if (m < 1 || m > 12) return false;
  const maxDays = getDaysInMonth(y, m);
  return d >= 1 && d <= maxDays;
}

export function adjustForWeekend(
  dateStr: string,
  rule: WeekendRule = "exact",
): string {
  if (rule === "exact") return dateStr;
  const [y, m, d] = dateStr.split("-").map(Number);
  const dayOfWeek = new Date(Date.UTC(y!, m! - 1, d!)).getUTCDay();
  // 0 is Sunday, 6 is Saturday
  if (dayOfWeek === 6) {
    return addDays(dateStr, -1);
  }
  if (dayOfWeek === 0) {
    return addDays(dateStr, -2);
  }
  return dateStr;
}

export function isNominalOccurrence(
  schedule: PaydaySchedule,
  dateStr: string,
): boolean {
  if (!isValidDateString(dateStr)) return false;
  const [y, m, d] = dateStr.split("-").map(Number);

  if (schedule.frequency === "manual") {
    const first = schedule.anchorDate;
    const second = schedule.manualFollowingPayday || addDays(first, 14);
    if (dateStr === first || dateStr === second) return true;
    const rawDiff = daysBetween(first, second);
    const interval = rawDiff > 0 ? rawDiff : 14;
    if (dateStr > second) {
      const diff = daysBetween(second, dateStr);
      return diff % interval === 0;
    }
    return false;
  }

  if (schedule.frequency === "weekly") {
    const diff = daysBetween(schedule.anchorDate, dateStr);
    return ((diff % 7) + 7) % 7 === 0;
  }

  if (schedule.frequency === "biweekly") {
    const diff = daysBetween(schedule.anchorDate, dateStr);
    return ((diff % 14) + 14) % 14 === 0;
  }

  if (schedule.frequency === "monthly") {
    const targetDay =
      schedule.dayOfMonth !== undefined
        ? schedule.dayOfMonth
        : Number(schedule.anchorDate.split("-")[2]);
    const maxDays = getDaysInMonth(y!, m!);
    return d === Math.min(targetDay, maxDays);
  }

  if (schedule.frequency === "semimonthly") {
    const firstDay = Math.min(
      schedule.firstDay !== undefined ? schedule.firstDay : 15,
      schedule.secondDay !== undefined ? schedule.secondDay : 31,
    );
    const secondDay = Math.max(
      schedule.firstDay !== undefined ? schedule.firstDay : 15,
      schedule.secondDay !== undefined ? schedule.secondDay : 31,
    );
    const maxDays = getDaysInMonth(y!, m!);
    return d === Math.min(firstDay, maxDays) || d === Math.min(secondDay, maxDays);
  }

  return false;
}

export function resolveNominalOccurrenceDate(
  schedule: PaydaySchedule,
  dateStr: string,
): string | null {
  if (isNominalOccurrence(schedule, dateStr)) {
    return dateStr;
  }
  if (schedule.weekendRule === "preceding_friday") {
    const candSat = addDays(dateStr, 1);
    if (
      isNominalOccurrence(schedule, candSat) &&
      adjustForWeekend(candSat, "preceding_friday") === dateStr
    ) {
      return candSat;
    }
    const candSun = addDays(dateStr, 2);
    if (
      isNominalOccurrence(schedule, candSun) &&
      adjustForWeekend(candSun, "preceding_friday") === dateStr
    ) {
      return candSun;
    }
  }
  return null;
}

export function getAdjacentOccurrences(
  schedule: PaydaySchedule,
  nominalDate: string,
): { prev: string; next: string } {
  const [y, m, d] = nominalDate.split("-").map(Number);

  if (schedule.frequency === "weekly") {
    return {
      prev: addDays(nominalDate, -7),
      next: addDays(nominalDate, 7),
    };
  }

  if (schedule.frequency === "biweekly") {
    return {
      prev: addDays(nominalDate, -14),
      next: addDays(nominalDate, 14),
    };
  }

  if (schedule.frequency === "monthly") {
    const targetDay =
      schedule.dayOfMonth !== undefined
        ? schedule.dayOfMonth
        : Number(schedule.anchorDate.split("-")[2]);

    let prevY = y!;
    let prevM = m! - 1;
    if (prevM < 1) {
      prevM = 12;
      prevY--;
    }
    const prev = formatYMD(
      prevY,
      prevM,
      Math.min(targetDay, getDaysInMonth(prevY, prevM)),
    );

    let nextY = y!;
    let nextM = m! + 1;
    if (nextM > 12) {
      nextM = 1;
      nextY++;
    }
    const next = formatYMD(
      nextY,
      nextM,
      Math.min(targetDay, getDaysInMonth(nextY, nextM)),
    );

    return { prev, next };
  }

  if (schedule.frequency === "semimonthly") {
    const day1 = Math.min(
      schedule.firstDay !== undefined ? schedule.firstDay : 15,
      schedule.secondDay !== undefined ? schedule.secondDay : 31,
    );
    const day2 = Math.max(
      schedule.firstDay !== undefined ? schedule.firstDay : 15,
      schedule.secondDay !== undefined ? schedule.secondDay : 31,
    );
    const maxDaysCurr = getDaysInMonth(y!, m!);
    const isFirst = d === Math.min(day1, maxDaysCurr);

    if (isFirst) {
      let prevY = y!;
      let prevM = m! - 1;
      if (prevM < 1) {
        prevM = 12;
        prevY--;
      }
      const prev = formatYMD(
        prevY,
        prevM,
        Math.min(day2, getDaysInMonth(prevY, prevM)),
      );
      const next = formatYMD(y!, m!, Math.min(day2, maxDaysCurr));
      return { prev, next };
    } else {
      const prev = formatYMD(y!, m!, Math.min(day1, maxDaysCurr));
      let nextY = y!;
      let nextM = m! + 1;
      if (nextM > 12) {
        nextM = 1;
        nextY++;
      }
      const next = formatYMD(
        nextY,
        nextM,
        Math.min(day1, getDaysInMonth(nextY, nextM)),
      );
      return { prev, next };
    }
  }

  // Manual mode:
  const first = schedule.anchorDate;
  const second = schedule.manualFollowingPayday || addDays(first, 14);
  const rawDiff = daysBetween(first, second);
  const diff = rawDiff > 0 ? rawDiff : 14;
  if (nominalDate === first) {
    return {
      prev: addDays(first, -diff),
      next: second,
    };
  }
  if (nominalDate === second) {
    return {
      prev: first,
      next: addDays(second, diff),
    };
  }
  if (nominalDate > second) {
    return {
      prev: addDays(nominalDate, -diff),
      next: addDays(nominalDate, diff),
    };
  }
  return {
    prev: addDays(nominalDate, -diff),
    next: addDays(nominalDate, diff),
  };
}

export function getEffectiveOccurrenceDate(
  schedule: PaydaySchedule,
  nominal: string,
  overrides: PaydayOverride[] = schedule.overrides || [],
): string {
  const ov = overrides.find((o) => o.scheduledDate === nominal);
  if (ov) return ov.overrideDate;
  if (
    schedule.frequency === "manual" &&
    (nominal === schedule.anchorDate ||
      nominal === schedule.manualFollowingPayday)
  ) {
    return nominal;
  }
  return adjustForWeekend(nominal, schedule.weekendRule);
}

export function getUpcomingPaydays(
  schedule: PaydaySchedule,
  asOf: string = today(),
  count: number = 3,
): string[] {
  if (count <= 0) return [];

  const effectiveAsOf = isValidDateString(asOf) ? asOf : today();
  const nominals = new Set<string>();

  // Include any scheduledDate explicitly overridden that belongs to this schedule
  for (const o of schedule.overrides || []) {
    if (o && isValidDateString(o.scheduledDate)) {
      if (resolveNominalOccurrenceDate(schedule, o.scheduledDate) !== null) {
        nominals.add(o.scheduledDate);
      }
    }
  }

  if (schedule.frequency === "manual") {
    const first = isValidDateString(schedule.anchorDate)
      ? schedule.anchorDate
      : effectiveAsOf;
    const manualSecond = schedule.manualFollowingPayday;
    const second: string =
      isValidDateString(manualSecond) && manualSecond > first
        ? manualSecond
        : addDays(first, 14);
    const rawDiff = daysBetween(first, second);
    const interval = rawDiff > 0 ? rawDiff : 14;

    nominals.add(first);
    nominals.add(second);

    const forwardSteps = Math.max(
      count + 5,
      Math.ceil(daysBetween(second, effectiveAsOf) / interval) + count + 10,
    );
    for (let i = 1; i <= forwardSteps; i++) {
      nominals.add(addDays(second, i * interval));
    }
  } else if (schedule.frequency === "weekly") {
    const anchor = isValidDateString(schedule.anchorDate)
      ? schedule.anchorDate
      : effectiveAsOf;
    const diff = daysBetween(anchor, effectiveAsOf);
    const kCenter = Math.floor(diff / 7);
    for (let k = kCenter - 14; k <= kCenter + count + 20; k++) {
      nominals.add(addDays(anchor, k * 7));
    }
  } else if (schedule.frequency === "biweekly") {
    const anchor = isValidDateString(schedule.anchorDate)
      ? schedule.anchorDate
      : effectiveAsOf;
    const diff = daysBetween(anchor, effectiveAsOf);
    const kCenter = Math.floor(diff / 14);
    for (let k = kCenter - 8; k <= kCenter + count + 15; k++) {
      nominals.add(addDays(anchor, k * 14));
    }
  } else if (schedule.frequency === "monthly") {
    const anchorDay = isValidDateString(schedule.anchorDate)
      ? Number(schedule.anchorDate.split("-")[2])
      : 1;
    const targetDay =
      schedule.dayOfMonth !== undefined ? schedule.dayOfMonth : anchorDay;
    const [asOfY, asOfM] = effectiveAsOf.split("-").map(Number);
    for (let offset = -4; offset <= count + 12; offset++) {
      let m = asOfM! + offset;
      let y = asOfY!;
      while (m < 1) {
        m += 12;
        y -= 1;
      }
      while (m > 12) {
        m -= 12;
        y += 1;
      }
      const maxDays = getDaysInMonth(y, m);
      const clampedDay = Math.min(targetDay, maxDays);
      nominals.add(formatYMD(y, m, clampedDay));
    }
  } else if (schedule.frequency === "semimonthly") {
    const targetFirst =
      schedule.firstDay !== undefined ? schedule.firstDay : 15;
    const targetSecond =
      schedule.secondDay !== undefined ? schedule.secondDay : 31;
    const day1 = Math.min(targetFirst, targetSecond);
    const day2 = Math.max(targetFirst, targetSecond);
    const [asOfY, asOfM] = effectiveAsOf.split("-").map(Number);
    for (let offset = -4; offset <= count + 12; offset++) {
      let m = asOfM! + offset;
      let y = asOfY!;
      while (m < 1) {
        m += 12;
        y -= 1;
      }
      while (m > 12) {
        m -= 12;
        y += 1;
      }
      const maxDays = getDaysInMonth(y, m);
      nominals.add(formatYMD(y, m, Math.min(day1, maxDays)));
      nominals.add(formatYMD(y, m, Math.min(day2, maxDays)));
    }
  }

  const candidates = new Set<string>();
  for (const nom of nominals) {
    const effective = getEffectiveOccurrenceDate(
      schedule,
      nom,
      schedule.overrides,
    );
    if (isValidDateString(effective) && effective >= effectiveAsOf) {
      candidates.add(effective);
    }
  }

  const sorted = Array.from(candidates).sort((a, b) => a.localeCompare(b));
  return sorted.slice(0, count);
}

export function getNextPayday(
  schedule: PaydaySchedule,
  asOf: string = today(),
): string {
  const paydays = getUpcomingPaydays(schedule, asOf, 1);
  return paydays[0] || schedule.anchorDate || asOf;
}

export function getFollowingPaydayDate(
  schedule: PaydaySchedule,
  asOf: string = today(),
): string {
  const paydays = getUpcomingPaydays(schedule, asOf, 2);
  return paydays[1] || addDays(getNextPayday(schedule, asOf), 14);
}

export function getConfirmedUpcomingPaydays(
  schedule: PaydaySchedule | undefined,
  asOf: string = today(),
): string[] {
  if (!schedule) return [];
  const effectiveAsOf = isValidDateString(asOf) ? asOf : today();

  if (schedule.frequency !== "manual") {
    return getUpcomingPaydays(schedule, effectiveAsOf, 3);
  }

  const confirmed = new Set<string>();

  // 1. Check anchorDate if valid
  if (isValidDateString(schedule.anchorDate)) {
    const effectiveAnchor = getEffectiveOccurrenceDate(
      schedule,
      schedule.anchorDate,
      schedule.overrides,
    );
    if (isValidDateString(effectiveAnchor) && effectiveAnchor >= effectiveAsOf) {
      confirmed.add(effectiveAnchor);
    }
  }

  // 2. Check manualFollowingPayday if explicitly configured
  if (isValidDateString(schedule.manualFollowingPayday)) {
    const effectiveFollowing = getEffectiveOccurrenceDate(
      schedule,
      schedule.manualFollowingPayday,
      schedule.overrides,
    );
    if (
      isValidDateString(effectiveFollowing) &&
      effectiveFollowing >= effectiveAsOf
    ) {
      confirmed.add(effectiveFollowing);
    }
  }

  // 3. Check any valid, explicitly configured one-time overrides
  for (const o of schedule.overrides || []) {
    if (
      o &&
      isValidDateString(o.scheduledDate) &&
      isValidDateString(o.overrideDate)
    ) {
      // Must be a valid nominal occurrence on this manual schedule
      if (resolveNominalOccurrenceDate(schedule, o.scheduledDate) !== null) {
        if (o.overrideDate >= effectiveAsOf) {
          confirmed.add(o.overrideDate);
        }
      }
    }
  }

  return Array.from(confirmed).sort((a, b) => a.localeCompare(b));
}

export function validatePaydayOverride(
  schedule: PaydaySchedule,
  scheduledDate: string,
  overrideDate: string,
): OverrideValidationResult {
  if (!isValidDateString(scheduledDate)) {
    return {
      valid: false,
      error: "Scheduled date must be a valid date in YYYY-MM-DD format.",
    };
  }
  if (!isValidDateString(overrideDate)) {
    return {
      valid: false,
      error: "Override date must be a valid date in YYYY-MM-DD format.",
    };
  }

  const resolvedNominal = resolveNominalOccurrenceDate(schedule, scheduledDate);
  if (!resolvedNominal) {
    return {
      valid: false,
      error: `Date ${scheduledDate} is not a valid scheduled occurrence for this payday schedule.`,
    };
  }

  // Collision check against other active overrides
  const otherOverrides = (schedule.overrides || []).filter(
    (o) => o.scheduledDate !== resolvedNominal,
  );
  if (otherOverrides.some((o) => o.overrideDate === overrideDate)) {
    return {
      valid: false,
      error: `Override date ${overrideDate} collides with another payday override.`,
    };
  }

  // Ordering bounds check (cannot cross adjacent occurrences)
  const adjacent = getAdjacentOccurrences(schedule, resolvedNominal);
  const effectivePrev = getEffectiveOccurrenceDate(
    schedule,
    adjacent.prev,
    otherOverrides,
  );
  const effectiveNext = getEffectiveOccurrenceDate(
    schedule,
    adjacent.next,
    otherOverrides,
  );

  if (overrideDate <= effectivePrev) {
    return {
      valid: false,
      error: `Override date cannot be on or before the preceding payday (${effectivePrev}).`,
    };
  }

  if (overrideDate >= effectiveNext) {
    return {
      valid: false,
      error: `Override date cannot be on or after the following payday (${effectiveNext}).`,
    };
  }

  return { valid: true };
}

export function applyPaydayOverride(
  schedule: PaydaySchedule,
  override: Omit<PaydayOverride, "id" | "createdAt"> & {
    id?: string;
    createdAt?: string;
  },
): { success: boolean; error?: string; schedule: PaydaySchedule } {
  const resolvedNominal = resolveNominalOccurrenceDate(
    schedule,
    override.scheduledDate,
  );
  const validation = validatePaydayOverride(
    schedule,
    override.scheduledDate,
    override.overrideDate,
  );
  if (!validation.valid) {
    return { success: false, error: validation.error, schedule };
  }

  const nominalKey = resolvedNominal || override.scheduledDate;
  const id = override.id || uid();
  const createdAt = override.createdAt || new Date().toISOString();
  const entry: PaydayOverride = {
    id,
    scheduledDate: nominalKey,
    overrideDate: override.overrideDate,
    note: override.note,
    createdAt,
  };

  const nextOverrides = (schedule.overrides || []).filter(
    (o) => o.scheduledDate !== nominalKey,
  );
  nextOverrides.push(entry);
  nextOverrides.sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));

  return {
    success: true,
    schedule: {
      ...schedule,
      overrides: nextOverrides,
      configured: true,
    },
  };
}

export function removePaydayOverride(
  schedule: PaydaySchedule,
  scheduledDateOrId: string,
): PaydaySchedule {
  return {
    ...schedule,
    overrides: (schedule.overrides || []).filter(
      (o) =>
        o.id !== scheduledDateOrId && o.scheduledDate !== scheduledDateOrId,
    ),
  };
}

export interface ScheduleValidationResult {
  valid: boolean;
  errors: Record<string, string>;
  message?: string;
}

export function validatePaydaySchedule(
  schedule: Partial<PaydaySchedule>,
): ScheduleValidationResult {
  const errors: Record<string, string> = {};

  const validFrequencies: PaydayFrequency[] = [
    "weekly",
    "biweekly",
    "semimonthly",
    "monthly",
    "manual",
  ];
  if (!schedule.frequency || !validFrequencies.includes(schedule.frequency)) {
    errors.frequency = "Please select a valid schedule frequency.";
  }

  const validWeekendRules: WeekendRule[] = ["exact", "preceding_friday"];
  if (
    schedule.weekendRule !== undefined &&
    schedule.weekendRule !== null &&
    !validWeekendRules.includes(schedule.weekendRule)
  ) {
    errors.weekendRule = "Please select a valid weekend adjustment rule.";
  }

  // Anchor date validation
  if (!schedule.anchorDate || !isValidDateString(schedule.anchorDate)) {
    errors.anchorDate = "Please enter a valid anchor date in YYYY-MM-DD format.";
  }

  // Frequency-specific validations
  if (schedule.frequency === "monthly") {
    if (
      schedule.dayOfMonth === undefined ||
      schedule.dayOfMonth === null ||
      schedule.dayOfMonth === ("" as any)
    ) {
      errors.dayOfMonth = "Please enter a payday day of the month.";
    } else {
      const day = Number(schedule.dayOfMonth);
      if (!Number.isInteger(day) || day < 1 || day > 31) {
        errors.dayOfMonth = "Day of the month must be a whole number between 1 and 31.";
      }
    }
  } else if (schedule.frequency === "semimonthly") {
    let day1Valid = false;
    let day2Valid = false;
    let d1 = 0;
    let d2 = 0;

    if (
      schedule.firstDay === undefined ||
      schedule.firstDay === null ||
      schedule.firstDay === ("" as any)
    ) {
      errors.firstDay = "Please enter the first payday day.";
    } else {
      d1 = Number(schedule.firstDay);
      if (!Number.isInteger(d1) || d1 < 1 || d1 > 31) {
        errors.firstDay = "First payday day must be a whole number between 1 and 31.";
      } else {
        day1Valid = true;
      }
    }

    if (
      schedule.secondDay === undefined ||
      schedule.secondDay === null ||
      schedule.secondDay === ("" as any)
    ) {
      errors.secondDay = "Please enter the second payday day.";
    } else {
      d2 = Number(schedule.secondDay);
      if (!Number.isInteger(d2) || d2 < 1 || d2 > 31) {
        errors.secondDay = "Second payday day must be a whole number between 1 and 31.";
      } else {
        day2Valid = true;
      }
    }

    if (day1Valid && day2Valid && d1 === d2) {
      errors.secondDay = "The two payday days must be different days of the month.";
    }
  } else if (schedule.frequency === "manual") {
    if (
      schedule.manualFollowingPayday !== undefined &&
      schedule.manualFollowingPayday !== null &&
      schedule.manualFollowingPayday !== ""
    ) {
      if (!isValidDateString(schedule.manualFollowingPayday)) {
        errors.manualFollowingPayday =
          "Following payday must be a valid date in YYYY-MM-DD format.";
      } else if (
        isValidDateString(schedule.anchorDate) &&
        schedule.manualFollowingPayday <= schedule.anchorDate
      ) {
        errors.manualFollowingPayday =
          "Following payday must be strictly after the next payday.";
      }
    }
  }

  // Overrides validation if present
  if (Array.isArray(schedule.overrides)) {
    const dates = new Set<string>();
    for (const o of schedule.overrides) {
      if (
        !o ||
        !isValidDateString(o.scheduledDate) ||
        !isValidDateString(o.overrideDate)
      ) {
        errors.overrides = "All overrides must contain valid dates.";
        break;
      }
      if (dates.has(o.scheduledDate)) {
        errors.overrides =
          "Duplicate overrides for the same scheduled date are not allowed.";
        break;
      }
      dates.add(o.scheduledDate);

      // Verify that override scheduledDate is compatible with the schedule
      if (
        schedule.frequency &&
        schedule.anchorDate &&
        isValidDateString(schedule.anchorDate) &&
        !errors.frequency &&
        !errors.anchorDate &&
        !errors.dayOfMonth &&
        !errors.firstDay &&
        !errors.secondDay &&
        !errors.manualFollowingPayday
      ) {
        const fullSched: PaydaySchedule = {
          frequency: schedule.frequency,
          anchorDate: schedule.anchorDate,
          dayOfMonth:
            schedule.frequency === "monthly"
              ? Number(schedule.dayOfMonth)
              : undefined,
          firstDay:
            schedule.frequency === "semimonthly"
              ? Math.min(Number(schedule.firstDay), Number(schedule.secondDay))
              : undefined,
          secondDay:
            schedule.frequency === "semimonthly"
              ? Math.max(Number(schedule.firstDay), Number(schedule.secondDay))
              : undefined,
          weekendRule: schedule.weekendRule || "exact",
          manualFollowingPayday:
            schedule.frequency === "manual"
              ? schedule.manualFollowingPayday
              : undefined,
          overrides: [],
        };
        const resolved = resolveNominalOccurrenceDate(fullSched, o.scheduledDate);
        if (!resolved) {
          errors.overrides = `Override for ${o.scheduledDate} is not a valid occurrence for a ${schedule.frequency} schedule.`;
          break;
        }
      }
    }
  }

  const valid = Object.keys(errors).length === 0;
  const message = valid ? undefined : Object.values(errors)[0];
  return { valid, errors, message };
}

export function updatePaydaySchedule(
  state: State,
  draft: Partial<PaydaySchedule>,
): { success: boolean; errors?: Record<string, string>; message?: string } {
  const candidateOverrides = Array.isArray(draft.overrides)
    ? draft.overrides
    : state.paydaySchedule?.overrides || [];

  const candidateDraft: Partial<PaydaySchedule> = {
    ...draft,
    overrides: candidateOverrides,
  };

  const validation = validatePaydaySchedule(candidateDraft);
  if (!validation.valid) {
    return {
      success: false,
      errors: validation.errors,
      message: validation.message,
    };
  }

  const freq = draft.frequency!;
  const anchorDate = draft.anchorDate!;
  const weekendRule: WeekendRule =
    draft.weekendRule === "preceding_friday" ? "preceding_friday" : "exact";

  let dayOfMonth: number | undefined;
  if (freq === "monthly") {
    dayOfMonth = Math.round(Number(draft.dayOfMonth));
  }

  let firstDay: number | undefined;
  let secondDay: number | undefined;
  if (freq === "semimonthly") {
    const d1 = Math.round(Number(draft.firstDay));
    const d2 = Math.round(Number(draft.secondDay));
    firstDay = Math.min(d1, d2);
    secondDay = Math.max(d1, d2);
  }

  let manualFollowingPayday: string | undefined;
  if (
    freq === "manual" &&
    draft.manualFollowingPayday &&
    isValidDateString(draft.manualFollowingPayday)
  ) {
    manualFollowingPayday = draft.manualFollowingPayday;
  }

  const overrides = Array.isArray(draft.overrides)
    ? [...draft.overrides]
    : [...candidateOverrides];

  state.paydaySchedule = {
    frequency: freq,
    anchorDate,
    dayOfMonth,
    firstDay,
    secondDay,
    weekendRule,
    manualFollowingPayday,
    overrides,
    configured: true,
  };

  // Sync state.payday and state.followingPayday
  if (freq === "manual") {
    state.payday = anchorDate;
    state.followingPayday = manualFollowingPayday || addDays(anchorDate, 14);
  } else {
    state.payday = getCurrentPayday(state);
    state.followingPayday = getFollowingPayday(state);
  }

  return { success: true };
}

export function nextPayday() {
  return addDays(today(), 14);
}

export function getCurrentPayday(
  s: {
    payday: string;
    paydaySchedule?: PaydaySchedule;
  },
  asOf: string = today(),
): string {
  if (s.paydaySchedule && s.paydaySchedule.frequency !== "manual") {
    return getNextPayday(s.paydaySchedule, asOf);
  }
  return s.payday;
}

export function getFollowingPayday(
  s: {
    payday: string;
    followingPayday?: string;
    paydaySchedule?: PaydaySchedule;
  },
  asOf: string = today(),
): string {
  if (s.paydaySchedule && s.paydaySchedule.frequency !== "manual") {
    return getFollowingPaydayDate(s.paydaySchedule, asOf);
  }
  return s.followingPayday || addDays(s.payday, 14);
}

export function hasAccountLedgerActivity(account: Account, s: State): boolean {
  if (!s.transactions || !Array.isArray(s.transactions)) return false;
  return s.transactions.some((t) => {
    if (!isLedgerStatus(t.status)) return false;
    if (account.id === "acc-default-checking" && !t.accountId) return true;
    return t.accountId === account.id || t.targetAccountId === account.id;
  });
}

export function getAccountTransactionCount(account: Account | string, s: State): number {
  if (!s.transactions || !Array.isArray(s.transactions)) return 0;
  const accId = typeof account === "string" ? account : account.id;
  return s.transactions.filter(
    (t) =>
      t.accountId === accId ||
      t.targetAccountId === accId ||
      (!t.accountId && accId === "acc-default-checking"),
  ).length;
}

export type DeletionBlockReason =
  | "primary_checking"
  | "has_balance"
  | "has_transactions"
  | null;

export function getAccountDeletionBlockReason(
  account: Account | string,
  s: State,
): DeletionBlockReason {
  const accId = typeof account === "string" ? account : account.id;
  if (accId === "acc-default-checking") return "primary_checking";
  const acc = (s.accounts || []).find((a) => a.id === accId);
  if (!acc) return null;
  if (getAccountBalance(acc, s) !== 0) return "has_balance";
  if (getAccountTransactionCount(accId, s) > 0) return "has_transactions";
  return null;
}

export function canDeleteAccount(account: Account | string, s: State): boolean {
  return getAccountDeletionBlockReason(account, s) === null;
}

export function getAccountLedgerDelta(account: Account, s: State): number {
  if (!s.transactions || !Array.isArray(s.transactions)) return 0;

  let delta = 0;
  for (const t of s.transactions) {
    if (!isLedgerStatus(t.status)) continue;
    const kind = t.kind || "standard";
    const absAmt = Math.abs(t.amount);

    if (account.type === "credit") {
      // Credit card: balance represents debt owed
      if (kind === "standard") {
        const isThisAccount =
          t.accountId === account.id ||
          (!t.accountId && account.id === "acc-default-checking");
        if (isThisAccount) {
          if (t.amount < 0) {
            delta += absAmt; // Expense / purchase increases debt owed
          } else {
            delta -= absAmt; // Refund / credit reduces debt owed
          }
        }
      } else if (kind === "payment") {
        if (t.targetAccountId === account.id) {
          delta -= absAmt; // Payment to this card reduces debt owed
        }
      } else if (kind === "transfer") {
        if (t.accountId === account.id) {
          delta += absAmt; // Outflow / cash advance from credit card increases debt
        }
        if (t.targetAccountId === account.id) {
          delta -= absAmt; // Inflow to credit card reduces debt
        }
      }
    } else {
      // Cash accounts (checking / savings): balance represents cash assets
      if (kind === "standard") {
        const isThisAccount =
          t.accountId === account.id ||
          (!t.accountId && account.id === "acc-default-checking");
        if (isThisAccount) {
          delta += t.amount;
        }
      } else if (kind === "transfer") {
        if (t.accountId === account.id) {
          delta -= absAmt; // Outflow from source
        }
        if (t.targetAccountId === account.id) {
          delta += absAmt; // Inflow to destination
        }
      } else if (kind === "payment") {
        if (t.accountId === account.id) {
          delta -= absAmt; // Cash payment outflow
        }
      }
    }
  }
  return delta;
}

export function getAccountBalance(account: Account, s: State): number {
  const delta = getAccountLedgerDelta(account, s);
  const opening = account.opening || 0;
  if (account.id === "acc-default-checking") {
    const checkingOpening =
      opening !== 0
        ? opening
        : s && typeof s.opening === "number"
          ? s.opening
          : opening;
    return checkingOpening + delta;
  }
  if (hasAccountLedgerActivity(account, s)) {
    return opening + delta;
  }
  return account.balance !== undefined ? account.balance : opening;
}

export function getAvailableCredit(account: Account, s?: State): number {
  if (account.type !== "credit") return 0;
  const currentBalance = s ? getAccountBalance(account, s) : (account.balance !== undefined ? account.balance : account.opening);
  const limit = account.creditLimit || 0;
  return Math.max(0, limit - currentBalance);
}

export function accountTotals(s: State) {
  const accounts = s.accounts || [];
  const activeAccounts = accounts.filter((a) => !a.archived);
  const cashAccounts = activeAccounts.filter((a) => a.type === "checking" || a.type === "savings");
  const creditAccounts = activeAccounts.filter((a) => a.type === "credit");

  const totalCashAssets = cashAccounts.reduce((sum, a) => sum + getAccountBalance(a, s), 0);
  const totalCreditDebt = creditAccounts.reduce((sum, a) => sum + Math.max(0, getAccountBalance(a, s)), 0);
  const totalAvailableCredit = creditAccounts.reduce((sum, a) => sum + getAvailableCredit(a, s), 0);

  return {
    totalCashAssets,
    totalCreditDebt,
    totalAvailableCredit,
    activeCount: activeAccounts.length,
    archivedCount: accounts.length - activeAccounts.length,
  };
}

export type CreditCoverageStatus =
  | "zero_balance"
  | "statement_credit"
  | "fully_covered"
  | "partially_covered"
  | "uncovered";

export function getCreditCardCoverageStatus(coverage: {
  totalOwed: number;
  readyToPay: number;
  uncoveredDebt: number;
  statementCredit: number;
}): CreditCoverageStatus {
  if (coverage.statementCredit > 0) return "statement_credit";
  if (coverage.totalOwed === 0) return "zero_balance";
  if (coverage.uncoveredDebt === 0) return "fully_covered";
  if (coverage.readyToPay > 0) return "partially_covered";
  return "uncovered";
}

export interface CreditCardCoverage {
  totalOwed: number; // Current liability (Math.max(0, balance))
  readyToPay: number; // Actual cash reserved in checking for repayment
  uncoveredDebt: number; // Math.max(0, totalOwed - readyToPay)
  statementCredit: number; // Math.max(0, -balance)
  availableCredit: number; // Math.max(0, limit - balance)
  grossReserve: number; // Total reserve in pool before clamping
  assignedReserve: number; // Net manual reservations
  manualReleasable: number; // Actual remaining manual reserve eligible for release
  status: CreditCoverageStatus;
}

export function getCreditCardCoverage(
  account: Account,
  s: State,
  now = today(),
): CreditCardCoverage {
  if (account.type !== "credit") {
    return {
      totalOwed: 0,
      readyToPay: 0,
      uncoveredDebt: 0,
      statementCredit: 0,
      availableCredit: 0,
      grossReserve: 0,
      assignedReserve: 0,
      manualReleasable: 0,
      status: "zero_balance",
    };
  }

  const currentBalance = getAccountBalance(account, s);
  const totalOwed = Math.max(0, currentBalance);
  const statementCredit = Math.max(0, -currentBalance);

  const manualEntries = Array.isArray(account.paymentReservations)
    ? [...account.paymentReservations]
    : [];

  if (manualEntries.length === 0 && (account.assignedPaymentReserve || 0) > 0) {
    manualEntries.push({
      id: "baseline-reserve",
      amount: account.assignedPaymentReserve || 0,
      date: (account.updatedAt || account.createdAt || now).slice(0, 10),
      createdAt: account.updatedAt || account.createdAt || now,
    });
  }

  const assignedReserve = manualEntries.reduce((sum, r) => sum + r.amount, 0);

  const accountMap = new Map<string, Account>();
  const runningLiabilityByCard = new Map<string, number>();
  for (const acc of s.accounts || []) {
    accountMap.set(acc.id, acc);
    if (acc.type === "credit") {
      runningLiabilityByCard.set(acc.id, acc.opening);
    }
  }
  accountMap.set(account.id, account);
  runningLiabilityByCard.set(account.id, account.opening);

  interface TimelineEvent {
    type:
      | "credit_purchase"
      | "credit_refund"
      | "cash_purchase"
      | "cash_refund"
      | "payment"
      | "manual_reserve";
    amount: number;
    cardId?: string;
    category?: string;
    date: string;
    createdAt: string;
    isLegacyDebt?: boolean;
    txId?: string;
  }

  const events: TimelineEvent[] = [];

  for (const t of s.transactions || []) {
    if (!isLedgerStatus(t.status)) continue;
    const kind = t.kind || "standard";
    const absAmt = Math.abs(t.amount);
    const createdAt = t.createdAt || t.postedDate || t.date;
    const srcAcc = accountMap.get(t.accountId || "acc-default-checking");
    const isCreditSource = srcAcc ? srcAcc.type === "credit" : false;

    if (kind === "payment" && t.targetAccountId) {
      const targetAcc = accountMap.get(t.targetAccountId);
      if (targetAcc?.type === "credit" || t.targetAccountId === account.id) {
        events.push({
          type: "payment",
          amount: absAmt,
          cardId: t.targetAccountId,
          date: t.date,
          createdAt,
          txId: t.id,
        });
      }
    } else if (kind === "standard") {
      if (isCreditSource && srcAcc) {
        if (t.amount < 0) {
          events.push({
            type: "credit_purchase",
            amount: absAmt,
            cardId: srcAcc.id,
            category: t.category,
            date: t.date,
            createdAt,
            isLegacyDebt: Boolean(t.isLegacyDebt),
            txId: t.id,
          });
        } else if (t.amount > 0) {
          events.push({
            type: "credit_refund",
            amount: absAmt,
            cardId: srcAcc.id,
            category: t.category,
            date: t.date,
            createdAt,
            isLegacyDebt: Boolean(t.isLegacyDebt),
            txId: t.id,
          });
        }
      } else if (!t.isLegacyDebt) {
        if (t.amount < 0) {
          events.push({
            type: "cash_purchase",
            amount: absAmt,
            category: t.category,
            date: t.date,
            createdAt,
            txId: t.id,
          });
        } else if (t.amount > 0) {
          events.push({
            type: "cash_refund",
            amount: absAmt,
            category: t.category,
            date: t.date,
            createdAt,
            txId: t.id,
          });
        }
      }
    }
  }

  for (const r of manualEntries) {
    events.push({
      type: "manual_reserve",
      amount: r.amount,
      cardId: account.id,
      date: r.date,
      createdAt: r.createdAt || r.date,
    });
  }

  const typePriority: Record<TimelineEvent["type"], number> = {
    cash_refund: 1,
    credit_refund: 2,
    cash_purchase: 3,
    credit_purchase: 4,
    manual_reserve: 5,
    payment: 6,
  };
  events.sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    const tsA = a.createdAt.length === 10 ? `${a.createdAt}T00:00:00.000Z` : a.createdAt;
    const tsB = b.createdAt.length === 10 ? `${b.createdAt}T00:00:00.000Z` : b.createdAt;
    if (tsA !== tsB) return tsA.localeCompare(tsB);
    if (typePriority[a.type] !== typePriority[b.type]) {
      return typePriority[a.type] - typePriority[b.type];
    }
    return (a.txId || "").localeCompare(b.txId || "");
  });

  interface CategoryBudgetTracker {
    cashPurchases: number;
    cashRefunds: number;
    creditPurchases: number;
    creditRefunds: number;
    netAutoCovered: number;
  }
  const categoryBudgetMap = new Map<string, CategoryBudgetTracker>();

  const getTracker = (key: string): CategoryBudgetTracker => {
    let tr = categoryBudgetMap.get(key);
    if (!tr) {
      tr = {
        cashPurchases: 0,
        cashRefunds: 0,
        creditPurchases: 0,
        creditRefunds: 0,
        netAutoCovered: 0,
      };
      categoryBudgetMap.set(key, tr);
    }
    return tr;
  };

  const getCategoryUsed = (key: string): number => {
    const tr = categoryBudgetMap.get(key);
    if (!tr) return 0;
    const netCash = Math.max(0, tr.cashPurchases - tr.cashRefunds);
    const netCredit = Math.max(0, tr.creditPurchases - tr.creditRefunds);
    return netCash + Math.max(netCredit, tr.netAutoCovered);
  };

  let reservePool = 0;

  interface ReserveLot {
    type: "auto" | "manual";
    amount: number;
    key?: string;
  }
  const reserveLots: ReserveLot[] = [];
  const autoLotsByCard = new Map<string, Array<{ amount: number; key: string }>>();
  const getCardAutoLots = (cardId: string) => {
    let lots = autoLotsByCard.get(cardId);
    if (!lots) {
      lots = [];
      autoLotsByCard.set(cardId, lots);
    }
    return lots;
  };

  for (const ev of events) {
    if (ev.type === "cash_purchase") {
      const month = ev.date.slice(0, 7);
      const cat = ev.category || "General";
      const key = `${month}:${cat.toLowerCase()}`;
      getTracker(key).cashPurchases += ev.amount;
    } else if (ev.type === "cash_refund") {
      const month = ev.date.slice(0, 7);
      const cat = ev.category || "General";
      const key = `${month}:${cat.toLowerCase()}`;
      getTracker(key).cashRefunds += ev.amount;
    } else if (ev.type === "credit_refund" && ev.cardId) {
      const prevLiab = runningLiabilityByCard.get(ev.cardId) ?? 0;
      const nextLiab = prevLiab - ev.amount;
      runningLiabilityByCard.set(ev.cardId, nextLiab);

      const cardAcc = accountMap.get(ev.cardId);
      const isEligible =
        !ev.isLegacyDebt &&
        (!cardAcc?.coveredCreditBaselineAt ||
          ev.date >= cardAcc.coveredCreditBaselineAt.slice(0, 7));
      if (isEligible) {
        const month = ev.date.slice(0, 7);
        const cat = ev.category || "General";
        const key = `${month}:${cat.toLowerCase()}`;
        getTracker(key).creditRefunds += ev.amount;
      }

      const cardAutoLots = getCardAutoLots(ev.cardId);
      const cardAutoPool = cardAutoLots.reduce((sum, l) => sum + l.amount, 0);
      const maxLiabilityForAuto = Math.max(0, nextLiab);
      if (cardAutoPool > maxLiabilityForAuto) {
        let excessAuto = cardAutoPool - maxLiabilityForAuto;
        for (let i = cardAutoLots.length - 1; i >= 0 && excessAuto > 0; i--) {
          const lot = cardAutoLots[i]!;
          if (lot.amount > 0) {
            const trim = Math.min(lot.amount, excessAuto);
            lot.amount -= trim;
            const tr = getTracker(lot.key);
            tr.netAutoCovered = Math.max(0, tr.netAutoCovered - trim);
            excessAuto -= trim;
          }
        }
      }

      if (ev.cardId === account.id) {
        const currentAutoPool = reserveLots
          .filter((l) => l.type === "auto")
          .reduce((sum, l) => sum + l.amount, 0);
        if (currentAutoPool > maxLiabilityForAuto) {
          let excessAuto = currentAutoPool - maxLiabilityForAuto;
          for (let i = reserveLots.length - 1; i >= 0 && excessAuto > 0; i--) {
            const lot = reserveLots[i]!;
            if (lot.type === "auto" && lot.amount > 0) {
              const trim = Math.min(lot.amount, excessAuto);
              lot.amount -= trim;
              reservePool = Math.max(0, reservePool - trim);
              excessAuto -= trim;
            }
          }
        }
      }
    } else if (ev.type === "credit_purchase" && ev.cardId) {
      const liabilityBefore = runningLiabilityByCard.get(ev.cardId) ?? 0;
      const nextLiab = liabilityBefore + ev.amount;
      runningLiabilityByCard.set(ev.cardId, nextLiab);

      const cardAcc =
        ev.cardId === account.id ? account : accountMap.get(ev.cardId);

      // Legacy debt transactions never auto-fund
      const isEligible =
        !ev.isLegacyDebt &&
        (!cardAcc?.coveredCreditBaselineAt ||
          ev.date >= cardAcc.coveredCreditBaselineAt.slice(0, 7));

      if (isEligible) {
        // Purchases when card is in statement credit absorb that credit first
        const absorbsCredit =
          liabilityBefore < 0
            ? Math.min(ev.amount, Math.abs(liabilityBefore))
            : 0;
        const netRequiringCoverage = ev.amount - absorbsCredit;

        if (netRequiringCoverage > 0) {
          const month = ev.date.slice(0, 7);
          const cat = ev.category || "General";
          const key = `${month}:${cat.toLowerCase()}`;
          const budget = (s.budgets || []).find(
            (b) => b.category.toLowerCase() === cat.toLowerCase(),
          );

          let coveredPortion = 0;
          if (budget) {
            const limit = budget.limit;
            const alreadyUsed = getCategoryUsed(key);
            const remaining = Math.max(0, limit - alreadyUsed);
            coveredPortion = Math.min(netRequiringCoverage, remaining);
          }

          const tr = getTracker(key);
          tr.creditPurchases += netRequiringCoverage;
          if (coveredPortion > 0) {
            tr.netAutoCovered += coveredPortion;
            getCardAutoLots(ev.cardId).push({ amount: coveredPortion, key });
          }

          if (ev.cardId === account.id) {
            reservePool += coveredPortion;
            if (coveredPortion > 0) {
              reserveLots.push({
                type: "auto",
                amount: coveredPortion,
                key,
              });
            }
          }
        }
      }
    } else if (ev.type === "payment" && ev.cardId) {
      const prevLiab = runningLiabilityByCard.get(ev.cardId) ?? 0;
      runningLiabilityByCard.set(ev.cardId, prevLiab - ev.amount);

      const cardAutoLots = getCardAutoLots(ev.cardId);
      let toConsumeCardAuto = ev.amount;
      for (let i = 0; i < cardAutoLots.length && toConsumeCardAuto > 0; i++) {
        const lot = cardAutoLots[i]!;
        const take = Math.min(lot.amount, toConsumeCardAuto);
        lot.amount -= take;
        toConsumeCardAuto -= take;
      }

      if (ev.cardId === account.id) {
        const consumed = Math.min(reservePool, ev.amount);
        reservePool -= consumed;
        let toConsume = ev.amount;
        for (let i = 0; i < reserveLots.length; i++) {
          const lot = reserveLots[i]!;
          if (toConsume <= 0) break;
          const take = Math.min(lot.amount, toConsume);
          lot.amount -= take;
          toConsume -= take;
        }
      }
    } else if (ev.type === "manual_reserve" && ev.cardId === account.id) {
      reservePool = Math.max(0, reservePool + ev.amount);
      if (ev.amount > 0) {
        reserveLots.push({ type: "manual", amount: ev.amount });
      } else if (ev.amount < 0) {
        let toRelease = Math.abs(ev.amount);
        for (let i = reserveLots.length - 1; i >= 0; i--) {
          const lot = reserveLots[i]!;
          if (lot.type === "manual") {
            const take = Math.min(lot.amount, toRelease);
            lot.amount -= take;
            toRelease -= take;
            if (toRelease <= 0) break;
          }
        }
      }
    }
  }

  const manualReservePool = reserveLots
    .filter((l) => l.type === "manual")
    .reduce((sum, l) => sum + l.amount, 0);
  const autoReservePool = reserveLots
    .filter((l) => l.type === "auto")
    .reduce((sum, l) => sum + l.amount, 0);

  const readyToPay = Math.max(0, Math.min(totalOwed, reservePool));
  const uncoveredDebt = Math.max(0, totalOwed - readyToPay);
  const availableCredit = getAvailableCredit(account, s);
  const manualInReadyToPay = Math.max(0, readyToPay - autoReservePool);
  const manualReleasable = Math.max(0, Math.min(manualReservePool, manualInReadyToPay));
  const status = getCreditCardCoverageStatus({
    totalOwed,
    readyToPay,
    uncoveredDebt,
    statementCredit,
  });

  return {
    totalOwed,
    readyToPay,
    uncoveredDebt,
    statementCredit,
    availableCredit,
    grossReserve: reservePool,
    assignedReserve,
    manualReleasable,
    status,
  };
}

export type CreditExpenseCoverageImpact = {
  status: "fully_covered" | "partially_covered" | "uncovered" | "neutral";
  totalAmount: number; // integer cents
  coveredAmount: number; // integer cents (backed by budget in Ready to Pay)
  uncoveredAmount: number; // integer cents (creates Uncovered Debt)
  statementCreditAbsorbed: number; // integer cents (absorbed by existing statement credit)
  isScheduled: boolean;
  category: string;
  hasBudget: boolean;
  budgetLimit: number; // integer cents
  budgetRemaining: number; // integer cents
  cardName: string;
  explanation: string;
};

const formatPreviewCurrency = (c: number): string => {
  const normalized = Math.round(c);
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    (normalized === 0 ? 0 : normalized) / 100,
  );
};

export function previewCreditCardExpenseImpact(
  s: State,
  account: Account,
  category: string,
  amountCents: number,
  date = today(),
  options?: {
    status?: TransactionStatus;
    existingTxId?: string;
  },
): CreditExpenseCoverageImpact {
  const cardName = account.name;
  const month = date.slice(0, 7);
  const cat = (category === "__custom__" ? "General" : category) || "General";
  const isScheduled =
    options?.status === "scheduled" || (!options?.status && date > today());

  // For transaction editing, simulate replacing the original transaction by evaluating against
  // a baseline state with existingTxId removed, preserving timeline accuracy without double-counting.
  const baseTransactions = options?.existingTxId
    ? (s.transactions || []).filter((t) => t.id !== options.existingTxId)
    : s.transactions || [];
  const baseState: State = { ...s, transactions: baseTransactions };

  const budget = (baseState.budgets || []).find(
    (b) => b.category.toLowerCase() === cat.toLowerCase(),
  );

  const budgetLimit = budget ? budget.limit : 0;
  const currentSpent = budget ? spent(baseState, budget.category, month) : 0;
  const budgetRemaining = budget ? Math.max(0, budgetLimit - currentSpent) : 0;

  if (account.type !== "credit") {
    const validAmount = Number.isFinite(amountCents) && amountCents > 0 ? Math.round(amountCents) : 0;
    return {
      status: validAmount === 0 ? "neutral" : "fully_covered",
      totalAmount: validAmount,
      coveredAmount: validAmount,
      uncoveredAmount: 0,
      statementCreditAbsorbed: 0,
      isScheduled,
      category: cat,
      hasBudget: Boolean(budget),
      budgetLimit,
      budgetRemaining,
      cardName,
      explanation: validAmount === 0
        ? "Enter an amount to see how this expense affects your cash balance."
        : (isScheduled
            ? "Scheduled purchase: Will directly decrease cash balance upon confirmation."
            : "Cash account charges directly decrease cash balance without creating debt."),
    };
  }

  const validAmount = Number.isFinite(amountCents) && amountCents > 0 ? Math.round(amountCents) : 0;

  if (validAmount === 0) {
    const covBefore = getCreditCardCoverage(account, baseState, date);
    let explanation = "Enter an amount to see how this purchase would affect your card.";
    if (covBefore.statementCredit > 0) {
      explanation = `Enter an amount to see how this purchase would affect your card. This card currently has ${formatPreviewCurrency(covBefore.statementCredit)} in statement credit available to absorb purchases.`;
    } else if (budget && budgetRemaining > 0) {
      explanation = `Enter an amount to see how this purchase would affect your card. ${cat} budget has ${formatPreviewCurrency(budgetRemaining)} available.`;
    }
    return {
      status: "neutral",
      totalAmount: 0,
      coveredAmount: 0,
      uncoveredAmount: 0,
      statementCreditAbsorbed: 0,
      isScheduled,
      category: cat,
      hasBudget: Boolean(budget),
      budgetLimit,
      budgetRemaining,
      cardName,
      explanation,
    };
  }

  // Simulate adding this purchase to the timeline to evaluate financial engine impact.
  // We simulate with status "posted" to determine its mathematical coverage capacity.
  const simTx: Transaction = {
    id: "__preview_sim__",
    name: "Preview",
    amount: -validAmount,
    category: cat,
    date,
    accountId: account.id,
    status: "posted",
    kind: "standard",
    createdAt: `${date}T12:00:00.000Z`,
  };

  const covBefore = getCreditCardCoverage(account, baseState, date);
  const covAfter = getCreditCardCoverage(
    account,
    { ...baseState, transactions: [...baseTransactions, simTx] },
    date,
  );

  // Exact partition of every single cent directly from the authoritative financial engine:
  // 1. Statement credit absorption (reduces negative card balance without creating debt)
  const statementCreditAbsorbed = Math.max(
    0,
    covBefore.statementCredit - covAfter.statementCredit,
  );

  // 2. New Ready to Pay coverage (cash in checking earmarked for card repayment)
  const coveredAmount = Math.max(0, covAfter.readyToPay - covBefore.readyToPay);

  // 3. New Uncovered Debt (card balance increase exceeding coverage and statement credit)
  const uncoveredAmount = Math.max(
    0,
    covAfter.uncoveredDebt - covBefore.uncoveredDebt,
  );

  let status: "fully_covered" | "partially_covered" | "uncovered";
  if (uncoveredAmount === 0) {
    status = "fully_covered";
  } else if (uncoveredAmount === validAmount) {
    status = "uncovered";
  } else {
    status = "partially_covered";
  }

  let explanation = "";
  if (isScheduled) {
    const schedPrefix =
      "Scheduled purchase: Will not affect card balance or Ready to Pay until confirmed. ";
    if (statementCreditAbsorbed === validAmount) {
      explanation = `${schedPrefix}When posted, all ${formatPreviewCurrency(validAmount)} will be absorbed by statement credit (${formatPreviewCurrency(covBefore.statementCredit)} available on card). Does not create debt.`;
    } else if (statementCreditAbsorbed > 0 && coveredAmount > 0 && uncoveredAmount === 0) {
      explanation = `${schedPrefix}When posted, ${formatPreviewCurrency(statementCreditAbsorbed)} will be absorbed by statement credit, and ${formatPreviewCurrency(coveredAmount)} will be backed by cash in Ready to Pay.`;
    } else if (statementCreditAbsorbed > 0 && coveredAmount === 0 && uncoveredAmount > 0) {
      explanation = `${schedPrefix}When posted, ${formatPreviewCurrency(statementCreditAbsorbed)} will be absorbed by statement credit, and ${formatPreviewCurrency(uncoveredAmount)} will create Uncovered Debt (${cat} has no remaining budget).`;
    } else if (statementCreditAbsorbed > 0 && coveredAmount > 0 && uncoveredAmount > 0) {
      explanation = `${schedPrefix}When posted, ${formatPreviewCurrency(statementCreditAbsorbed)} will be absorbed by statement credit, ${formatPreviewCurrency(coveredAmount)} will be backed in Ready to Pay, and ${formatPreviewCurrency(uncoveredAmount)} will create Uncovered Debt.`;
    } else if (coveredAmount === validAmount) {
      explanation = `${schedPrefix}When posted, all ${formatPreviewCurrency(validAmount)} will be backed by cash in Ready to Pay.`;
    } else if (coveredAmount > 0 && uncoveredAmount > 0) {
      explanation = `${schedPrefix}When posted, ${formatPreviewCurrency(coveredAmount)} will be backed in Ready to Pay, and ${formatPreviewCurrency(uncoveredAmount)} will create Uncovered Debt.`;
    } else {
      explanation = `${schedPrefix}When posted, full ${formatPreviewCurrency(validAmount)} will create Uncovered Debt because ${cat} has no remaining budget.`;
    }
  } else {
    if (statementCreditAbsorbed === validAmount) {
      explanation = `All ${formatPreviewCurrency(validAmount)} absorbed by statement credit (${formatPreviewCurrency(covBefore.statementCredit)} available on card). Does not create debt or reserve cash.`;
    } else if (statementCreditAbsorbed > 0 && coveredAmount > 0 && uncoveredAmount === 0) {
      explanation = `Fully covered: ${formatPreviewCurrency(statementCreditAbsorbed)} absorbed by statement credit, and ${formatPreviewCurrency(coveredAmount)} backed by cash in Ready to Pay. Safe to Spend is preserved.`;
    } else if (statementCreditAbsorbed > 0 && coveredAmount === 0 && uncoveredAmount > 0) {
      explanation = `Partially covered: ${formatPreviewCurrency(statementCreditAbsorbed)} absorbed by statement credit, but ${formatPreviewCurrency(uncoveredAmount)} creates Uncovered Debt (${cat} has no remaining budget).`;
    } else if (statementCreditAbsorbed > 0 && coveredAmount > 0 && uncoveredAmount > 0) {
      explanation = `Partially covered: ${formatPreviewCurrency(statementCreditAbsorbed)} absorbed by statement credit, ${formatPreviewCurrency(coveredAmount)} backed in Ready to Pay, and ${formatPreviewCurrency(uncoveredAmount)} creates Uncovered Debt.`;
    } else if (coveredAmount === validAmount) {
      explanation = `Fully covered: All ${formatPreviewCurrency(validAmount)} will be backed by cash in Ready to Pay. Safe to Spend is preserved.`;
    } else if (coveredAmount > 0 && uncoveredAmount > 0) {
      explanation = `Partially covered: ${formatPreviewCurrency(coveredAmount)} backed in Ready to Pay, but ${formatPreviewCurrency(uncoveredAmount)} exceeds budget and creates Uncovered Debt (not yet reserved from Safe to Spend).`;
    } else {
      explanation = `Uncovered: Full ${formatPreviewCurrency(validAmount)} creates Uncovered Debt because ${cat} has no remaining budget. Safe to Spend is not reduced until you reserve cash or make a payment.`;
    }
  }

  return {
    status,
    totalAmount: validAmount,
    coveredAmount,
    uncoveredAmount,
    statementCreditAbsorbed,
    isScheduled,
    category: cat,
    hasBudget: Boolean(budget),
    budgetLimit,
    budgetRemaining,
    cardName,
    explanation,
  };
}

export function assignCardPaymentReserve(
  account: Account,
  amount: number,
  now = today(),
): void {
  if (account.type !== "credit" || amount <= 0) return;
  if (!Array.isArray(account.paymentReservations)) {
    account.paymentReservations = [];
  }
  const dateStr = now.slice(0, 10);
  const createdStr = now.length > 10 ? now : `${dateStr}T00:00:00.000Z`;
  const entry: PaymentReservation = {
    id: uid(),
    amount,
    date: dateStr,
    createdAt: createdStr,
  };
  account.paymentReservations.push(entry);
  account.assignedPaymentReserve = account.paymentReservations.reduce(
    (sum, r) => sum + r.amount,
    0,
  );
  account.updatedAt = createdStr;
}

export function releaseCardPaymentReserve(
  account: Account,
  amount: number,
  s: State,
  now = today(),
): boolean {
  if (account.type !== "credit" || amount <= 0) return false;
  const coverage = getCreditCardCoverage(account, s, now);
  if (amount > coverage.manualReleasable) return false;

  if (!Array.isArray(account.paymentReservations)) {
    account.paymentReservations = [];
  }
  const dateStr = now.slice(0, 10);
  const createdStr = now.length > 10 ? now : `${dateStr}T00:00:00.000Z`;
  const entry: PaymentReservation = {
    id: uid(),
    amount: -amount,
    date: dateStr,
    createdAt: createdStr,
  };
  account.paymentReservations.push(entry);
  account.assignedPaymentReserve = account.paymentReservations.reduce(
    (sum, r) => sum + r.amount,
    0,
  );
  account.updatedAt = createdStr;
  return true;
}

export function setCreditCardMinimumObligation(
  account: Account,
  dueDate: string,
  amount: number,
): Account {
  if (account.type !== "credit") return account;
  if (!isValidDateString(dueDate)) return account;
  if (typeof amount !== "number" || !Number.isFinite(amount) || amount < 0) {
    return account;
  }
  const rounded = Math.round(amount);
  const existing = account.minimumObligations || {};
  return {
    ...account,
    minimumObligations: {
      ...existing,
      [dueDate]: rounded,
    },
    updatedAt: today(),
  };
}

export function getCreditCardMinimumObligation(
  account: Account,
  dueDate: string,
): number | null {
  if (account.type !== "credit") return null;
  if (!isValidDateString(dueDate)) return null;
  const val = account.minimumObligations?.[dueDate];
  if (typeof val === "number" && Number.isFinite(val) && val >= 0) {
    return Math.round(val);
  }
  return null;
}

export function confirmCreditCardMinimum(
  account: Account,
  dueDate: string,
): Account {
  if (account.type !== "credit") return account;
  if (!isValidDateString(dueDate)) return account;
  if (
    typeof account.dueDay !== "number" ||
    !Number.isInteger(account.dueDay) ||
    account.dueDay < 1 ||
    account.dueDay > 31
  ) {
    return account;
  }
  const [y, m] = dueDate.split("-").map(Number);
  if (!y || !m) return account;
  const expectedDue = getCreditCardDueDate(account, y, m);
  if (!expectedDue || expectedDue !== dueDate) {
    return account;
  }

  const existing = Array.isArray(account.confirmedMinimumDueDates)
    ? account.confirmedMinimumDueDates
    : [];
  if (existing.includes(dueDate)) return account;
  return {
    ...account,
    confirmedMinimumDueDates: [...existing, dueDate],
    updatedAt: today(),
  };
}

export function unconfirmCreditCardMinimum(
  account: Account,
  dueDate: string,
): Account {
  if (account.type !== "credit") return account;
  if (!isValidDateString(dueDate)) return account;
  const existing = Array.isArray(account.confirmedMinimumDueDates)
    ? account.confirmedMinimumDueDates
    : [];
  if (!existing.includes(dueDate)) return account;
  return {
    ...account,
    confirmedMinimumDueDates: existing.filter((d) => d !== dueDate),
    updatedAt: today(),
  };
}

export function getMonthlyExpenses(s: State, month: string): number {
  if (!s || !Array.isArray(s.transactions)) return 0;
  return s.transactions
    .filter(
      (t) =>
        t.status !== "scheduled" &&
        (!t.status || isLedgerStatus(t.status)) &&
        !t.isLegacyDebt &&
        (t.kind === "standard" || !t.kind) &&
        t.amount < 0 &&
        t.date.startsWith(month),
    )
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);
}

export function getMonthlyIncome(s: State, month: string): number {
  if (!s || !Array.isArray(s.transactions)) return 0;
  return s.transactions
    .filter(
      (t) =>
        t.status !== "scheduled" &&
        (!t.status || isLedgerStatus(t.status)) &&
        !t.isLegacyDebt &&
        (t.kind === "standard" || !t.kind) &&
        t.amount > 0 &&
        t.date.startsWith(month),
    )
    .reduce((sum, t) => sum + t.amount, 0);
}

export type CreditCardMinimumStatus =
  | "covered"
  | "partially_covered"
  | "uncovered"
  | "not_applicable"
  | "overdue";

export type CreditCardObligationType = "recorded" | "estimated" | "none";

export interface CreditCardMinimumProtection {
  account: Account;
  totalOwed: number; // Current liability (integer cents)
  configuredMin: number; // Configured minimum payment (integer cents)
  configuredMinimum: number; // Alias
  effectiveMin: number; // Math.min(configuredMin, totalOwed)
  effectiveMinimum: number; // Alias
  dueDate: string | null; // Applicable due date (YYYY-MM-DD)
  dueCycle: "current" | "following" | "none";
  isDueInCurrentWindow: boolean;
  isDueInFollowingWindow: boolean;
  isOverdue: boolean;
  isConfirmedPaid: boolean;
  paidTowardCycle: number; // Payments already made toward this cycle
  remainingMinimumRequirement: number;
  readyToPay: number; // Cash already held in Ready to Pay
  additionalProtection: number; // Additional cash to reserve in Safe to Spend in current cycle
  additionalProtectionRequired: number; // Alias
  followingAdditionalProtection: number; // Additional cash needed if evaluated in following cycle
  status: CreditCardMinimumStatus;
  isEstimated: boolean; // True when obligation amount is inferred rather than from a recorded statement snapshot
  obligationType: CreditCardObligationType; // "recorded" | "estimated" | "none"
}

export interface CreditCardMinimumBreakdown {
  currentCycleMinimums: number; // Additional protection for minimums due in current window (or overdue)
  followingCycleMinimums: number; // Potential additional protection for minimums due in following window
  protectedFollowingMinimums: number; // Portions of followingCycleMinimums where account.protected === true
  totalAdditionalProtection: number; // currentCycleMinimums + protectedFollowingMinimums
  totalConfiguredMinimums: number;
  totalEffectiveMinimums: number;
  details: CreditCardMinimumProtection[];
  cards: CreditCardMinimumProtection[]; // Alias for details
}

export function getCreditCardDueDate(
  account: Account,
  year: number,
  month: number,
): string | null {
  if (
    typeof account.dueDay !== "number" ||
    !Number.isInteger(account.dueDay) ||
    account.dueDay < 1 ||
    account.dueDay > 31 ||
    year < 1900 ||
    year > 2200 ||
    month < 1 ||
    month > 12
  ) {
    return null;
  }
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const clampedDay = Math.min(account.dueDay, daysInMonth);
  return `${year}-${String(month).padStart(2, "0")}-${String(clampedDay).padStart(2, "0")}`;
}

export function getPastCreditCardDueDate(
  account: Account,
  asOf = today(),
): string | null {
  if (
    account.type !== "credit" ||
    typeof account.dueDay !== "number" ||
    !Number.isInteger(account.dueDay) ||
    account.dueDay < 1 ||
    account.dueDay > 31 ||
    !isValidDateString(asOf)
  ) {
    return null;
  }
  const [nowY, nowM] = asOf.split("-").map(Number);
  if (!nowY || !nowM) return null;
  const currentMonthDue = getCreditCardDueDate(account, nowY, nowM);
  if (!currentMonthDue) return null;

  if (asOf > currentMonthDue) {
    return currentMonthDue;
  }
  const [prevY, prevM] = nowM === 1 ? [nowY - 1, 12] : [nowY, nowM - 1];
  return getCreditCardDueDate(account, prevY, prevM);
}

export function updateCreditCardMinimumSettings(
  account: Account,
  newMinPayment: number | undefined,
  now = today(),
): Account {
  if (account.type !== "credit") return account;
  const sanitizedNewMin =
    typeof newMinPayment === "number" && Number.isFinite(newMinPayment) && newMinPayment > 0
      ? Math.round(newMinPayment)
      : undefined;

  // Never create a confirmed historical statement obligation solely from a later settings edit.
  // Preserve existing explicitly established occurrence-level obligations.
  return {
    ...account,
    minPayment: sanitizedNewMin,
    updatedAt: now,
  };
}

export function getCreditCardMinimumProtection(
  account: Account,
  s: State,
  now = today(),
): CreditCardMinimumProtection {
  const baseResult: CreditCardMinimumProtection = {
    account,
    totalOwed: 0,
    configuredMin: 0,
    configuredMinimum: 0,
    effectiveMin: 0,
    effectiveMinimum: 0,
    dueDate: null,
    dueCycle: "none",
    isDueInCurrentWindow: false,
    isDueInFollowingWindow: false,
    isOverdue: false,
    isConfirmedPaid: false,
    paidTowardCycle: 0,
    remainingMinimumRequirement: 0,
    readyToPay: 0,
    additionalProtection: 0,
    additionalProtectionRequired: 0,
    followingAdditionalProtection: 0,
    status: "not_applicable",
    isEstimated: false,
    obligationType: "none",
  };

  if (account.type !== "credit" || account.archived) {
    return baseResult;
  }

  const validNow = isValidDateString(now) ? now : today();
  const coverage = getCreditCardCoverage(account, s, validNow);
  const totalOwed = coverage.totalOwed;
  baseResult.totalOwed = totalOwed;
  baseResult.readyToPay = coverage.readyToPay;

  const rawMin = account.minPayment;
  const configuredMin =
    typeof rawMin === "number" && Number.isFinite(rawMin) && rawMin > 0
      ? Math.round(rawMin)
      : 0;
  baseResult.configuredMin = configuredMin;
  baseResult.configuredMinimum = configuredMin;

  if (totalOwed <= 0) {
    baseResult.status = "not_applicable";
    return baseResult;
  }

  if (configuredMin <= 0) {
    baseResult.status = "not_applicable";
    return baseResult;
  }

  if (
    typeof account.dueDay !== "number" ||
    !Number.isInteger(account.dueDay) ||
    account.dueDay < 1 ||
    account.dueDay > 31
  ) {
    baseResult.status = "not_applicable";
    return baseResult;
  }

  const effectiveMin = Math.min(configuredMin, totalOwed);
  baseResult.effectiveMin = effectiveMin;
  baseResult.effectiveMinimum = effectiveMin;

  const [nowY, nowM] = validNow.split("-").map(Number);
  const currentMonthDue = getCreditCardDueDate(account, nowY!, nowM!);
  if (!currentMonthDue) {
    baseResult.status = "not_applicable";
    return baseResult;
  }

  const [prevY, prevM] = nowM === 1 ? [nowY! - 1, 12] : [nowY!, nowM! - 1];
  const prevMonthDue =
    getCreditCardDueDate(account, prevY, prevM) ||
    `${prevY}-${String(prevM).padStart(2, "0")}-01`;

  const [nextY, nextM] = nowM === 12 ? [nowY! + 1, 1] : [nowY!, nowM! + 1];
  const nextMonthDue =
    getCreditCardDueDate(account, nextY, nextM) ||
    `${nextY}-${String(nextM).padStart(2, "0")}-01`;

  // Find all qualifying ledger payments to this card
  const payments = (s.transactions || []).filter(
    (t) =>
      isLedgerStatus(t.status) &&
      t.kind === "payment" &&
      t.targetAccountId === account.id &&
      t.amount < 0,
  );

  // Payday horizon windows
  const currentPayday = getCurrentPayday(s, validNow);
  const currentPaydayEnd =
    isValidDateString(currentPayday) && currentPayday >= validNow
      ? currentPayday
      : validNow;
  const rawFollowingEnd = getFollowingPayday(s, validNow);
  const followingEnd = isValidDateString(rawFollowingEnd)
    ? rawFollowingEnd
    : addDays(validNow, 14);

  let targetDueDate: string;
  let isOverdue = false;
  let isConfirmedPaid = false;
  let paidTowardCycle = 0;
  let remainingMinRequirement = 0;

  if (validNow <= currentMonthDue) {
    // Current month due date has NOT passed yet.
    // Check if the previous cycle (prevMonthDue) had an established snapshot obligation or active lifetime obligation.
    const prevSnapshot = getCreditCardMinimumObligation(account, prevMonthDue);
    const confirmedPrev = Boolean(
      account.confirmedMinimumDueDates?.includes(prevMonthDue),
    );

    const createdDate = account.createdAt ? account.createdAt.slice(0, 10) : "";
    const isKnownAccountCycle =
      isValidDateString(createdDate) && prevMonthDue >= createdDate;
    const shouldEvaluatePrev =
      prevSnapshot !== null ||
      (isKnownAccountCycle && configuredMin > 0 && account.dueDay !== undefined);
    const prevObligation = prevSnapshot !== null ? prevSnapshot : configuredMin;

    let isPrevUnfulfilled = false;
    let onTimePaidPrev = 0;
    let latePaidPrev = 0;
    let totalPaidPrev = 0;

    if (shouldEvaluatePrev && !confirmedPrev) {
      const [prevPrevY, prevPrevM] =
        prevM === 1 ? [prevY - 1, 12] : [prevY, prevM - 1];
      const prevPrevMonthDue =
        getCreditCardDueDate(account, prevPrevY, prevPrevM) ||
        `${prevPrevY}-${String(prevPrevM).padStart(2, "0")}-01`;

      const onTimePaymentsPrev = payments.filter(
        (t) => t.date > prevPrevMonthDue && t.date <= prevMonthDue,
      );
      onTimePaidPrev = onTimePaymentsPrev.reduce(
        (sum, t) => sum + Math.abs(t.amount),
        0,
      );
      const latePaymentsPrev = payments.filter(
        (t) => t.date > prevMonthDue && t.date <= validNow,
      );
      latePaidPrev = latePaymentsPrev.reduce(
        (sum, t) => sum + Math.abs(t.amount),
        0,
      );
      totalPaidPrev = onTimePaidPrev + latePaidPrev;

      if (totalPaidPrev < prevObligation) {
        isPrevUnfulfilled = true;
      }
    }

    if (isPrevUnfulfilled) {
      // Previous cycle obligation remains unfulfilled and is OVERDUE!
      targetDueDate = prevMonthDue;
      isOverdue = true;
      isConfirmedPaid = false;
      paidTowardCycle = totalPaidPrev;
      const rawRemaining = Math.max(0, prevObligation - paidTowardCycle);
      remainingMinRequirement = Math.min(rawRemaining, totalOwed);
      baseResult.configuredMin = prevObligation;
      baseResult.configuredMinimum = prevObligation;
      baseResult.effectiveMin = Math.min(prevObligation, totalOwed);
      baseResult.effectiveMinimum = baseResult.effectiveMin;
    } else {
      // Previous cycle is satisfied or has no snapshot. Active target is currentMonthDue.
      targetDueDate = currentMonthDue;
      isOverdue = false;
      const confirmedCurrent = Boolean(
        account.confirmedMinimumDueDates?.includes(currentMonthDue),
      );

      const onTimePayments = payments.filter(
        (t) => t.date > prevMonthDue && t.date <= currentMonthDue,
      );
      const onTimePaid = onTimePayments.reduce(
        (sum, t) => sum + Math.abs(t.amount),
        0,
      );

      // Portions of payments after prevMonthDue absorbed by previous cycle obligation
      const unfulfilledPrev =
        shouldEvaluatePrev && !confirmedPrev
          ? Math.max(0, prevObligation - onTimePaidPrev)
          : 0;
      const absorbedByPrev = Math.min(onTimePaid, unfulfilledPrev);
      const effectivePaidCurrent = Math.max(0, onTimePaid - absorbedByPrev);

      if (confirmedCurrent) {
        isConfirmedPaid = true;
        paidTowardCycle = Math.max(effectivePaidCurrent, effectiveMin);
        remainingMinRequirement = 0;
      } else {
        isConfirmedPaid = false;
        paidTowardCycle = effectivePaidCurrent;
        remainingMinRequirement = Math.max(0, effectiveMin - paidTowardCycle);
      }
    }
  } else {
    // Current month due date has PASSED (validNow > currentMonthDue)
    const currentSnapshot = getCreditCardMinimumObligation(
      account,
      currentMonthDue,
    );
    const createdDate = account.createdAt ? account.createdAt.slice(0, 10) : "";
    const isKnownAccountCycle =
      currentSnapshot !== null ||
      (!createdDate || (isValidDateString(createdDate) && currentMonthDue >= createdDate));

    if (!isKnownAccountCycle) {
      // The card was configured AFTER currentMonthDue with no recorded obligation.
      // Do not fabricate an overdue statement for a past cycle before account creation.
      targetDueDate = nextMonthDue;
      isOverdue = false;
      const confirmedNext = Boolean(
        account.confirmedMinimumDueDates?.includes(nextMonthDue),
      );
      if (confirmedNext) {
        isConfirmedPaid = true;
        paidTowardCycle = effectiveMin;
        remainingMinRequirement = 0;
      } else {
        isConfirmedPaid = false;
        paidTowardCycle = 0;
        remainingMinRequirement = effectiveMin;
      }
    } else {
      const confirmedCurrent = Boolean(
        account.confirmedMinimumDueDates?.includes(currentMonthDue),
      );
      const pastObligation =
        currentSnapshot !== null ? currentSnapshot : configuredMin;

      const onTimePayments = payments.filter(
        (t) => t.date > prevMonthDue && t.date <= currentMonthDue,
      );
      const onTimePaid = onTimePayments.reduce(
        (sum, t) => sum + Math.abs(t.amount),
        0,
      );

      const latePayments = payments.filter(
        (t) => t.date > currentMonthDue && t.date <= validNow,
      );
      const latePaid = latePayments.reduce(
        (sum, t) => sum + Math.abs(t.amount),
        0,
      );

      const totalPaidCurrentCycle = onTimePaid + latePaid;

      if (confirmedCurrent || totalPaidCurrentCycle >= pastObligation) {
        // Current month was satisfied on time or late! Target advances to next month
        targetDueDate = nextMonthDue;
        isOverdue = false;

        const confirmedNext = Boolean(
          account.confirmedMinimumDueDates?.includes(nextMonthDue),
        );
        if (confirmedNext) {
          isConfirmedPaid = true;
          paidTowardCycle = effectiveMin;
          remainingMinRequirement = 0;
        } else {
          isConfirmedPaid = false;
          // Absorption & excess attribution:
          // What portion of late payments was absorbed by the past minimum?
          const unfulfilledPastMin = confirmedCurrent
            ? 0
            : Math.max(0, pastObligation - onTimePaid);
          const excessLatePaid = Math.max(0, latePaid - unfulfilledPastMin);
          paidTowardCycle = excessLatePaid;
          remainingMinRequirement = Math.max(0, effectiveMin - paidTowardCycle);
        }
      } else {
        // Current month minimum is OVERDUE!
        targetDueDate = currentMonthDue;
        isOverdue = true;
        isConfirmedPaid = false;
        paidTowardCycle = totalPaidCurrentCycle;
        const rawRemaining = Math.max(0, pastObligation - paidTowardCycle);
        remainingMinRequirement = Math.min(rawRemaining, totalOwed);
        baseResult.configuredMin = pastObligation;
        baseResult.configuredMinimum = pastObligation;
        baseResult.effectiveMin = Math.min(pastObligation, totalOwed);
        baseResult.effectiveMinimum = baseResult.effectiveMin;
      }
    }
  }

  baseResult.dueDate = targetDueDate;
  baseResult.isOverdue = isOverdue;
  baseResult.isConfirmedPaid = isConfirmedPaid;
  baseResult.paidTowardCycle = paidTowardCycle;
  baseResult.remainingMinimumRequirement = remainingMinRequirement;

  // Determine whether this obligation is an explicitly recorded snapshot or an inferred estimate
  if (targetDueDate) {
    const targetSnapshot = getCreditCardMinimumObligation(account, targetDueDate);
    if (targetSnapshot !== null) {
      baseResult.isEstimated = false;
      baseResult.obligationType = "recorded";
    } else {
      baseResult.isEstimated = true;
      baseResult.obligationType = "estimated";
    }
  } else {
    baseResult.isEstimated = false;
    baseResult.obligationType = "none";
  }

  // Window attribution
  if (isOverdue || targetDueDate <= currentPaydayEnd) {
    baseResult.dueCycle = "current";
    baseResult.isDueInCurrentWindow = true;
    baseResult.isDueInFollowingWindow = false;

    const additionalProtection = Math.max(
      0,
      remainingMinRequirement - coverage.readyToPay,
    );
    baseResult.additionalProtection = additionalProtection;
    baseResult.additionalProtectionRequired = additionalProtection;
    baseResult.followingAdditionalProtection = 0;

    if (isOverdue) {
      baseResult.status = "overdue";
    } else if (remainingMinRequirement === 0 || additionalProtection === 0) {
      baseResult.status = "covered";
    } else if (paidTowardCycle + coverage.readyToPay > 0) {
      baseResult.status = "partially_covered";
    } else {
      baseResult.status = "uncovered";
    }
  } else if (targetDueDate <= followingEnd) {
    baseResult.dueCycle = "following";
    baseResult.isDueInCurrentWindow = false;
    baseResult.isDueInFollowingWindow = true;

    const followingProtection = Math.max(
      0,
      remainingMinRequirement - coverage.readyToPay,
    );
    baseResult.followingAdditionalProtection = followingProtection;

    // Follows Phase 3A bill protection policy:
    // If account.protected is true, protect into following cycle; else reserve 0 for current paycheck
    if (account.protected) {
      baseResult.additionalProtection = followingProtection;
      baseResult.additionalProtectionRequired = followingProtection;
    } else {
      baseResult.additionalProtection = 0;
      baseResult.additionalProtectionRequired = 0;
    }

    if (remainingMinRequirement === 0 || followingProtection === 0) {
      baseResult.status = "covered";
    } else if (paidTowardCycle + coverage.readyToPay > 0) {
      baseResult.status = "partially_covered";
    } else {
      baseResult.status = "uncovered";
    }
  } else {
    // Beyond following payday horizon
    baseResult.dueCycle = "none";
    baseResult.isDueInCurrentWindow = false;
    baseResult.isDueInFollowingWindow = false;
    baseResult.additionalProtection = 0;
    baseResult.additionalProtectionRequired = 0;
    baseResult.followingAdditionalProtection = 0;

    if (remainingMinRequirement <= coverage.readyToPay) {
      baseResult.status = "covered";
    } else if (paidTowardCycle + coverage.readyToPay > 0) {
      baseResult.status = "partially_covered";
    } else {
      baseResult.status = "uncovered";
    }
  }

  return baseResult;
}

export function getCreditCardMinimumBreakdown(
  s: State,
  now = today(),
): CreditCardMinimumBreakdown {
  const activeCards = (s.accounts || []).filter(
    (a) => a.type === "credit" && !a.archived,
  );
  const details = activeCards.map((a) =>
    getCreditCardMinimumProtection(a, s, now),
  );

  let currentCycleMinimums = 0;
  let followingCycleMinimums = 0;
  let protectedFollowingMinimums = 0;

  for (const d of details) {
    if (d.dueCycle === "current") {
      currentCycleMinimums += d.additionalProtection;
    } else if (d.dueCycle === "following") {
      followingCycleMinimums += d.followingAdditionalProtection;
      if (d.account.protected) {
        protectedFollowingMinimums += d.additionalProtection;
      }
    }
  }

  const totalAdditionalProtection =
    currentCycleMinimums + protectedFollowingMinimums;

  const totalConfiguredMinimums = details.reduce(
    (sum, d) => sum + d.configuredMinimum,
    0,
  );
  const totalEffectiveMinimums = details.reduce(
    (sum, d) => sum + d.effectiveMinimum,
    0,
  );

  return {
    currentCycleMinimums,
    followingCycleMinimums,
    protectedFollowingMinimums,
    totalAdditionalProtection,
    totalConfiguredMinimums,
    totalEffectiveMinimums,
    details,
    cards: details,
  };
}

export function blank(): State {
  const payday = nextPayday();
  const d = today();
  const followingPayday = addDays(payday, 14);
  return {
    version: 5,
    demo: false,
    opening: 0,
    payday,
    followingPayday,
    paydaySchedule: {
      frequency: "manual",
      anchorDate: payday,
      manualFollowingPayday: followingPayday,
      weekendRule: "exact",
      overrides: [],
      configured: false,
    },
    workspaceCreatedAt: d,
    transactions: [],
    budgets: [],
    pots: [],
    bills: [],
    settledBills: [],
    accounts: [
      {
        id: "acc-default-checking",
        name: "Primary Checking",
        type: "checking",
        opening: 0,
        includeInSafeToSpend: true,
        archived: false,
        createdAt: d,
        updatedAt: d,
      },
    ],
  };
}

export function demo(): State {
  const d = today();
  const payday = nextPayday();
  const followingPayday = addDays(payday, 14);
  return {
    version: 5,
    demo: true,
    opening: 285675,
    payday,
    followingPayday,
    paydaySchedule: {
      frequency: "biweekly",
      anchorDate: payday,
      weekendRule: "exact",
      overrides: [],
      configured: true,
    },
    transactions: [
      {
        id: "t1",
        name: "Paycheck",
        amount: 240000,
        category: "Income",
        date: d,
        status: "posted",
        accountId: "acc-default-checking",
        kind: "standard",
      },
      {
        id: "t2",
        name: "Weekly groceries",
        amount: -8635,
        category: "Groceries",
        date: d,
        status: "posted",
        accountId: "acc-default-checking",
        kind: "standard",
      },
      {
        id: "t3",
        name: "Savory Bites Bistro",
        amount: -5550,
        category: "Dining Out",
        date: d,
        status: "posted",
        accountId: "acc-default-checking",
        kind: "standard",
      },
      {
        id: "t4",
        name: "Internet",
        amount: -10000,
        category: "Bills",
        date: d,
        billId: "b2",
        status: "posted",
        accountId: "acc-default-checking",
        kind: "standard",
      },
      {
        id: "t5",
        name: "Game night",
        amount: -1500,
        category: "Entertainment",
        date: d,
        status: "posted",
        accountId: "acc-default-checking",
        kind: "standard",
      },
      {
        id: "t6",
        name: "Coffee stop",
        amount: -690,
        category: "Dining Out",
        date: d,
        status: "posted",
        accountId: "acc-default-checking",
        kind: "standard",
      },
    ],
    budgets: [
      {
        id: "u1",
        name: "Groceries",
        category: "Groceries",
        limit: 40000,
        color: colors[0]!,
      },
      {
        id: "u2",
        name: "Dining Out",
        category: "Dining Out",
        limit: 15000,
        color: colors[1]!,
      },
      {
        id: "u3",
        name: "Entertainment",
        category: "Entertainment",
        limit: 10000,
        color: colors[2]!,
      },
    ],
    pots: [
      {
        id: "p1",
        name: "Rainy day",
        saved: 50000,
        target: 200000,
        color: colors[0]!,
      },
      {
        id: "p2",
        name: "Next adventure",
        saved: 25000,
        target: 150000,
        color: colors[2]!,
      },
      {
        id: "p3",
        name: "Gifts",
        saved: 10000,
        target: 30000,
        color: colors[1]!,
      },
    ],
    bills: [
      { id: "b1", name: "Rent", amount: 130000, day: 1, protected: true, settledDueDates: [] },
      { id: "b2", name: "Internet", amount: 10000, day: new Date().getDate(), protected: false, settledDueDates: [] },
      { id: "b3", name: "Phone", amount: 5500, day: 12, protected: false, settledDueDates: [] },
    ],
    settledBills: [],
    accounts: [
      {
        id: "acc-default-checking",
        name: "Primary Checking",
        type: "checking",
        opening: 285675,
        includeInSafeToSpend: true,
        archived: false,
        createdAt: d,
        updatedAt: d,
      },
      {
        id: "acc-demo-savings",
        name: "Emergency Savings",
        type: "savings",
        opening: 450000,
        balance: 450000,
        includeInSafeToSpend: false,
        archived: false,
        createdAt: d,
        updatedAt: d,
      },
      {
        id: "acc-demo-credit",
        name: "Mika Rewards Visa",
        type: "credit",
        opening: 35000,
        balance: 35000,
        creditLimit: 200000,
        dueDay: 22,
        minPayment: 3500,
        includeInSafeToSpend: false,
        archived: false,
        createdAt: d,
        updatedAt: d,
        assignedPaymentReserve: 0,
        paymentReservations: [],
        coveredCreditBaselineAt: d,
      },
    ],
  };
}

export const spent = (
  s: State,
  category: string,
  month = today().slice(0, 7),
): number => {
  const transactions = (s.transactions || []).filter(
    (t) =>
      isLedgerStatus(t.status) &&
      t.category.toLowerCase() === category.toLowerCase() &&
      t.date.startsWith(month) &&
      (t.kind === "standard" || !t.kind) &&
      !t.isLegacyDebt,
  );

  let cashPurchases = 0;
  let cashRefunds = 0;
  let creditPurchases = 0;
  let creditRefunds = 0;

  for (const t of transactions) {
    const acc = (s.accounts || []).find(
      (a) => a.id === (t.accountId || "acc-default-checking"),
    );
    const isCredit = acc ? acc.type === "credit" : false;
    const absAmt = Math.abs(t.amount);

    if (t.amount < 0) {
      if (isCredit) {
        creditPurchases += absAmt;
      } else {
        cashPurchases += absAmt;
      }
    } else if (t.amount > 0) {
      if (isCredit) {
        creditRefunds += absAmt;
      } else {
        cashRefunds += absAmt;
      }
    }
  }

  // Account isolation: cash refunds offset cash purchases; credit refunds offset credit purchases.
  // Credit card statement credits cannot offset cash purchases or create cash spending availability.
  const netCash = Math.max(0, cashPurchases - cashRefunds);
  const netCredit = Math.max(0, creditPurchases - creditRefunds);

  return netCash + netCredit;
};

export interface CategorySpending {
  name: string;
  amount: number; // Integer cents >= 0
  percentage: number; // 0-100 rounded
  exactPercentage: number; // 0-100 float for proportional visualization
  count: number; // Number of qualifying expense transactions
  color: string;
}

export interface InsightsSpendingSummary {
  periodMonth: string; // YYYY-MM
  periodLabel: string; // e.g. "October 2026"
  totalSpent: number; // Integer cents >= 0
  transactionCount: number; // Count of qualifying expense transactions
  largestCategory: CategorySpending | null;
  categories: CategorySpending[];
  observation: string;
}

export interface ReportingPeriod {
  id: "this_month" | "last_month";
  month: string; // YYYY-MM
  label: string; // "This month" or "Last month"
  fullLabel: string; // "October 2026"
}

export function getPreviousMonth(monthStr: string): string {
  const parts = monthStr.split("-").map(Number);
  const y = parts[0];
  const m = parts[1];
  if (!y || !m || isNaN(y) || isNaN(m) || m < 1 || m > 12) {
    const d = new Date();
    const currY = d.getFullYear();
    const currM = d.getMonth() + 1;
    const prevY = currM === 1 ? currY - 1 : currY;
    const prevM = currM === 1 ? 12 : currM - 1;
    return `${prevY}-${String(prevM).padStart(2, "0")}`;
  }
  const prevYear = m === 1 ? y - 1 : y;
  const prevMonth = m === 1 ? 12 : m - 1;
  return `${prevYear}-${String(prevMonth).padStart(2, "0")}`;
}

export function formatMonthYear(monthStr: string): string {
  if (!monthStr || !monthStr.includes("-")) return "";
  const [y, m] = monthStr.split("-").map(Number);
  if (!y || !m) return monthStr;
  const date = new Date(Date.UTC(y, m - 1, 1, 12, 0, 0));
  return date.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function formatShortMonth(monthStr: string, includeYear = false): string {
  if (!monthStr || !monthStr.includes("-")) return "";
  const [y, m] = monthStr.split("-").map(Number);
  if (!y || !m) return monthStr;
  const date = new Date(Date.UTC(y, m - 1, 1, 12, 0, 0));
  const shortM = date.toLocaleDateString("en-US", {
    month: "short",
    timeZone: "UTC",
  });
  if (includeYear) {
    const yr2 = String(y).slice(-2);
    return `${shortM} '${yr2}`;
  }
  return shortM;
}

export function formatFullMonthName(monthStr: string): string {
  if (!monthStr || !monthStr.includes("-")) return "";
  const [y, m] = monthStr.split("-").map(Number);
  if (!y || !m) return monthStr;
  const date = new Date(Date.UTC(y, m - 1, 1, 12, 0, 0));
  return date.toLocaleDateString("en-US", {
    month: "long",
    timeZone: "UTC",
  });
}

export function getRecentMonths(targetMonth: string, count = 6): string[] {
  const list: string[] = [];
  let cur = targetMonth;
  for (let i = 0; i < count; i++) {
    list.unshift(cur);
    cur = getPreviousMonth(cur);
  }
  return list;
}

export interface MonthComparison {
  selectedMonth: string; // "2026-10"
  selectedLabel: string; // "October 2026"
  selectedSpent: number; // integer cents
  prevMonth: string; // "2026-09"
  prevLabel: string; // "September 2026"
  prevSpentFull: number; // full previous month total
  prevSpentElapsed: number; // same elapsed days in previous month
  comparisonBaseline: number; // amount being compared against
  diffAmount: number; // selectedSpent - comparisonBaseline
  absDiffAmount: number;
  percentChange: number | null; // null when baseline is 0
  isPartialMonth: boolean;
  elapsedDays: number;
  daysInMonth: number;
  comparisonType: "full_month" | "same_elapsed_days";
  headline: string;
  hasPriorData: boolean;
}

export interface CategoryTrend {
  name: string;
  color: string;
  selectedAmount: number;
  prevAmount: number;
  diffAmount: number;
  absDiffAmount: number;
  percentChange: number | null;
  status: "increased" | "decreased" | "unchanged" | "new" | "no_spending";
  changeText: string;
  selectedCount: number;
  prevCount: number;
}

export interface MonthlyHistoryPoint {
  month: string; // "2026-10"
  shortLabel: string; // "Oct"
  fullLabel: string; // "October 2026"
  totalSpent: number; // integer cents
  transactionCount: number;
  isCurrentMonth: boolean;
  isPartial: boolean;
  percentageOfMax: number; // 0-100
}

export interface SpendingHistorySummary {
  months: MonthlyHistoryPoint[];
  maxSpent: number;
  averageSpent: number;
  totalSixMonthsSpent: number;
}

export function getReportingPeriods(now = today()): {
  thisMonth: ReportingPeriod;
  lastMonth: ReportingPeriod;
} {
  const thisMonthStr = now.slice(0, 7);
  const lastMonthStr = getPreviousMonth(thisMonthStr);
  return {
    thisMonth: {
      id: "this_month",
      month: thisMonthStr,
      label: "This month",
      fullLabel: formatMonthYear(thisMonthStr),
    },
    lastMonth: {
      id: "last_month",
      month: lastMonthStr,
      label: "Last month",
      fullLabel: formatMonthYear(lastMonthStr),
    },
  };
}

export function getInsightsSpending(
  s: State,
  month = today().slice(0, 7),
  now = today(),
): InsightsSpendingSummary {
  const targetMonth = month || now.slice(0, 7);
  const periodLabel = formatMonthYear(targetMonth);

  if (!s || !Array.isArray(s.transactions)) {
    return {
      periodMonth: targetMonth,
      periodLabel,
      totalSpent: 0,
      transactionCount: 0,
      largestCategory: null,
      categories: [],
      observation: "No spending recorded for this period yet.",
    };
  }

  // 1. Filter qualifying transactions in this calendar month
  // Qualifying rules:
  // - Valid ledger status: pending, cleared, or posted (and legacy !status)
  // - Strict future-date prevention: t.date <= now (cannot enter current spending prematurely even if marked pending/cleared)
  // - Exclude scheduled transactions: t.status !== "scheduled"
  // - Exclude legacy debt migration transactions: !t.isLegacyDebt
  // - Exclude non-standard transaction kinds: transfers and credit card debt repayments
  // - Exclude non-expense category groupings (Income, Transfer, Payment)
  const qualifyingTransactions = s.transactions.filter(
    (t) =>
      t.status !== "scheduled" &&
      t.date <= now &&
      (!t.status || isLedgerStatus(t.status)) &&
      !t.isLegacyDebt &&
      (t.kind === "standard" || !t.kind) &&
      t.date.startsWith(targetMonth),
  );

  const expenseTxList = qualifyingTransactions.filter((t) => {
    const cat = (t.category || "").trim().toLowerCase();
    return (
      cat !== "income" &&
      cat !== "transfer" &&
      cat !== "payment" &&
      cat !== "credit card payment"
    );
  });

  // 2. Discover all distinct expense categories present
  const categoryNames = new Set<string>();
  for (const t of expenseTxList) {
    if (t.category && t.category.trim()) {
      categoryNames.add(t.category.trim());
    }
  }

  // 3. Calculate category spending with full cross-account refund offsetting.
  // Within a category, refunds offset purchases across all owned accounts (e.g., a credit card purchase refunded to checking).
  // Net spending is clamped >= 0 so refunds in excess of purchases do not produce negative spending.
  const categoryBreakdown: CategorySpending[] = [];

  for (const catName of categoryNames) {
    const catTxs = expenseTxList.filter(
      (t) => t.category.trim().toLowerCase() === catName.toLowerCase(),
    );
    const catPurchases = catTxs
      .filter((t) => t.amount < 0)
      .reduce((sum, t) => sum + Math.abs(t.amount), 0);
    const catRefunds = catTxs
      .filter((t) => t.amount > 0)
      .reduce((sum, t) => sum + t.amount, 0);

    const catSpent = Math.max(0, catPurchases - catRefunds);
    const catExpenseCount = catTxs.filter((t) => t.amount < 0).length;

    if (catSpent > 0 || catExpenseCount > 0) {
      // Find budget color or assign deterministic theme color
      const matchingBudget = (s.budgets || []).find(
        (b) => b.category.toLowerCase() === catName.toLowerCase(),
      );
      let catColor = matchingBudget?.color;
      if (!catColor) {
        let hash = 0;
        for (let i = 0; i < catName.length; i++) {
          hash = (hash << 5) - hash + catName.charCodeAt(i);
          hash |= 0;
        }
        const colorIdx = Math.abs(hash) % colors.length;
        catColor = colors[colorIdx] || "#277c78";
      }

      categoryBreakdown.push({
        name: catName,
        amount: catSpent,
        percentage: 0,
        exactPercentage: 0,
        count: catExpenseCount,
        color: catColor,
      });
    }
  }

  // Filter out categories where net spent <= 0
  const activeCategories = categoryBreakdown.filter((c) => c.amount > 0);

  // Sort descending by amount, then alphabetically by name
  activeCategories.sort((a, b) => {
    if (b.amount !== a.amount) return b.amount - a.amount;
    return a.name.localeCompare(b.name);
  });

  const totalSpent = activeCategories.reduce((sum, c) => sum + c.amount, 0);
  const transactionCount = expenseTxList.filter((t) => t.amount < 0).length;

  // Calculate percentages
  for (const cat of activeCategories) {
    cat.exactPercentage = totalSpent > 0 ? (cat.amount / totalSpent) * 100 : 0;
    cat.percentage = Math.round(cat.exactPercentage);
  }

  const largestCategory =
    activeCategories.length > 0 ? activeCategories[0]! : null;

  // Generate one concise, factual, nonjudgmental observation
  const isCurrent = targetMonth === now.slice(0, 7);
  const timeContext = isCurrent ? "this month" : "last month";

  let observation = "No spending recorded for this period yet.";
  if (totalSpent > 0 && largestCategory) {
    if (activeCategories.length === 1) {
      observation = `${largestCategory.name} is your only recorded spending category ${timeContext}.`;
    } else {
      observation = `${largestCategory.name} is your largest recorded spending category ${timeContext}, accounting for ${largestCategory.percentage}% of your spending.`;
    }
  } else if (transactionCount > 0 && totalSpent === 0) {
    observation = `Recorded refunds offset all spending ${timeContext}.`;
  }

  return {
    periodMonth: targetMonth,
    periodLabel,
    totalSpent,
    transactionCount,
    largestCategory,
    categories: activeCategories,
    observation,
  };
}

function formatSpendingMoney(cents: number): string {
  const normalized = Math.round(cents);
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    (normalized === 0 ? 0 : normalized) / 100,
  );
}

export function getMonthComparison(
  s: State,
  selectedMonth = today().slice(0, 7),
  now = today(),
): MonthComparison {
  const currentMonth = now.slice(0, 7);
  const isCurrentMonth = selectedMonth === currentMonth;

  const [y, m] = selectedMonth.split("-").map(Number);
  const daysInSelectedMonth = getDaysInMonth(y!, m!);
  const currentDay = Number(now.slice(8, 10));

  const isPartialMonth = isCurrentMonth && currentDay < daysInSelectedMonth;
  const elapsedDays = isPartialMonth ? currentDay : daysInSelectedMonth;
  const daysInMonth = daysInSelectedMonth;

  const prevMonth = getPreviousMonth(selectedMonth);
  const selectedLabel = formatMonthYear(selectedMonth);
  const prevLabel = formatMonthYear(prevMonth);

  const [prevY, prevM] = prevMonth.split("-").map(Number);
  const daysInPrevMonth = getDaysInMonth(prevY!, prevM!);

  const selectedSummary = getInsightsSpending(s, selectedMonth, now);
  const selectedSpent = selectedSummary.totalSpent;

  // Previous month full total: evaluate at end of previous month
  const prevEndOfMonth = `${prevMonth}-${String(daysInPrevMonth).padStart(2, "0")}`;
  const prevSummaryFull = getInsightsSpending(s, prevMonth, prevEndOfMonth);
  const prevSpentFull = prevSummaryFull.totalSpent;

  // If partial month, calculate elapsed portion in previous month
  const clampedDay = Math.min(elapsedDays, daysInPrevMonth);
  const prevElapsedCutoff = `${prevMonth}-${String(clampedDay).padStart(2, "0")}`;
  const prevSummaryElapsed = getInsightsSpending(s, prevMonth, prevElapsedCutoff);
  const prevSpentElapsed = prevSummaryElapsed.totalSpent;

  const comparisonType: "full_month" | "same_elapsed_days" = isPartialMonth
    ? "same_elapsed_days"
    : "full_month";
  const comparisonBaseline = isPartialMonth ? prevSpentElapsed : prevSpentFull;

  const diffAmount = selectedSpent - comparisonBaseline;
  const absDiffAmount = Math.abs(diffAmount);

  const percentChange =
    comparisonBaseline > 0
      ? Math.round(((selectedSpent - comparisonBaseline) / comparisonBaseline) * 100)
      : null;

  const hasPriorData = prevSpentFull > 0 || prevSummaryFull.transactionCount > 0;

  // Neutral, factual headline
  let headline = "";
  const fullSel = formatFullMonthName(selectedMonth);
  const fullPrev = formatFullMonthName(prevMonth);

  if (comparisonBaseline === 0 && selectedSpent === 0) {
    headline = isPartialMonth
      ? `No spending recorded through day ${elapsedDays} in ${fullSel} or ${fullPrev}.`
      : `No spending recorded in ${fullSel} or ${fullPrev}.`;
  } else if (comparisonBaseline === 0 && selectedSpent > 0) {
    headline = isPartialMonth
      ? `Recorded spending is ${formatSpendingMoney(selectedSpent)} through day ${elapsedDays}. No spending was recorded at this point in ${fullPrev}.`
      : `Recorded spending is ${formatSpendingMoney(selectedSpent)}. No spending was recorded in ${fullPrev} for comparison.`;
  } else if (diffAmount > 0) {
    const pctStr = percentChange !== null ? ` (+${percentChange}%)` : "";
    headline = isPartialMonth
      ? `Through day ${elapsedDays}, recorded spending is ${formatSpendingMoney(absDiffAmount)} higher than at the same point in ${fullPrev}${pctStr}.`
      : `Spending increased by ${formatSpendingMoney(absDiffAmount)} compared with ${fullPrev}${pctStr}.`;
  } else if (diffAmount < 0) {
    const pctStr = percentChange !== null ? ` (${percentChange}%)` : "";
    headline = isPartialMonth
      ? `Through day ${elapsedDays}, recorded spending is ${formatSpendingMoney(absDiffAmount)} lower than at the same point in ${fullPrev}${pctStr}.`
      : `Spending decreased by ${formatSpendingMoney(absDiffAmount)} compared with ${fullPrev}${pctStr}.`;
  } else {
    headline = isPartialMonth
      ? `Through day ${elapsedDays}, recorded spending is identical to the same point in ${fullPrev}.`
      : `Recorded spending is unchanged compared with ${fullPrev}.`;
  }

  return {
    selectedMonth,
    selectedLabel,
    selectedSpent,
    prevMonth,
    prevLabel,
    prevSpentFull,
    prevSpentElapsed,
    comparisonBaseline,
    diffAmount,
    absDiffAmount,
    percentChange,
    isPartialMonth,
    elapsedDays,
    daysInMonth,
    comparisonType,
    headline,
    hasPriorData,
  };
}

export function getCategoryTrends(
  selectedSummary: InsightsSpendingSummary,
  prevSummary: InsightsSpendingSummary,
): CategoryTrend[] {
  const catNames = new Set<string>();
  for (const c of selectedSummary.categories) {
    catNames.add(c.name);
  }
  for (const c of prevSummary.categories) {
    catNames.add(c.name);
  }

  const trends: CategoryTrend[] = [];

  for (const name of catNames) {
    const selCat = selectedSummary.categories.find(
      (c) => c.name.toLowerCase() === name.toLowerCase(),
    );
    const prevCat = prevSummary.categories.find(
      (c) => c.name.toLowerCase() === name.toLowerCase(),
    );

    const selectedAmount = selCat ? selCat.amount : 0;
    const prevAmount = prevCat ? prevCat.amount : 0;
    const selectedCount = selCat ? selCat.count : 0;
    const prevCount = prevCat ? prevCat.count : 0;
    const color = selCat?.color || prevCat?.color || "#277c78";

    const diffAmount = selectedAmount - prevAmount;
    const absDiffAmount = Math.abs(diffAmount);

    let status: CategoryTrend["status"];
    let percentChange: number | null = null;
    let changeText = "";

    if (prevAmount === 0 && selectedAmount > 0) {
      status = "new";
      changeText = `+${formatSpendingMoney(selectedAmount)} (New)`;
    } else if (selectedAmount === 0 && prevAmount > 0) {
      status = "no_spending";
      percentChange = -100;
      changeText = `-${formatSpendingMoney(prevAmount)} (-100%)`;
    } else if (diffAmount > 0) {
      status = "increased";
      percentChange = Math.round(((selectedAmount - prevAmount) / prevAmount) * 100);
      changeText = `+${formatSpendingMoney(diffAmount)} (+${percentChange}%)`;
    } else if (diffAmount < 0) {
      status = "decreased";
      percentChange = Math.round(((selectedAmount - prevAmount) / prevAmount) * 100);
      changeText = `-${formatSpendingMoney(absDiffAmount)} (${percentChange}%)`;
    } else {
      status = "unchanged";
      percentChange = 0;
      changeText = `$0.00 (Unchanged)`;
    }

    trends.push({
      name,
      color,
      selectedAmount,
      prevAmount,
      diffAmount,
      absDiffAmount,
      percentChange,
      status,
      changeText,
      selectedCount,
      prevCount,
    });
  }

  // Sort by absolute dollar change descending, then alphabetically by name
  trends.sort((a, b) => {
    if (b.absDiffAmount !== a.absDiffAmount) {
      return b.absDiffAmount - a.absDiffAmount;
    }
    return a.name.localeCompare(b.name);
  });

  return trends;
}

export function getSpendingHistory(
  s: State,
  targetMonth = today().slice(0, 7),
  count = 6,
  now = today(),
): SpendingHistorySummary {
  const monthList = getRecentMonths(targetMonth, count);
  const currentMonth = now.slice(0, 7);

  const points: MonthlyHistoryPoint[] = [];

  for (const m of monthList) {
    const isCurrentMonth = m === currentMonth;
    const [y, mNum] = m.split("-").map(Number);
    const daysInM = getDaysInMonth(y!, mNum!);
    const isPartial = isCurrentMonth && Number(now.slice(8, 10)) < daysInM;

    // For past months, evaluate with now at month end to capture all settled transactions
    const evalNow = m < currentMonth ? `${m}-${String(daysInM).padStart(2, "0")}` : now;
    const summary = getInsightsSpending(s, m, evalNow);

    points.push({
      month: m,
      shortLabel: formatShortMonth(m),
      fullLabel: formatMonthYear(m),
      totalSpent: summary.totalSpent,
      transactionCount: summary.transactionCount,
      isCurrentMonth,
      isPartial,
      percentageOfMax: 0,
    });
  }

  const maxSpent = Math.max(0, ...points.map((p) => p.totalSpent));
  for (const p of points) {
    p.percentageOfMax = maxSpent > 0 ? Math.round((p.totalSpent / maxSpent) * 100) : 0;
  }

  const totalSixMonthsSpent = points.reduce((sum, p) => sum + p.totalSpent, 0);
  const monthsWithSpending = points.filter((p) => p.totalSpent > 0);
  const averageSpent =
    monthsWithSpending.length > 0
      ? Math.round(totalSixMonthsSpent / monthsWithSpending.length)
      : 0;

  return {
    months: points,
    maxSpent,
    averageSpent,
    totalSixMonthsSpent,
  };
}

export interface InsightsReconciliation {
  category: string;
  month: string;
  periodLabel: string;
  insightsNetSpent: number; // exact net spent from getInsightsSpending (clamped >= 0)
  qualifyingCount: number; // count of qualifying expense transactions contributing
  totalLedgerCount: number; // total transactions in list matching category and month
  scheduledCount: number; // scheduled transactions in category/month (excluded from Insights)
  futureCount: number; // future-dated transactions in category/month (excluded from Insights)
  transferCount: number; // transfers/payments in category/month (excluded from Insights)
  refundCount: number; // refunds in category/month (offsets purchases)
  refundTotal: number; // total refund dollars offsetting purchases
  grossExpenseTotal: number; // sum of qualifying negative purchase amounts
  hasAdditionalActivity: boolean; // true if ledger contains scheduled, future, transfers, or refunds
  reconciliationSummary: string; // clear explanatory sentence
}

export function getTransactionInsightsStatus(
  t: Transaction,
  now = today(),
): {
  status:
    | "qualifying_expense"
    | "refund_offset"
    | "scheduled_excluded"
    | "future_excluded"
    | "transfer_excluded";
  badgeLabel: string;
  explanation: string;
} {
  if (t.status === "scheduled") {
    return {
      status: "scheduled_excluded",
      badgeLabel: "Excluded · Scheduled",
      explanation: "Scheduled transactions do not count toward Insights totals until posted or cleared.",
    };
  }
  if (t.date > now) {
    return {
      status: "future_excluded",
      badgeLabel: "Excluded · Future-dated",
      explanation: "Future-dated transactions do not count toward Insights totals until their date arrives.",
    };
  }
  if (t.kind === "transfer" || t.kind === "payment") {
    return {
      status: "transfer_excluded",
      badgeLabel: "Excluded · Transfer / Repayment",
      explanation: "Transfers and debt repayments are excluded from spending Insights.",
    };
  }
  if (t.amount > 0) {
    return {
      status: "refund_offset",
      badgeLabel: "Refund offset",
      explanation: "Store refund offsetting recorded purchases within this category.",
    };
  }
  return {
    status: "qualifying_expense",
    badgeLabel: t.status === "pending" ? "Counts in Insights (Pending)" : "Counts in Insights",
    explanation: "Qualifying expense included in Insights spending totals.",
  };
}

export function getInsightsReconciliation(
  s: State,
  monthStr: string,
  categoryName: string,
  now = today(),
): InsightsReconciliation {
  const periodLabel = formatMonthYear(monthStr);
  const summary = getInsightsSpending(s, monthStr, now);

  const matchedCategory = summary.categories.find(
    (c) => c.name.toLowerCase() === categoryName.toLowerCase(),
  );
  const insightsNetSpent = matchedCategory ? matchedCategory.amount : 0;
  const qualifyingCount = matchedCategory ? matchedCategory.count : 0;

  const relevantTxs = (s.transactions || []).filter(
    (t) =>
      t.category &&
      t.category.toLowerCase() === categoryName.toLowerCase() &&
      t.date.startsWith(monthStr),
  );

  let scheduledCount = 0;
  let futureCount = 0;
  let transferCount = 0;
  let refundCount = 0;
  let refundTotal = 0;
  let grossExpenseTotal = 0;

  for (const t of relevantTxs) {
    if (t.status === "scheduled") {
      scheduledCount++;
    } else if (t.date > now) {
      futureCount++;
    } else if (t.kind === "transfer" || t.kind === "payment") {
      transferCount++;
    } else if (t.amount > 0) {
      refundCount++;
      refundTotal += t.amount;
    } else if (t.amount < 0 && (!t.status || isLedgerStatus(t.status)) && !t.isLegacyDebt) {
      grossExpenseTotal += Math.abs(t.amount);
    }
  }

  const hasAdditionalActivity =
    scheduledCount > 0 || futureCount > 0 || transferCount > 0 || refundCount > 0;

  const parts: string[] = [];
  if (scheduledCount > 0) {
    parts.push(
      `${scheduledCount} scheduled ${scheduledCount === 1 ? "transaction" : "transactions"} (excluded until confirmed)`,
    );
  }
  if (futureCount > 0) {
    parts.push(
      `${futureCount} future-dated ${futureCount === 1 ? "transaction" : "transactions"} (excluded until date arrives)`,
    );
  }
  if (transferCount > 0) {
    parts.push(
      `${transferCount} ${transferCount === 1 ? "transfer or debt payment" : "transfers or debt payments"} (excluded from spending)`,
    );
  }
  if (refundCount > 0) {
    parts.push(
      `${refundCount} ${refundCount === 1 ? "refund" : "refunds"} totaling ${formatSpendingMoney(refundTotal)} (offsets purchases)`,
    );
  }

  let reconciliationSummary = "";
  if (!hasAdditionalActivity) {
    reconciliationSummary = `All ${relevantTxs.length} recorded ${relevantTxs.length === 1 ? "transaction" : "transactions"} directly contribute to the ${formatSpendingMoney(insightsNetSpent)} Insights total.`;
  } else {
    reconciliationSummary = `Ledger includes additional activity: ${parts.join("; ")}. Only qualifying completed expenses and offsets contribute to the ${formatSpendingMoney(insightsNetSpent)} Insights total.`;
  }

  return {
    category: categoryName,
    month: monthStr,
    periodLabel,
    insightsNetSpent,
    qualifyingCount,
    totalLedgerCount: relevantTxs.length,
    scheduledCount,
    futureCount,
    transferCount,
    refundCount,
    refundTotal,
    grossExpenseTotal,
    hasAdditionalActivity,
    reconciliationSummary,
  };
}

export function dueDate(b: Bill, month: string) {
  const [y, m] = month.split("-").map(Number);
  const maxDays = getDaysInMonth(y!, m!);
  return `${month}-${String(Math.min(b.day, maxDays)).padStart(2, "0")}`;
}

export function getBillDueDate(b: Bill, year: number, month: number): string {
  const daysInMonth = getDaysInMonth(year, month);
  const clampedDay = Math.min(Math.max(1, b.day || 1), daysInMonth);
  return `${year}-${String(month).padStart(2, "0")}-${String(clampedDay).padStart(2, "0")}`;
}

export function nextDueDate(b: Bill, fromDate = today()): string {
  const [y, m] = fromDate.split("-").map(Number);
  const currentMonthDue = getBillDueDate(b, y!, m!);

  if (currentMonthDue >= fromDate) {
    return currentMonthDue;
  }

  const nextY = m === 12 ? y! + 1 : y!;
  const nextM = m === 12 ? 1 : m! + 1;
  return getBillDueDate(b, nextY, nextM);
}

export function isBillSettled(
  s: State,
  b: Bill,
  occurrenceDate: string,
): boolean {
  if (Array.isArray(b.settledDueDates) && b.settledDueDates.includes(occurrenceDate)) {
    return true;
  }
  if (
    Array.isArray(s.settledBills) &&
    s.settledBills.some((sb) => sb.billId === b.id && sb.dueDate === occurrenceDate)
  ) {
    return true;
  }
  return false;
}

function hasEarlierUnpaidOccurrence(
  s: State,
  b: Bill,
  occurrenceDate: string,
): boolean {
  let trackingStart = b.trackingStartDate;
  if (!isValidDateString(trackingStart)) {
    trackingStart = `${occurrenceDate.slice(0, 7)}-01`;
  }
  if (occurrenceDate <= trackingStart) {
    return false;
  }

  const [startYear, startMonth] = trackingStart.split("-").map(Number);
  const [occYear, occMonth] = occurrenceDate.split("-").map(Number);

  if (!startYear || !startMonth || !occYear || !occMonth) {
    return false;
  }

  let y = startYear;
  let m = startMonth;

  while (y < occYear || (y === occYear && m < occMonth)) {
    const due = getBillDueDate(b, y, m);
    if (due >= trackingStart && due < occurrenceDate) {
      if (!isBillPaid(s, b, due)) {
        return true;
      }
    }
    m++;
    if (m > 12) {
      m = 1;
      y++;
    }
  }

  return false;
}

export type BillPaymentStatus =
  | "unpaid"
  | "partially_paid"
  | "paid"
  | "overpaid";

export interface BillOccurrenceStatus {
  expectedAmount: number;
  paidAmount: number;
  remainingAmount: number;
  overpaidAmount: number;
  status: BillPaymentStatus;
  isSettled: boolean;
  transactions: Transaction[];
}

export function getBillOccurrenceStatus(
  s: State,
  b: Bill,
  occurrenceDate = nextDueDate(b, today()),
): BillOccurrenceStatus {
  const expectedAmount = b.amount;
  const isSettled = isBillSettled(s, b, occurrenceDate);

  // 1. Explicit occurrence linkage transactions (must be ledger status and expense payments)
  const explicitMatches = s.transactions.filter(
    (t) =>
      isLedgerStatus(t.status) &&
      t.billId === b.id &&
      t.amount < 0 &&
      t.billDueDate === occurrenceDate,
  );

  const qualifyingTransactions: Transaction[] = [...explicitMatches];

  // 2. Candidate legacy/unlinked transactions in the occurrence month (must be expense payments)
  // A legacy unlinked transaction matching this bill and month should attribute to this occurrence
  // even if an explicit payment is also present, provided it is unambiguous (single unlinked transaction in this month,
  // and no earlier unpaid occurrences).
  const occurrenceMonth = occurrenceDate.slice(0, 7);
  const unlinkedCandidates = s.transactions.filter(
    (t) =>
      isLedgerStatus(t.status) &&
      t.billId === b.id &&
      t.amount < 0 &&
      !t.billDueDate &&
      t.date.slice(0, 7) === occurrenceMonth,
  );

  if (unlinkedCandidates.length === 1) {
    if (!hasEarlierUnpaidOccurrence(s, b, occurrenceDate)) {
      qualifyingTransactions.push(unlinkedCandidates[0]!);
    }
  }

  const paidAmount = qualifyingTransactions.reduce(
    (sum, t) => sum + Math.abs(t.amount),
    0,
  );

  let remainingAmount = Math.max(0, expectedAmount - paidAmount);
  const overpaidAmount = Math.max(0, paidAmount - expectedAmount);

  if (isSettled) {
    remainingAmount = 0;
  }

  let status: BillPaymentStatus;
  if (remainingAmount === 0) {
    if (paidAmount > expectedAmount) {
      status = "overpaid";
    } else {
      status = "paid";
    }
  } else {
    if (paidAmount > 0) {
      status = "partially_paid";
    } else {
      status = "unpaid";
    }
  }

  return {
    expectedAmount,
    paidAmount,
    remainingAmount,
    overpaidAmount,
    status,
    isSettled,
    transactions: qualifyingTransactions,
  };
}

export function isBillPaid(
  s: State,
  b: Bill,
  occurrenceDate = nextDueDate(b, today()),
): boolean {
  return getBillOccurrenceStatus(s, b, occurrenceDate).remainingAmount === 0;
}

export function recordBillPayment(
  s: State,
  billId: string,
  options?: {
    dueDate?: string;
    accountId?: string;
    date?: string;
    amount?: number;
    name?: string;
    status?: TransactionStatus;
  },
): Transaction | null {
  const bill = s.bills.find((b) => b.id === billId);
  if (!bill) return null;

  // Validate date if explicitly provided
  if (options?.date !== undefined) {
    if (typeof options.date !== "string" || !isValidDateString(options.date)) {
      return null;
    }
  }
  const payDate = options?.date || today();

  // Validate dueDate if explicitly provided
  if (options?.dueDate !== undefined) {
    if (
      typeof options.dueDate !== "string" ||
      !isValidDateString(options.dueDate)
    ) {
      return null;
    }
  }
  let explicitDueDate = options?.dueDate;

  if (!explicitDueDate) {
    explicitDueDate = nextUnpaidDueDate(s, bill, payDate);
  }

  if (!isValidDateString(explicitDueDate)) {
    const [pY, pM] = payDate.split("-").map(Number);
    explicitDueDate = getBillDueDate(bill, pY || 2026, pM || 1);
  }

  if (!isValidDateString(explicitDueDate)) {
    return null;
  }

  // Validate supported status if provided
  const supportedStatuses: TransactionStatus[] = [
    "scheduled",
    "pending",
    "cleared",
    "posted",
  ];
  if (
    options?.status !== undefined &&
    !supportedStatuses.includes(options.status)
  ) {
    return null;
  }
  const txStatus: TransactionStatus = options?.status || "posted";

  // Validate amount
  let paymentAmount: number;
  if (options?.amount !== undefined) {
    if (
      typeof options.amount !== "number" ||
      !Number.isFinite(options.amount) ||
      Number.isNaN(options.amount) ||
      options.amount <= 0 ||
      !Number.isInteger(options.amount)
    ) {
      return null;
    }
    paymentAmount = options.amount;
  } else {
    const occStatus = getBillOccurrenceStatus(s, bill, explicitDueDate);
    paymentAmount =
      occStatus.remainingAmount > 0 ? occStatus.remainingAmount : bill.amount;
    if (
      typeof paymentAmount !== "number" ||
      !Number.isFinite(paymentAmount) ||
      Number.isNaN(paymentAmount) ||
      paymentAmount <= 0 ||
      !Number.isInteger(paymentAmount)
    ) {
      return null;
    }
  }

  const defaultChecking =
    s.accounts?.find((a) => a.type === "checking" && !a.archived)?.id ||
    "acc-default-checking";

  const targetAccountId = options?.accountId || defaultChecking;
  if (options?.accountId && s.accounts && s.accounts.length > 0) {
    const acct = s.accounts.find((a) => a.id === options.accountId);
    if (!acct) {
      return null;
    }
  }

  const tx: Transaction = {
    id: uid(),
    name: options?.name || bill.name,
    amount: -paymentAmount,
    category: "Bills",
    date: payDate,
    billId: bill.id,
    billDueDate: explicitDueDate,
    status: txStatus,
    postedDate: txStatus !== "scheduled" ? payDate : undefined,
    accountId: targetAccountId,
    kind: "standard",
    createdAt: new Date().toISOString(),
  };

  s.transactions.unshift(tx);
  return tx;
}

export function settleBillOccurrence(
  s: State,
  billId: string,
  occurrenceDate: string,
): boolean {
  const bill = s.bills.find((b) => b.id === billId);
  if (!bill) return false;

  // Prevent duplicate payment or settlement
  if (isBillPaid(s, bill, occurrenceDate)) {
    return false;
  }

  if (!Array.isArray(bill.settledDueDates)) {
    bill.settledDueDates = [];
  }
  if (!bill.settledDueDates.includes(occurrenceDate)) {
    bill.settledDueDates.push(occurrenceDate);
  }

  if (!Array.isArray(s.settledBills)) {
    s.settledBills = [];
  }
  if (!s.settledBills.some((sb) => sb.billId === billId && sb.dueDate === occurrenceDate)) {
    s.settledBills.push({ billId, dueDate: occurrenceDate, settledAt: today() });
  }

  return true;
}

export function unsettleBillOccurrence(
  s: State,
  billId: string,
  occurrenceDate: string,
): boolean {
  const bill = s.bills.find((b) => b.id === billId);
  if (bill && Array.isArray(bill.settledDueDates)) {
    bill.settledDueDates = bill.settledDueDates.filter((d) => d !== occurrenceDate);
  }
  if (Array.isArray(s.settledBills)) {
    s.settledBills = s.settledBills.filter(
      (sb) => !(sb.billId === billId && sb.dueDate === occurrenceDate),
    );
  }
  return true;
}

export function nextUnpaidDueDate(
  s: State,
  b: Bill,
  fromDate = today(),
): string {
  const validFrom = isValidDateString(fromDate) ? fromDate : today();
  let trackingStart = b.trackingStartDate;
  if (!isValidDateString(trackingStart)) {
    trackingStart = `${validFrom.slice(0, 7)}-01`;
  }
  const evalStart = trackingStart < validFrom ? trackingStart : validFrom;
  let [startY, startM] = evalStart.split("-").map(Number);
  let [fromY, fromM] = validFrom.split("-").map(Number);

  if (!startY || !startM || startY < 1900 || startY > 2200) {
    startY = Number(validFrom.slice(0, 4)) || 2026;
    startM = Number(validFrom.slice(5, 7)) || 1;
  }
  if (!fromY || !fromM || fromY < 1900 || fromY > 2200) {
    fromY = startY;
    fromM = startM;
  }

  // Look from evalStart up to 3 years past validFrom
  const futureHorizonYear = fromY + 3;
  const totalMonths = (futureHorizonYear - startY) * 12 + (fromM - startM) + 1;
  const maxSteps = Math.min(Math.max(totalMonths, 36), 3600);

  let y = startY;
  let m = startM;

  for (let i = 0; i < maxSteps; i++) {
    const due = getBillDueDate(b, y, m);
    if (due >= trackingStart) {
      if (!isBillPaid(s, b, due)) {
        return due;
      }
    }
    m++;
    if (m > 12) {
      m = 1;
      y++;
    }
  }
  return getBillDueDate(b, y, m);
}

export const paid = (s: State, b: Bill, month = today().slice(0, 7)): boolean => {
  const due = dueDate(b, month);
  return isBillPaid(s, b, due);
};

export const isBillUnpaidThisMonth = (
  s: State,
  b: Bill,
  now = today(),
): boolean => {
  const currentMonth = now.slice(0, 7);
  const thisMonthDue = dueDate(b, currentMonth);
  if (b.trackingStartDate && thisMonthDue < b.trackingStartDate) {
    return false;
  }
  // If the occurrence for this month is already paid or settled, it is not unpaid this month
  if (isBillPaid(s, b, thisMonthDue)) {
    return false;
  }
  // If the next unpaid occurrence is in a future month (e.g. next month / next cycle), it is not unpaid this month
  const nextUnpaid = nextUnpaidDueDate(s, b, now);
  if (nextUnpaid.slice(0, 7) > currentMonth) {
    return false;
  }
  return true;
};

export type BillReservationDetail = {
  bill: Bill;
  dueDate: string;
  amount: number;
  cycle: "current" | "following_protected";
};

export type BillReservationBreakdown = {
  currentCycleBills: number;
  protectedCycleBills: number;
  total: number;
  details: BillReservationDetail[];
  diagnostics: string[];
};

export function reserveBillsBreakdown(
  s: State,
  now = today(),
): BillReservationBreakdown {
  const diagnostics: string[] = [];
  const validNow = isValidDateString(now) ? now : today();
  if (validNow !== now) {
    diagnostics.push(`Invalid 'now' date '${now}'; fell back to '${validNow}'.`);
  }

  const currentPayday = getCurrentPayday(s, validNow);
  const currentPaydayEnd =
    isValidDateString(currentPayday) && currentPayday >= validNow
      ? currentPayday
      : validNow;
  const rawFollowingEnd = getFollowingPayday(s, validNow);
  const followingEnd = isValidDateString(rawFollowingEnd)
    ? rawFollowingEnd
    : addDays(validNow, 14);
  const maxEnd =
    followingEnd > currentPaydayEnd ? followingEnd : currentPaydayEnd;

  let currentCycleBills = 0;
  let protectedCycleBills = 0;
  const details: BillReservationDetail[] = [];

  for (const b of s.bills) {
    let trackingStart = b.trackingStartDate;
    if (!isValidDateString(trackingStart)) {
      diagnostics.push(
        `Bill '${b.name}' has missing or invalid trackingStartDate '${b.trackingStartDate}'; defaulted to current month baseline.`,
      );
      trackingStart = `${validNow.slice(0, 7)}-01`;
    }

    let [startYear, startMonth] = trackingStart.split("-").map(Number);
    let [endYear, endMonth] = maxEnd.split("-").map(Number);

    if (!startYear || !startMonth || startYear < 1900) {
      diagnostics.push(
        `Bill '${b.name}' startYear '${startYear}' is before 1900; clamped to 1900-01.`,
      );
      startYear = 1900;
      startMonth = 1;
      trackingStart = "1900-01-01";
    } else if (startYear > 2200) {
      diagnostics.push(
        `Bill '${b.name}' startYear '${startYear}' exceeds 2200; clamped to 2200-01.`,
      );
      startYear = 2200;
      startMonth = 1;
      trackingStart = "2200-01-01";
    }

    if (!endYear || !endMonth || endYear > 2200) {
      diagnostics.push(
        `Planning horizon endYear '${endYear}' exceeds 2200; clamped to 2200-12.`,
      );
      endYear = 2200;
      endMonth = 12;
    } else if (endYear < 1900) {
      diagnostics.push(
        `Planning horizon endYear '${endYear}' is before 1900; clamped to 1900-12.`,
      );
      endYear = 1900;
      endMonth = 12;
    }

    if (
      endYear < startYear ||
      (endYear === startYear && endMonth < startMonth)
    ) {
      // Future-dated tracking start outside current planning window
      continue;
    }

    const totalMonths =
      (endYear - startYear) * 12 + (endMonth - startMonth) + 1;
    if (totalMonths <= 0) {
      diagnostics.push(
        `Bill '${b.name}' calculated non-positive totalMonths (${totalMonths}); safely reserving current cycle amount.`,
      );
      const fallbackDue = getBillDueDate(
        b,
        Number(validNow.slice(0, 4)) || 2026,
        Number(validNow.slice(5, 7)) || 1,
      );
      const occStatus = getBillOccurrenceStatus(s, b, fallbackDue);
      const reserveAmt = occStatus.remainingAmount;
      if (reserveAmt > 0) {
        currentCycleBills += reserveAmt;
        details.push({
          bill: b,
          dueDate: fallbackDue,
          amount: reserveAmt,
          cycle: "current",
        });
      }
      continue;
    }

    const SAFETY_CAP_MONTHS = 3600;
    let maxSteps = totalMonths;
    if (totalMonths > SAFETY_CAP_MONTHS) {
      diagnostics.push(
        `Bill '${b.name}' totalMonths (${totalMonths}) exceeds safety cap of ${SAFETY_CAP_MONTHS} months; evaluating latest ${SAFETY_CAP_MONTHS} months up to planning horizon.`,
      );
      maxSteps = SAFETY_CAP_MONTHS;
      const shiftMonths = totalMonths - SAFETY_CAP_MONTHS;
      startMonth += shiftMonths;
      while (startMonth > 12) {
        startMonth -= 12;
        startYear++;
      }
    }

    let y = startYear;
    let m = startMonth;
    let evaluatedCount = 0;

    for (let step = 0; step < maxSteps; step++) {
      const due = getBillDueDate(b, y, m);

      if (due >= trackingStart && due <= maxEnd) {
        evaluatedCount++;
        const occStatus = getBillOccurrenceStatus(s, b, due);
        if (occStatus.remainingAmount > 0) {
          if (due <= currentPaydayEnd) {
            currentCycleBills += occStatus.remainingAmount;
            details.push({
              bill: b,
              dueDate: due,
              amount: occStatus.remainingAmount,
              cycle: "current",
            });
          } else if (due <= followingEnd && b.protected) {
            protectedCycleBills += occStatus.remainingAmount;
            details.push({
              bill: b,
              dueDate: due,
              amount: occStatus.remainingAmount,
              cycle: "following_protected",
            });
          }
        }
      }

      m++;
      if (m > 12) {
        m = 1;
        y++;
      }
    }

    if (evaluatedCount === 0 && trackingStart <= maxEnd) {
      diagnostics.push(
        `Bill '${b.name}' yielded 0 evaluated occurrences within window; safely reserving current cycle amount.`,
      );
      const fallbackDue = getBillDueDate(
        b,
        Number(validNow.slice(0, 4)) || 2026,
        Number(validNow.slice(5, 7)) || 1,
      );
      const occStatus = getBillOccurrenceStatus(s, b, fallbackDue);
      const reserveAmt = occStatus.remainingAmount;
      if (reserveAmt > 0) {
        currentCycleBills += reserveAmt;
        details.push({
          bill: b,
          dueDate: fallbackDue,
          amount: reserveAmt,
          cycle: "current",
        });
      }
    }
  }

  return {
    currentCycleBills,
    protectedCycleBills,
    total: currentCycleBills + protectedCycleBills,
    details,
    diagnostics,
  };
}

export function reserveBills(s: State, now = today()): number {
  return reserveBillsBreakdown(s, now).total;
}

export type BillDisplayStatus =
  | "overdue"
  | "due_soon"
  | "partially_paid"
  | "upcoming"
  | "paid";

export type BillProtectionStatus =
  | "current_cycle"
  | "following_protected"
  | "unprotected";

export interface BillItemPresentation {
  bill: Bill;
  dueDate: string;
  expectedAmount: number;
  paidAmount: number;
  remainingAmount: number;
  overpaidAmount: number;
  reservedAmount: number;
  status: BillDisplayStatus;
  statusLabel: string;
  isOverdue: boolean;
  isDueSoon: boolean;
  isPartiallyPaid: boolean;
  isPaid: boolean;
  isSettled: boolean;
  protectionStatus: BillProtectionStatus;
  protectionLabel: string;
  sortRank: number;
}

/**
 * Checks if a bill occurrence is "due soon" from asOf date.
 * Default window is 3 days: inclusive of asOf through addDays(asOf, windowDays).
 * Returns false if dueDate is in the past (overdue) or beyond windowDays.
 */
export function isBillDueSoon(
  dueDate: string,
  asOf = today(),
  windowDays = 3,
): boolean {
  if (!isValidDateString(dueDate) || !isValidDateString(asOf)) {
    return false;
  }
  if (dueDate < asOf) {
    return false; // Past due dates are overdue, not due soon
  }
  const horizon = addDays(asOf, windowDays);
  return dueDate <= horizon;
}

/**
 * Checks if a credit card minimum is "due soon" from asOf date.
 * Default window is 3 days: inclusive of asOf through addDays(asOf, windowDays).
 * Returns false if dueDate is null, invalid, in the past (overdue), or beyond windowDays.
 */
export function isCreditCardMinimumDueSoon(
  dueDate: string | null | undefined,
  asOf = today(),
  windowDays = 3,
): boolean {
  if (!dueDate || !isValidDateString(dueDate) || !isValidDateString(asOf)) {
    return false;
  }
  if (dueDate < asOf) {
    return false; // Past due dates are overdue, not due soon
  }
  const horizon = addDays(asOf, windowDays);
  return dueDate <= horizon;
}

/**
 * Resolves the tracking baseline for a bill:
 * Uses explicit trackingStartDate if valid.
 * If not set, checks for any prior linked transactions or settlements;
 * defaults to the first of the current calendar month.
 */
export function getBillTrackingBaseline(
  s: State,
  b: Bill,
  now = today(),
): string {
  const validNow = isValidDateString(now) ? now : today();
  if (isValidDateString(b.trackingStartDate)) {
    return b.trackingStartDate;
  }
  let earliest = `${validNow.slice(0, 7)}-01`;
  if (Array.isArray(s.transactions)) {
    for (const t of s.transactions) {
      if (t.billId === b.id) {
        if (
          t.billDueDate &&
          isValidDateString(t.billDueDate) &&
          t.billDueDate < earliest
        ) {
          earliest = t.billDueDate;
        } else if (t.date && isValidDateString(t.date) && t.date < earliest) {
          earliest = `${t.date.slice(0, 7)}-01`;
        }
      }
    }
  }
  if (Array.isArray(b.settledDueDates)) {
    for (const d of b.settledDueDates) {
      if (isValidDateString(d) && d < earliest) {
        earliest = d;
      }
    }
  }
  if (Array.isArray(s.settledBills)) {
    for (const sb of s.settledBills) {
      if (
        sb.billId === b.id &&
        isValidDateString(sb.dueDate) &&
        sb.dueDate < earliest
      ) {
        earliest = sb.dueDate;
      }
    }
  }
  return earliest;
}

/**
 * Resolves the actionable target occurrence date for a bill:
 * 1. Checks chronologically from the bill's tracking baseline for the earliest outstanding occurrence
 *    (remainingAmount > 0). If an overdue occurrence (dueDate < now) is outstanding, it is returned
 *    immediately so past-due obligations are never hidden.
 * 2. If all past occurrences are satisfied, evaluates the current calendar month occurrence.
 *    If the current month is outstanding, returns the current month occurrence.
 * 3. If all tracked occurrences through the current month are satisfied, returns the current month
 *    occurrence to represent the completed/paid state sensibly without prematurely jumping to next month.
 * 4. If the bill's tracking starts in a future month, returns the earliest upcoming occurrence.
 */
export function getBillTargetOccurrenceDate(
  s: State,
  b: Bill,
  now = today(),
): string {
  const validNow = isValidDateString(now) ? now : today();
  const baseline = getBillTrackingBaseline(s, b, validNow);

  const [nowY, nowM] = validNow.split("-").map(Number);
  const currentMonthDue = getBillDueDate(b, nowY!, nowM!);

  // If tracking begins in a future month beyond the current month, target the earliest upcoming occurrence
  if (currentMonthDue < baseline) {
    return nextUnpaidDueDate(s, b, validNow);
  }

  // Iterate month-by-month from baseline up to current month to find the earliest outstanding occurrence
  let [startY, startM] = baseline.split("-").map(Number);
  if (!startY || !startM || startY < 1900 || startY > 2200) {
    startY = nowY || 2026;
    startM = nowM || 1;
  }

  let y = startY;
  let m = startM;
  const maxSteps = Math.max(1, (nowY! - startY) * 12 + (nowM! - startM) + 1);

  for (let step = 0; step < maxSteps; step++) {
    const due = getBillDueDate(b, y, m);
    if (due >= baseline) {
      const occ = getBillOccurrenceStatus(s, b, due);
      if (occ.remainingAmount > 0) {
        // Earliest outstanding occurrence found!
        return due;
      }
    }

    if (y === nowY && m === nowM) {
      break;
    }
    m++;
    if (m > 12) {
      m = 1;
      y++;
    }
  }

  // All occurrences from baseline through current month are satisfied; target current month occurrence
  return currentMonthDue;
}

/**
 * Derives the active presentation model for a single bill, answering:
 * 1. What do I owe? (expectedAmount)
 * 2. When is it due? (dueDate)
 * 3. How much have I already paid? (paidAmount)
 * 4. What still needs to be paid? (remainingAmount)
 * Along with payment status, payday protection status, and sort rank.
 */
export function getBillItemPresentation(
  s: State,
  b: Bill,
  now = today(),
  precomputedBreakdown?: BillReservationBreakdown,
): BillItemPresentation {
  const validNow = isValidDateString(now) ? now : today();
  const targetDue = getBillTargetOccurrenceDate(s, b, validNow);

  const occStatus = getBillOccurrenceStatus(s, b, targetDue);
  const expectedAmount = occStatus.expectedAmount;
  const paidAmount = occStatus.paidAmount;
  const remainingAmount = occStatus.remainingAmount;
  const overpaidAmount = occStatus.overpaidAmount;
  const isSettled = occStatus.isSettled;

  const isPaid = remainingAmount === 0;
  const isOverdue = !isPaid && targetDue < validNow;
  const isDueSoon = !isPaid && !isOverdue && isBillDueSoon(targetDue, validNow, 3);
  const isPartiallyPaid = !isPaid && paidAmount > 0;

  let status: BillDisplayStatus;
  let statusLabel: string;
  let sortRank: number;

  if (isPaid) {
    status = "paid";
    statusLabel = overpaidAmount > 0 ? "Overpaid" : "Paid";
    sortRank = 3;
  } else if (isOverdue) {
    status = "overdue";
    statusLabel = "Overdue";
    sortRank = 0;
  } else if (isPartiallyPaid) {
    status = "partially_paid";
    statusLabel = "Partially paid";
    sortRank = isDueSoon ? 1 : 2;
  } else if (isDueSoon) {
    status = "due_soon";
    statusLabel = "Due soon";
    sortRank = 1;
  } else {
    status = "upcoming";
    statusLabel = "Upcoming";
    sortRank = 2;
  }

  let protectionStatus: BillProtectionStatus = "unprotected";
  let protectionLabel = "Not reserved";
  let reservedAmount = 0;

  if (isPaid) {
    protectionStatus = "unprotected";
    protectionLabel = "Paid";
    reservedAmount = 0;
  } else {
    const breakdown = precomputedBreakdown || reserveBillsBreakdown(s, validNow);
    const match = breakdown.details.find(
      (d) => d.bill.id === b.id && d.dueDate === targetDue,
    );
    if (match) {
      reservedAmount = match.amount;
      const formattedReserved = `$${(reservedAmount / 100).toFixed(2)}`;

      if (match.cycle === "current") {
        protectionStatus = "current_cycle";
        if (reservedAmount < remainingAmount) {
          const formattedRemaining = `$${(remainingAmount / 100).toFixed(2)}`;
          protectionLabel = `Partially reserved through payday (${formattedReserved} of ${formattedRemaining})`;
        } else {
          protectionLabel = `Reserved through payday (${formattedReserved})`;
        }
      } else if (match.cycle === "following_protected") {
        protectionStatus = "following_protected";
        if (reservedAmount < remainingAmount) {
          const formattedRemaining = `$${(remainingAmount / 100).toFixed(2)}`;
          protectionLabel = `Partially protected next cycle (${formattedReserved} of ${formattedRemaining})`;
        } else {
          protectionLabel = `Protected next cycle (${formattedReserved})`;
        }
      }
    }
  }

  return {
    bill: b,
    dueDate: targetDue,
    expectedAmount,
    paidAmount,
    remainingAmount,
    overpaidAmount,
    reservedAmount,
    status,
    statusLabel,
    isOverdue,
    isDueSoon,
    isPartiallyPaid,
    isPaid,
    isSettled,
    protectionStatus,
    protectionLabel,
    sortRank,
  };
}

/**
 * Organizes bills by actionable priority:
 * 1. Overdue bills (rank 0)
 * 2. Due soon bills (rank 1, within 3 days or partially paid due soon)
 * 3. Other upcoming bills (rank 2)
 * 4. Fully paid bills (rank 3, visually quieter)
 * Secondary sort by due date ascending, tiebreaker by bill name ascending.
 */
export function getOrganizedBills(
  s: State,
  now = today(),
): BillItemPresentation[] {
  const validNow = isValidDateString(now) ? now : today();
  const breakdown = reserveBillsBreakdown(s, validNow);
  const items = s.bills.map((b) =>
    getBillItemPresentation(s, b, validNow, breakdown),
  );

  return items.sort((a, b) => {
    if (a.sortRank !== b.sortRank) {
      return a.sortRank - b.sortRank;
    }
    if (a.dueDate !== b.dueDate) {
      return a.dueDate.localeCompare(b.dueDate);
    }
    return a.bill.name.localeCompare(b.bill.name);
  });
}

// ============================================================================
// Phase 4A: Daily Home Dashboard Selectors
// ============================================================================

export type AttentionItemCategory =
  | "shortfall"
  | "overdue_minimum"
  | "overdue_bill"
  | "scheduled_expense"
  | "uncovered_minimum"
  | "due_soon_bill";

export type AttentionItemSeverity = "critical" | "warning" | "info";

export interface DailyAttentionItem {
  id: string;
  category: AttentionItemCategory;
  severity: AttentionItemSeverity;
  title: string;
  description: string;
  amount?: number;
  dueDate?: string;
  actionLabel: string;
  targetPage?: string;
  billId?: string;
  billDueDate?: string;
  accountId?: string;
  transactionId?: string;
  urgencyRank: number;
}

export interface DailyAttentionSummary {
  primaryItem?: DailyAttentionItem;
  otherItems: DailyAttentionItem[];
  items: DailyAttentionItem[];
  allCandidates: DailyAttentionItem[];
  totalCount: number;
  hasMore: boolean;
  moreTargetPage?: string;
  moreLabel?: string;
}

export interface DailySuggestedAction {
  id: string;
  title: string;
  description: string;
  actionLabel: string;
  targetPage?: string;
  modalAction?: {
    modal: string;
    id?: string;
    category?: string;
  };
  isUrgent: boolean;
}

export interface DailyPaydayPresentation {
  date: string;
  daysAway: number;
  daysLabel: string;
  isConfirmed: boolean;
  isProjected: boolean;
  statusLabel: string;
  statusDescription: string;
  frequency: PaydayFrequency;
  hasUpcomingPayday: boolean;
}

/**
 * Pure presentation helper for credit minimum coverage notes.
 * Distinguishes per-card reserves and budget shortfalls without inferring full protection from shortfall === 0.
 */
export function getCreditMinimumCoverageNote(
  d: Pick<CreditCardMinimumProtection, "readyToPay">,
  shortfall: number,
): string {
  if (shortfall > 0) {
    return " · Reserve shortfall in budget";
  }
  if (d.readyToPay > 0) {
    const formattedReady = `$${(d.readyToPay / 100).toFixed(2)}`;
    return ` · ${formattedReady} in card reserve`;
  }
  return "";
}

/**
 * Derives daily attention items from existing state, prioritizing by urgency and financial impact.
 * Limits returned other items to a maximum of 3, providing a path to more if additional items exist.
 * Deduplicates related concerns (e.g. scheduled transactions linked to an overdue bill).
 */
export function getDailyAttentionItems(
  s: State,
  now = today(),
): DailyAttentionSummary {
  const validNow = isValidDateString(now) ? now : today();
  const candidates: DailyAttentionItem[] = [];

  // 1. Safe to Spend Shortfall (Highest urgency: Rank 10)
  const t = totals(s, validNow);
  if (t.shortfall > 0) {
    const formattedShortfall = `$${(t.shortfall / 100).toFixed(2)}`;
    candidates.push({
      id: "attention-shortfall",
      category: "shortfall",
      severity: "critical",
      title: "Reserve Shortfall",
      description: `Planned reserves exceed available cash by ${formattedShortfall}. Adjust budgets, pots, or bills.`,
      amount: t.shortfall,
      actionLabel: "Review budgets",
      targetPage: "Budgets",
      urgencyRank: 10,
    });
  }

  // 2. Overdue Credit Card Minimums (Rank 20)
  const ccBreakdown = getCreditCardMinimumBreakdown(s, validNow);
  for (const d of ccBreakdown.details) {
    if (d.isOverdue && d.remainingMinimumRequirement > 0 && d.dueDate) {
      const formattedAmt = `$${(d.remainingMinimumRequirement / 100).toFixed(2)}`;
      const isEst = d.isEstimated;
      const title = isEst
        ? `${d.account.name} Minimum Overdue (Est.)`
        : `${d.account.name} Minimum Overdue`;
      const coverageNote = getCreditMinimumCoverageNote(d, t.shortfall);

      candidates.push({
        id: `attention-overdue-min-${d.account.id}`,
        category: "overdue_minimum",
        severity: "critical",
        title,
        description: `${isEst ? "Estimated " : ""}${formattedAmt} unpaid minimum was due on ${d.dueDate}${coverageNote}.`,
        amount: d.remainingMinimumRequirement,
        dueDate: d.dueDate,
        actionLabel: "Review card",
        targetPage: "Accounts",
        accountId: d.account.id,
        urgencyRank: 20,
      });
    }
  }

  // 3. Overdue Recurring Bills (Rank 30)
  const organizedBills = getOrganizedBills(s, validNow);
  for (const b of organizedBills) {
    if (b.status === "overdue" && b.remainingAmount > 0) {
      const formattedAmt = `$${(b.remainingAmount / 100).toFixed(2)}`;
      candidates.push({
        id: `attention-overdue-bill-${b.bill.id}`,
        category: "overdue_bill",
        severity: "warning",
        title: `${b.bill.name} Overdue`,
        description: `Was due on ${b.dueDate} · ${formattedAmt} remaining.`,
        amount: b.remainingAmount,
        dueDate: b.dueDate,
        actionLabel: "Pay bill",
        targetPage: "Recurring Bills",
        billId: b.bill.id,
        billDueDate: b.dueDate,
        urgencyRank: 30,
      });
    }
  }

  // Set of bill keys already tracked in attention items to prevent duplicate scheduled alerts
  const activeBillKeys = new Set(
    candidates
      .filter((c) => c.billId)
      .map((c) => `${c.billId}::${c.billDueDate || ""}`),
  );

  // 4. Scheduled Expenses Due Today or Past Due (Rank 40)
  if (Array.isArray(s.transactions)) {
    for (const tx of s.transactions) {
      if (tx.status === "scheduled" && tx.amount < 0 && tx.date <= validNow) {
        if (
          tx.billId &&
          activeBillKeys.has(`${tx.billId}::${tx.billDueDate || ""}`)
        ) {
          // Omit duplicate alert for bill already listed in attention items
          continue;
        }
        const formattedAmt = `$${(Math.abs(tx.amount) / 100).toFixed(2)}`;
        const dateNote = tx.date === validNow ? "today" : tx.date;
        candidates.push({
          id: `attention-scheduled-${tx.id}`,
          category: "scheduled_expense",
          severity: "info",
          title: `${tx.name} scheduled for ${dateNote}`,
          description: `${formattedAmt} scheduled expense is ready to review and confirm.`,
          amount: Math.abs(tx.amount),
          dueDate: tx.date,
          actionLabel: "Review scheduled",
          targetPage: "Transactions",
          transactionId: tx.id,
          urgencyRank: 40,
        });
      }
    }
  }

  // 5. Active Credit Card Minimums Due Soon (within 3 calendar days) (Rank 50)
  for (const d of ccBreakdown.details) {
    if (
      !d.isOverdue &&
      d.dueCycle === "current" &&
      d.remainingMinimumRequirement > 0 &&
      isCreditCardMinimumDueSoon(d.dueDate, validNow)
    ) {
      // If cash already held in Ready to Pay covers the requirement, no alert needed
      if (d.readyToPay >= d.remainingMinimumRequirement) {
        continue;
      }

      const formattedAmt = `$${(d.remainingMinimumRequirement / 100).toFixed(2)}`;
      const days = daysBetween(validNow, d.dueDate!);
      const timing =
        days === 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`;
      const isEst = d.isEstimated;
      const title = isEst
        ? `${d.account.name} Minimum Due Soon (Est.)`
        : `${d.account.name} Minimum Due Soon`;
      const coverageNote = getCreditMinimumCoverageNote(d, t.shortfall);

      candidates.push({
        id: `attention-uncovered-min-${d.account.id}`,
        category: "uncovered_minimum",
        severity: "warning",
        title,
        description: `${isEst ? "Estimated " : ""}${formattedAmt} minimum due ${timing} (${d.dueDate})${coverageNote}.`,
        amount: d.remainingMinimumRequirement,
        dueDate: d.dueDate!,
        actionLabel: "Review card",
        targetPage: "Accounts",
        accountId: d.account.id,
        urgencyRank: 50,
      });
    }
  }

  // 6. Bills Due Soon (within 3 days) (Rank 60)
  for (const b of organizedBills) {
    if (b.status === "due_soon" && b.remainingAmount > 0) {
      const days = daysBetween(validNow, b.dueDate);
      const timing =
        days === 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`;
      const formattedAmt = `$${(b.remainingAmount / 100).toFixed(2)}`;
      candidates.push({
        id: `attention-due-soon-bill-${b.bill.id}`,
        category: "due_soon_bill",
        severity: "info",
        title: `${b.bill.name} Due Soon`,
        description: `Due ${timing} (${b.dueDate}) · ${formattedAmt} remaining.`,
        amount: b.remainingAmount,
        dueDate: b.dueDate,
        actionLabel: "Pay bill",
        targetPage: "Recurring Bills",
        billId: b.bill.id,
        billDueDate: b.dueDate,
        urgencyRank: 60,
      });
    }
  }

  // Deterministic sort: urgencyRank ascending, dueDate ascending, amount descending, id ascending
  candidates.sort((a, b) => {
    if (a.urgencyRank !== b.urgencyRank) {
      return a.urgencyRank - b.urgencyRank;
    }
    if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) {
      return a.dueDate.localeCompare(b.dueDate);
    }
    if (
      a.amount !== undefined &&
      b.amount !== undefined &&
      a.amount !== b.amount
    ) {
      return b.amount - a.amount;
    }
    return a.id.localeCompare(b.id);
  });

  const totalCount = candidates.length;
  const primaryItem = candidates.length > 0 ? candidates[0] : undefined;
  // Up to 3 other distinct attention items (excluding the primary item featured in suggested next action)
  const otherItems = candidates.slice(1, 4);
  // Any items beyond primary (1) + otherItems (3) are overflow
  const overflowCandidates = candidates.slice(4);
  const hasMore = overflowCandidates.length > 0;
  let moreTargetPage: string | undefined;
  let moreLabel: string | undefined;

  if (hasMore) {
    const billCount = overflowCandidates.filter(
      (i) => i.targetPage === "Recurring Bills",
    ).length;
    const cardCount = overflowCandidates.filter(
      (i) => i.targetPage === "Accounts",
    ).length;
    const txCount = overflowCandidates.filter(
      (i) => i.targetPage === "Transactions",
    ).length;
    const budgetCount = overflowCandidates.filter(
      (i) => i.targetPage === "Budgets",
    ).length;

    if (
      billCount >= cardCount &&
      billCount >= txCount &&
      billCount >= budgetCount &&
      billCount > 0
    ) {
      moreTargetPage = "Recurring Bills";
      moreLabel =
        billCount === 1 ? "View 1 more bill" : `View all bills (${billCount} more)`;
    } else if (
      cardCount >= billCount &&
      cardCount >= txCount &&
      cardCount >= budgetCount &&
      cardCount > 0
    ) {
      moreTargetPage = "Accounts";
      moreLabel =
        cardCount === 1 ? "View 1 more account" : `View accounts (${cardCount} more)`;
    } else if (txCount > 0 && txCount >= budgetCount) {
      moreTargetPage = "Transactions";
      moreLabel =
        txCount === 1 ? "View 1 more transaction" : `View transactions (${txCount} more)`;
    } else {
      moreTargetPage = "Budgets";
      moreLabel =
        budgetCount === 1 ? "View 1 more budget" : `View budgets (${budgetCount} more)`;
    }
  }

  return {
    primaryItem,
    otherItems,
    items: otherItems,
    allCandidates: candidates,
    totalCount,
    hasMore,
    moreTargetPage,
    moreLabel,
  };
}

/**
 * Derives at most one suggested primary next action based on the highest-priority actionable issue.
 * Never implies automatic execution, and provides a calm, neutral suggestion when no urgent issues exist.
 */
export function getDailySuggestedAction(
  s: State,
  items?: DailyAttentionItem[],
  now = today(),
): DailySuggestedAction {
  const validNow = isValidDateString(now) ? now : today();
  let top: DailyAttentionItem | undefined;

  if (items && items.length > 0) {
    top = items[0];
  } else if (!items) {
    const summary = getDailyAttentionItems(s, validNow);
    top = summary.primaryItem;
  }

  if (top) {
    if (top.category === "shortfall") {
      const formattedDeficit = `$${((top.amount || 0) / 100).toFixed(2)}`;
      return {
        id: "action-shortfall",
        title: "Check your Safe to Spend shortfall",
        description: `Your planned reserves exceed cash by ${formattedDeficit}. Adjust budgets or pot allocations to bring your plan into balance.`,
        actionLabel: "Review budgets",
        targetPage: "Budgets",
        isUrgent: true,
      };
    }
    if (top.category === "overdue_minimum") {
      return {
        id: `action-overdue-min-${top.accountId || ""}`,
        title: `Review overdue ${top.title}`,
        description: top.description,
        actionLabel: "Review card",
        targetPage: "Accounts",
        isUrgent: true,
      };
    }
    if (top.category === "overdue_bill") {
      return {
        id: `action-overdue-bill-${top.billId || ""}`,
        title: `Pay overdue bill: ${top.title.replace(" Overdue", "")}`,
        description: top.description,
        actionLabel: "Pay bill",
        targetPage: "Recurring Bills",
        modalAction: {
          modal: "Pay bill",
          id: top.billId,
          category: top.billDueDate,
        },
        isUrgent: true,
      };
    }
    if (top.category === "scheduled_expense") {
      return {
        id: `action-scheduled-${top.id}`,
        title: "Review scheduled expense",
        description: top.description,
        actionLabel: "Review scheduled",
        targetPage: "Transactions",
        isUrgent: false,
      };
    }
    if (top.category === "uncovered_minimum") {
      return {
        id: `action-uncovered-min-${top.accountId || ""}`,
        title: `Protect card minimum: ${top.title.replace(" Minimum Due Soon", "").replace(" (Est.)", "")}`,
        description: top.description,
        actionLabel: "Review card",
        targetPage: "Accounts",
        isUrgent: false,
      };
    }
    if (top.category === "due_soon_bill") {
      return {
        id: `action-due-bill-${top.billId || ""}`,
        title: `Pay upcoming bill: ${top.title.replace(" Due Soon", "")}`,
        description: top.description,
        actionLabel: "Pay bill",
        targetPage: "Recurring Bills",
        modalAction: {
          modal: "Pay bill",
          id: top.billId,
          category: top.billDueDate,
        },
        isUrgent: false,
      };
    }
  }

  // Neutral, optional actions when no urgent attention items exist
  const hasConfiguredBalance =
    (Array.isArray(s.accounts) &&
      s.accounts.some((a) => (a.opening || 0) > 0 || (a.balance || 0) > 0)) ||
    (Number.isFinite(s.opening) && s.opening > 0);
  const hasTransactions =
    Array.isArray(s.transactions) && s.transactions.length > 0;

  if (!hasConfiguredBalance && !hasTransactions) {
    return {
      id: "action-add-account",
      title: "Set up your accounts",
      description:
        "Add your starting bank balance to calculate your Safe to Spend accurately.",
      actionLabel: "Add account",
      modalAction: { modal: "Add account" },
      isUrgent: false,
    };
  }

  const isManual =
    !s.paydaySchedule || s.paydaySchedule.frequency === "manual";
  if (isManual && isValidDateString(s.payday) && s.payday < validNow) {
    return {
      id: "action-update-payday",
      title: "Update your next payday",
      description:
        "Your previous payday date has passed. Set your next payday in Settings to keep daily calculations accurate.",
      actionLabel: "Update payday",
      targetPage: "Settings",
      isUrgent: false,
    };
  }

  return {
    id: "action-record-spending",
    title: "Record daily spending",
    description:
      "Your budget is in good shape today. Record purchases as they happen to keep your Safe to Spend accurate.",
    actionLabel: "Add expense",
    modalAction: { modal: "Add transaction", category: "Expense" },
    isUrgent: false,
  };
}

/**
 * Derives next payday presentation for the daily home dashboard, explicitly distinguishing
 * between confirmed deposit dates and automated projected dates.
 * Never treats projected income as confirmed available cash.
 */
export function getDailyPaydayPresentation(
  s: State,
  now = today(),
): DailyPaydayPresentation {
  const validNow = isValidDateString(now) ? now : today();
  const schedule = s.paydaySchedule;
  const frequency: PaydayFrequency = schedule?.frequency || "manual";

  let targetDate = "";
  let isConfirmed = false;
  let isProjected = false;
  let statusLabel = "";
  let statusDescription = "";

  if (frequency === "manual") {
    const hasManualAnchor =
      isValidDateString(schedule?.anchorDate) || isValidDateString(s.payday);
    const confirmed = hasManualAnchor
      ? getConfirmedUpcomingPaydays(schedule, validNow)
      : [];
    if (confirmed.length > 0) {
      targetDate = confirmed[0]!;
      isConfirmed = false;
      isProjected = false;
      statusLabel = "Manually scheduled";
      statusDescription = "Manually scheduled deposit date.";
    } else if (isValidDateString(s.payday) && s.payday < validNow) {
      targetDate = s.payday;
      isConfirmed = false;
      isProjected = false;
      statusLabel = "Payday passed";
      statusDescription =
        "Your scheduled payday has passed. Update it in Settings to refresh your daily plan.";
    } else {
      targetDate = "";
      isConfirmed = false;
      isProjected = false;
      statusLabel = "Not configured";
      statusDescription = "Set your next payday in Settings.";
    }
  } else {
    // Automated cadence
    const current = getCurrentPayday(s, validNow);
    if (isValidDateString(current)) {
      targetDate = current;
      const hasOverride = schedule?.overrides?.some(
        (o) =>
          o.overrideDate === targetDate || o.scheduledDate === targetDate,
      );
      if (hasOverride) {
        isConfirmed = false;
        isProjected = false;
        statusLabel = "Adjusted schedule";
        statusDescription = "One-time payday adjustment for this cycle.";
      } else {
        isConfirmed = false;
        isProjected = true;
        statusLabel = "Projected";
        statusDescription = `Calculated from your ${frequency} cadence.`;
      }
    }
  }

  let daysAway = 0;
  let daysLabel = "";
  const hasUpcomingPayday =
    isValidDateString(targetDate) && targetDate >= validNow;

  if (isValidDateString(targetDate)) {
    if (targetDate === validNow) {
      daysAway = 0;
      daysLabel = "Today";
    } else if (targetDate > validNow) {
      daysAway = daysBetween(validNow, targetDate);
      daysLabel = daysAway === 1 ? "Tomorrow" : `in ${daysAway} days`;
    } else {
      daysAway = -daysBetween(targetDate, validNow);
      daysLabel = "Past due";
    }
  } else {
    daysLabel = "Not set";
  }

  return {
    date: targetDate,
    daysAway,
    daysLabel,
    isConfirmed,
    isProjected,
    statusLabel,
    statusDescription,
    frequency,
    hasUpcomingPayday,
  };
}

export function getUncoveredScheduledExpenses(s: State, now = today()): number {
  const validNow = isValidDateString(now) ? now : today();
  const currentMonth = validNow.slice(0, 7);
  const currentPayday = getCurrentPayday(s, validNow);
  const currentPaydayEnd =
    isValidDateString(currentPayday) && currentPayday >= validNow
      ? currentPayday
      : validNow;

  const billBreakdown = reserveBillsBreakdown(s, validNow);
  const scheduledExpensesByCategory = new Map<string, number>();

  // Track scheduled totals per bill occurrence: key = `${billId}::${dueDate}`
  const scheduledByBillOccurrence = new Map<string, number>();

  for (const t of s.transactions) {
    if (
      t.status === "scheduled" &&
      t.amount < 0 &&
      (t.kind === "standard" || !t.kind)
    ) {
      if (t.date > currentPaydayEnd) continue;

      // Scheduled transactions on non-Safe-to-Spend accounts (such as credit cards or non-included savings)
      // do not reduce spendable cash checking upon confirmation.
      if (t.accountId && s.accounts && s.accounts.length > 0) {
        const acc = s.accounts.find((a) => a.id === t.accountId);
        if (acc && !acc.includeInSafeToSpend) {
          continue;
        }
      }

      if (t.billId) {
        const bill = s.bills.find((b) => b.id === t.billId);
        if (bill) {
          const targetDue =
            t.billDueDate && isValidDateString(t.billDueDate)
              ? t.billDueDate
              : nextUnpaidDueDate(s, bill, t.date);
          const key = `${bill.id}::${targetDue}`;
          scheduledByBillOccurrence.set(
            key,
            (scheduledByBillOccurrence.get(key) || 0) + Math.abs(t.amount),
          );
          continue;
        }
      }

      const cat = t.category;
      scheduledExpensesByCategory.set(
        cat,
        (scheduledExpensesByCategory.get(cat) || 0) + Math.abs(t.amount),
      );
    }
  }

  // Evaluate scheduled bill payments against bill reservations
  for (const [key, totalSched] of scheduledByBillOccurrence.entries()) {
    const [billId, dueDate] = key.split("::");
    const bill = s.bills.find((b) => b.id === billId);
    if (!bill) {
      const cat = "Bills";
      scheduledExpensesByCategory.set(
        cat,
        (scheduledExpensesByCategory.get(cat) || 0) + totalSched,
      );
      continue;
    }

    // Check how much is already reserved in the planning window for this bill occurrence
    const detail = billBreakdown.details.find(
      (d) => d.bill.id === billId && d.dueDate === dueDate,
    );
    const reservedAmt = detail ? detail.amount : 0;

    if (totalSched > reservedAmt) {
      // Excess scheduled commitment beyond the bill's reserved amount must be protected
      const excess = totalSched - reservedAmt;
      const cat = "Bills";
      scheduledExpensesByCategory.set(
        cat,
        (scheduledExpensesByCategory.get(cat) || 0) + excess,
      );
    }
  }

  let uncovered = 0;
  for (const [cat, schedAmt] of scheduledExpensesByCategory.entries()) {
    const budget = s.budgets.find(
      (b) => b.category.toLowerCase() === cat.toLowerCase(),
    );
    if (budget) {
      const remainingBudget = Math.max(
        0,
        budget.limit - spent(s, budget.category, currentMonth),
      );
      if (schedAmt > remainingBudget) {
        uncovered += schedAmt - remainingBudget;
      }
    } else {
      uncovered += schedAmt;
    }
  }

  return uncovered;
}

export function totals(s: State, now = today()) {
  const ledgerTransactions = s.transactions.filter(
    (t) => isLedgerStatus(t.status),
  );
  const scheduledTransactions = s.transactions.filter(
    (t) => t.status === "scheduled",
  );

  const eligibleCashAccounts = (s.accounts || []).filter(
    (a) =>
      !a.archived &&
      (a.type === "checking" || a.type === "savings") &&
      a.includeInSafeToSpend,
  );

  const balance =
    eligibleCashAccounts.length > 0
      ? eligibleCashAccounts.reduce((sum, a) => sum + getAccountBalance(a, s), 0)
      : s.opening + ledgerTransactions.reduce((n, t) => n + t.amount, 0);

  const scheduledIncome = scheduledTransactions
    .filter((t) => (t.kind === "standard" || !t.kind) && t.amount > 0)
    .reduce((n, t) => n + t.amount, 0);

  const scheduledExpenses = Math.abs(
    scheduledTransactions
      .filter((t) => (t.kind === "standard" || !t.kind) && t.amount < 0)
      .reduce((n, t) => n + t.amount, 0),
  );

  const pots = s.pots.reduce(
    (n, p) =>
      n + Math.max(0, p.saved !== undefined ? p.saved : ((p as any).amount || 0)),
    0,
  );
  const budgets = s.budgets.reduce(
    (n, b) =>
      n +
      Math.max(
        0,
        (Number.isFinite(b.limit) ? b.limit : 0) -
          spent(s, b.category, now.slice(0, 7)),
      ),
    0,
  );
  const billBreakdown = reserveBillsBreakdown(s, now);
  const bills = billBreakdown.total;
  const uncoveredScheduledExpenses = getUncoveredScheduledExpenses(s, now);

  const creditCardAccounts = (s.accounts || []).filter(
    (a) => !a.archived && a.type === "credit",
  );
  const creditCoverage = creditCardAccounts.map((a) =>
    getCreditCardCoverage(a, s, now),
  );
  const totalReadyToPay = creditCoverage.reduce(
    (sum, c) => sum + c.readyToPay,
    0,
  );
  const totalCreditOwed = creditCoverage.reduce(
    (sum, c) => sum + c.totalOwed,
    0,
  );
  const totalUncoveredDebt = creditCoverage.reduce(
    (sum, c) => sum + c.uncoveredDebt,
    0,
  );
  const totalStatementCredits = creditCoverage.reduce(
    (sum, c) => sum + c.statementCredit,
    0,
  );

  const creditMinBreakdown = getCreditCardMinimumBreakdown(s, now);
  const creditCardMinimums = creditMinBreakdown.totalAdditionalProtection;

  const rawSafe =
    balance -
    pots -
    budgets -
    bills -
    uncoveredScheduledExpenses -
    totalReadyToPay -
    creditCardMinimums;
  const safe = Math.max(0, rawSafe);
  const shortfall = rawSafe < 0 ? Math.abs(rawSafe) : 0;

  return {
    balance,
    pots,
    budgets,
    bills,
    currentCycleBills: billBreakdown.currentCycleBills,
    protectedCycleBills: billBreakdown.protectedCycleBills,
    uncoveredScheduledExpenses,
    creditCardMinimums,
    currentCycleMinimums: creditMinBreakdown.currentCycleMinimums,
    followingCycleMinimums: creditMinBreakdown.followingCycleMinimums,
    protectedFollowingMinimums: creditMinBreakdown.protectedFollowingMinimums,
    scheduledIncome,
    scheduledExpenses,
    totalReadyToPay,
    totalCreditOwed,
    totalUncoveredDebt,
    totalStatementCredits,
    creditCardMinimumBreakdown: creditMinBreakdown,
    rawSafe,
    safe,
    shortfall,
    diagnostics: billBreakdown.diagnostics,
  };
}

/* ==========================================================================
   Phase 5C: Money Outlook & Mika Explains Your Money Models
   Deterministic, zero-secondary-engine financial breakdowns and commitments
   ========================================================================== */

export type AccountFreshnessStatus = "fresh" | "stale" | "unverified" | "fallback";

export type AccountFreshnessInfo = {
  accountId: string;
  accountName: string;
  accountType: AccountType;
  updatedAt: string;
  daysSinceUpdate: number;
  status: AccountFreshnessStatus;
  label: string;
};

export function getAccountFreshnessInfo(
  s: State,
  now = today(),
): AccountFreshnessInfo[] {
  const validNow = isValidDateString(now) ? now : today();
  const eligibleCashAccounts = (s.accounts || []).filter(
    (a) =>
      !a.archived &&
      (a.type === "checking" || a.type === "savings") &&
      a.includeInSafeToSpend,
  );

  if (eligibleCashAccounts.length === 0) {
    return [
      {
        accountId: "fallback-opening",
        accountName: "Ledger Cash Baseline",
        accountType: "checking",
        updatedAt: "",
        daysSinceUpdate: 0,
        status: "fallback",
        label: "Using manual opening balance + ledger (no checking/savings linked)",
      },
    ];
  }

  return eligibleCashAccounts.map((a) => {
    const rawDate = a.lastVerifiedAt || a.updatedAt || a.createdAt || "";
    const dateStr = rawDate.slice(0, 10);
    if (!isValidDateString(dateStr)) {
      return {
        accountId: a.id,
        accountName: a.name,
        accountType: a.type,
        updatedAt: rawDate,
        daysSinceUpdate: 999,
        status: "unverified",
        label: "Balance unverified (no verification date recorded)",
      };
    }

    const days = daysBetween(dateStr, validNow);
    if (dateStr > validNow || days <= 7) {
      return {
        accountId: a.id,
        accountName: a.name,
        accountType: a.type,
        updatedAt: rawDate,
        daysSinceUpdate: Math.max(0, days),
        status: "fresh",
        label:
          days === 0
            ? "Verified today"
            : days === 1
              ? "Verified yesterday"
              : `Verified ${days} days ago`,
      };
    } else {
      return {
        accountId: a.id,
        accountName: a.name,
        accountType: a.type,
        updatedAt: rawDate,
        daysSinceUpdate: days,
        status: "stale",
        label: `Balance unverified (${days} days since verification)`,
      };
    }
  });
}

export type MoneyOutlookProtectionItem = {
  id: string;
  name: string;
  amount: number; // in cents
  category:
    | "pots"
    | "budgets"
    | "bills"
    | "scheduled"
    | "credit_ready_to_pay"
    | "credit_minimums";
  description: string;
  count?: number;
  subdetails?: string;
};

export type MoneyOutlookSummary = {
  cashBalance: number;
  cashAccountCount: number;
  freshnessList: AccountFreshnessInfo[];
  overallFreshness: AccountFreshnessStatus;
  freshnessLabel: string;
  isFallbackCash: boolean;
  isConfirmedAvailable: boolean;

  // Protections strictly derived from totals(s, now)
  pots: number;
  potsCount: number;
  budgets: number;
  budgetsCount: number;
  bills: number;
  currentCycleBills: number;
  protectedCycleBills: number;
  billsCount: number;
  uncoveredScheduledExpenses: number;
  totalReadyToPay: number;
  creditCardMinimums: number;
  totalProtections: number;

  // Bottom Line
  rawSafe: number;
  safe: number;
  shortfall: number;
  hasShortfall: boolean;
  reconciliationVerified: boolean;

  // Payday Context
  paydayPresentation: DailyPaydayPresentation;
  paydayCutoffDate: string;
  hasConfiguredPayday: boolean;

  // Protection items breakdown
  protectionItems: MoneyOutlookProtectionItem[];
};

export function getMoneyOutlook(s: State, now = today()): MoneyOutlookSummary {
  const validNow = isValidDateString(now) ? now : today();
  const tot = totals(s, validNow);
  const freshnessList = getAccountFreshnessInfo(s, validNow);
  const isFallbackCash =
    freshnessList.length === 1 && freshnessList[0]!.status === "fallback";

  let overallFreshness: AccountFreshnessStatus = "fresh";
  if (isFallbackCash) {
    overallFreshness = "fallback";
  } else if (freshnessList.some((f) => f.status === "stale")) {
    overallFreshness = "stale";
  } else if (freshnessList.some((f) => f.status === "unverified")) {
    overallFreshness = "unverified";
  }

  let freshnessLabel = "Balances verified";
  if (overallFreshness === "fallback") {
    freshnessLabel = "Using ledger baseline (no checking/savings linked)";
  } else if (overallFreshness === "stale") {
    const staleCount = freshnessList.filter((f) => f.status === "stale").length;
    freshnessLabel =
      staleCount === 1
        ? "1 account unverified (7+ days)"
        : `${staleCount} accounts unverified (7+ days)`;
  } else if (overallFreshness === "unverified") {
    freshnessLabel = "Balance unverified";
  } else {
    freshnessLabel = "Balances up to date";
  }

  const isConfirmedAvailable =
    overallFreshness === "fresh" && !tot.shortfall && !isFallbackCash;

  const eligibleCashAccounts = (s.accounts || []).filter(
    (a) =>
      !a.archived &&
      (a.type === "checking" || a.type === "savings") &&
      a.includeInSafeToSpend,
  );

  const totalProtections =
    tot.pots +
    tot.budgets +
    tot.bills +
    tot.uncoveredScheduledExpenses +
    tot.totalReadyToPay +
    tot.creditCardMinimums;

  const currentPayday = getCurrentPayday(s, validNow);
  const paydayPres = getDailyPaydayPresentation(s, validNow);
  const hasConfiguredPayday =
    isValidDateString(currentPayday) && currentPayday >= validNow;
  const paydayCutoffDate = hasConfiguredPayday ? currentPayday : "";

  const protectionItems: MoneyOutlookProtectionItem[] = [
    {
      id: "prot-pots",
      name: "Protected Savings Pots",
      amount: tot.pots,
      category: "pots",
      description: "Funds set aside in your savings pots",
      count: s.pots.filter((p) => p.saved > 0).length,
    },
    {
      id: "prot-budgets",
      name: "Remaining Category Budgets",
      amount: tot.budgets,
      category: "budgets",
      description: "Unspent spending allowance for active category budgets",
      count: s.budgets.length,
    },
    {
      id: "prot-bills",
      name: "Protected Upcoming Bills",
      amount: tot.bills,
      category: "bills",
      description: "Reserved for recurring bills due before or around payday",
      count: (reserveBillsBreakdown(s, validNow).details || []).length,
      subdetails: `${formatSpendingMoney(tot.currentCycleBills)} current cycle · ${formatSpendingMoney(tot.protectedCycleBills)} protected following cycle`,
    },
    {
      id: "prot-scheduled",
      name: "Uncovered Scheduled Expenses",
      amount: tot.uncoveredScheduledExpenses,
      category: "scheduled",
      description: "Scheduled expenses exceeding budgets or bill reservations",
    },
    {
      id: "prot-credit-ready",
      name: "Credit Card Ready to Pay",
      amount: tot.totalReadyToPay,
      category: "credit_ready_to_pay",
      description: "Cash reserved to pay credit card purchases covered by budget",
    },
    {
      id: "prot-credit-mins",
      name: "Credit Card Minimum Protections",
      amount: tot.creditCardMinimums,
      category: "credit_minimums",
      description: "Cash reserved for required minimum card payments due soon",
    },
  ];

  return {
    cashBalance: tot.balance,
    cashAccountCount: eligibleCashAccounts.length,
    freshnessList,
    overallFreshness,
    freshnessLabel,
    isFallbackCash,
    isConfirmedAvailable,
    pots: tot.pots,
    potsCount: s.pots.filter((p) => p.saved > 0).length,
    budgets: tot.budgets,
    budgetsCount: s.budgets.length,
    bills: tot.bills,
    currentCycleBills: tot.currentCycleBills,
    protectedCycleBills: tot.protectedCycleBills,
    billsCount: (reserveBillsBreakdown(s, validNow).details || []).length,
    uncoveredScheduledExpenses: tot.uncoveredScheduledExpenses,
    totalReadyToPay: tot.totalReadyToPay,
    creditCardMinimums: tot.creditCardMinimums,
    totalProtections,
    rawSafe: tot.rawSafe,
    safe: tot.safe,
    shortfall: tot.shortfall,
    hasShortfall: tot.rawSafe < 0,
    reconciliationVerified: tot.balance - totalProtections === tot.rawSafe,
    paydayPresentation: paydayPres,
    paydayCutoffDate,
    hasConfiguredPayday,
    protectionItems,
  };
}

export type CommitmentSourceType =
  | "recurring_bill"
  | "scheduled_transaction"
  | "linked_bill_scheduled";

export type CommitmentProtectionStatus = "protected" | "partial" | "uncovered";

export type BeforePaydayCommitment = {
  id: string;
  name: string;
  date: string; // YYYY-MM-DD
  amount: number; // in cents
  sourceType: CommitmentSourceType;
  protectionStatus: CommitmentProtectionStatus;
  protectionReason: string;
  isConfirmed: boolean;
  isPartialPayment?: boolean;
  totalExpectedAmount?: number;
  paidAmount?: number;
  coveredAmount?: number;
  uncoveredAmount?: number;
  billId?: string;
  scheduledTxId?: string;
  category?: string;
  accountName?: string;
  paymentDetails?: string;
};

export type BeforePaydayCommitmentsSummary = {
  cutoffDate: string;
  daysUntilCutoff: number;
  hasConfiguredPayday: boolean;
  setupRequired: boolean;
  setupMessage: string;
  commitments: BeforePaydayCommitment[];
  totalCommitmentsAmount: number;
  protectedCommitmentsAmount: number;
  partiallyCoveredCommitmentsAmount: number;
  uncoveredCommitmentsAmount: number;
  recurringBillsCount: number;
  scheduledTxCount: number;
  partialPaymentsCount: number;
};

export function getBeforePaydayCommitments(
  s: State,
  now = today(),
): BeforePaydayCommitmentsSummary {
  const validNow = isValidDateString(now) ? now : today();
  const currentPayday = getCurrentPayday(s, validNow);
  const hasConfiguredPayday =
    isValidDateString(currentPayday) && currentPayday >= validNow;

  if (!hasConfiguredPayday) {
    return {
      cutoffDate: "",
      daysUntilCutoff: 0,
      hasConfiguredPayday: false,
      setupRequired: true,
      setupMessage:
        "Set your next payday in Settings to see upcoming commitments through your next paycheck.",
      commitments: [],
      totalCommitmentsAmount: 0,
      protectedCommitmentsAmount: 0,
      partiallyCoveredCommitmentsAmount: 0,
      uncoveredCommitmentsAmount: 0,
      recurringBillsCount: 0,
      scheduledTxCount: 0,
      partialPaymentsCount: 0,
    };
  }

  const currentPaydayEnd = currentPayday;
  const daysUntilCutoff = Math.max(0, daysBetween(validNow, currentPaydayEnd));

  const billBreakdown = reserveBillsBreakdown(s, validNow);
  const eligibleBillDetails = (billBreakdown.details || []).filter(
    (d) => d.dueDate <= currentPaydayEnd && d.amount > 0,
  );

  const scheduledTxs = s.transactions.filter(
    (t) =>
      t.status === "scheduled" &&
      t.amount < 0 &&
      (t.kind === "standard" || !t.kind) &&
      t.date >= validNow &&
      t.date <= currentPaydayEnd,
  );

  const consumedScheduledTxIds = new Set<string>();
  const commitments: BeforePaydayCommitment[] = [];

  // 1. Process upcoming recurring bills through payday cutoff
  for (const detail of eligibleBillDetails) {
    const occStatus = getBillOccurrenceStatus(s, detail.bill, detail.dueDate);
    if (occStatus.remainingAmount <= 0) {
      // Bill occurrence already fully paid/settled
      continue;
    }

    // Check for linked scheduled transaction(s)
    const matchingScheds = scheduledTxs.filter((t) => {
      if (t.billId === detail.bill.id) {
        const targetDue =
          t.billDueDate && isValidDateString(t.billDueDate)
            ? t.billDueDate
            : nextUnpaidDueDate(s, detail.bill, t.date);
        return targetDue === detail.dueDate;
      }
      return false;
    });

    const isPartial = occStatus.paidAmount > 0;
    const paidDesc = isPartial
      ? `${formatSpendingMoney(occStatus.paidAmount)} paid of ${formatSpendingMoney(occStatus.expectedAmount)} — ${formatSpendingMoney(occStatus.remainingAmount)} remaining`
      : undefined;

    if (matchingScheds.length > 0) {
      for (const ms of matchingScheds) {
        consumedScheduledTxIds.add(ms.id);
      }
      const primarySched = matchingScheds[0]!;
      const schedName =
        matchingScheds.length === 1
          ? `${detail.bill.name} (Scheduled: ${primarySched.name})`
          : `${detail.bill.name} (${matchingScheds.length} scheduled installments)`;
      const earliestDate = matchingScheds.reduce(
        (earliest, ms) => (ms.date < earliest ? ms.date : earliest),
        primarySched.date,
      );

      commitments.push({
        id: `commit-bill-${detail.bill.id}-${detail.dueDate}`,
        name: schedName,
        date: earliestDate <= detail.dueDate ? earliestDate : detail.dueDate,
        amount: occStatus.remainingAmount,
        sourceType: "linked_bill_scheduled",
        protectionStatus: "protected",
        protectionReason: "Protected by bill reservation in Safe to Spend",
        isConfirmed: false,
        isPartialPayment: isPartial,
        totalExpectedAmount: occStatus.expectedAmount,
        paidAmount: occStatus.paidAmount,
        coveredAmount: occStatus.remainingAmount,
        uncoveredAmount: 0,
        billId: detail.bill.id,
        scheduledTxId: primarySched.id,
        category: primarySched.category || "Bills",
        paymentDetails: paidDesc,
      });
    } else {
      commitments.push({
        id: `commit-bill-${detail.bill.id}-${detail.dueDate}`,
        name: detail.bill.name,
        date: detail.dueDate,
        amount: occStatus.remainingAmount,
        sourceType: "recurring_bill",
        protectionStatus: "protected",
        protectionReason: "Protected by bill reservation in Safe to Spend",
        isConfirmed: false,
        isPartialPayment: isPartial,
        totalExpectedAmount: occStatus.expectedAmount,
        paidAmount: occStatus.paidAmount,
        coveredAmount: occStatus.remainingAmount,
        uncoveredAmount: 0,
        billId: detail.bill.id,
        category: "Bills",
        paymentDetails: paidDesc,
      });
    }
  }

  // 2. Process remaining scheduled transactions
  for (const t of scheduledTxs) {
    if (consumedScheduledTxIds.has(t.id)) {
      continue;
    }

    const txAmount = Math.abs(t.amount);
    const acc = s.accounts ? s.accounts.find((a) => a.id === t.accountId) : undefined;
    const isCredit = acc && acc.type === "credit";
    const isExcluded = acc && !acc.includeInSafeToSpend;

    let protectionStatus: CommitmentProtectionStatus = "protected";
    let protectionReason = "Protected by scheduled expenses reserve";
    let coveredAmount = txAmount;
    let uncoveredAmount = 0;

    if (isCredit) {
      // Credit card transactions: evaluate budget coverage upon posting
      if (t.category) {
        const budget = s.budgets.find(
          (b) => b.category.toLowerCase() === t.category.toLowerCase(),
        );
        if (budget) {
          const remainingBudget = Math.max(
            0,
            budget.limit - spent(s, budget.category, validNow.slice(0, 7)),
          );
          if (remainingBudget >= txAmount) {
            protectionStatus = "protected";
            coveredAmount = txAmount;
            uncoveredAmount = 0;
            protectionReason = `Fully covered by ${budget.category} budget reserve upon posting`;
          } else if (remainingBudget > 0) {
            protectionStatus = "partial";
            coveredAmount = remainingBudget;
            uncoveredAmount = txAmount - remainingBudget;
            protectionReason = `Partially covered: ${formatSpendingMoney(remainingBudget)} covered by ${budget.category} budget, ${formatSpendingMoney(uncoveredAmount)} uncovered card debt`;
          } else {
            protectionStatus = "uncovered";
            coveredAmount = 0;
            uncoveredAmount = txAmount;
            protectionReason = `Credit card purchase with $0 remaining ${budget.category} budget (adds to card debt upon posting)`;
          }
        } else {
          protectionStatus = "uncovered";
          coveredAmount = 0;
          uncoveredAmount = txAmount;
          protectionReason = "Credit card purchase without category budget (adds to card debt upon posting)";
        }
      } else {
        protectionStatus = "uncovered";
        coveredAmount = 0;
        uncoveredAmount = txAmount;
        protectionReason = "Credit card purchase (not deducted from spendable cash until posted)";
      }
    } else if (isExcluded) {
      protectionStatus = "uncovered";
      coveredAmount = 0;
      uncoveredAmount = txAmount;
      protectionReason = "Non-Safe-to-Spend account transaction";
    } else if (t.category) {
      const budget = s.budgets.find(
        (b) => b.category.toLowerCase() === t.category.toLowerCase(),
      );
      if (budget) {
        const remainingBudget = Math.max(
          0,
          budget.limit - spent(s, budget.category, validNow.slice(0, 7)),
        );
        if (txAmount <= remainingBudget) {
          protectionReason = `Covered by ${budget.category} budget reserve`;
        } else if (remainingBudget > 0) {
          const budgetPart = remainingBudget;
          const excessPart = txAmount - remainingBudget;
          protectionReason = `Covered by ${budget.category} budget (${formatSpendingMoney(budgetPart)}) + scheduled expenses reserve (${formatSpendingMoney(excessPart)})`;
        } else {
          protectionReason = "Protected by scheduled expenses reserve";
        }
      }
    }

    commitments.push({
      id: `commit-sched-${t.id}`,
      name: t.name,
      date: t.date,
      amount: txAmount,
      sourceType: "scheduled_transaction",
      protectionStatus,
      protectionReason,
      isConfirmed: false,
      coveredAmount,
      uncoveredAmount,
      scheduledTxId: t.id,
      category: t.category,
      accountName: acc?.name,
    });
  }

  // Sort chronologically by date, then by name
  commitments.sort((a, b) => {
    if (a.date !== b.date) {
      return a.date.localeCompare(b.date);
    }
    return a.name.localeCompare(b.name);
  });

  const totalCommitmentsAmount = commitments.reduce((sum, c) => sum + c.amount, 0);
  const protectedCommitmentsAmount = commitments
    .filter((c) => c.protectionStatus === "protected")
    .reduce((sum, c) => sum + c.amount, 0);
  const partiallyCoveredCommitmentsAmount = commitments
    .filter((c) => c.protectionStatus === "partial")
    .reduce((sum, c) => sum + c.amount, 0);
  const uncoveredCommitmentsAmount = commitments
    .filter((c) => c.protectionStatus === "uncovered")
    .reduce((sum, c) => sum + c.amount, 0);

  const recurringBillsCount = commitments.filter(
    (c) => c.sourceType === "recurring_bill" || c.sourceType === "linked_bill_scheduled",
  ).length;
  const scheduledTxCount = commitments.filter(
    (c) => c.sourceType === "scheduled_transaction",
  ).length;
  const partialPaymentsCount = commitments.filter((c) => c.isPartialPayment).length;

  return {
    cutoffDate: currentPaydayEnd,
    daysUntilCutoff,
    hasConfiguredPayday: true,
    setupRequired: false,
    setupMessage: "",
    commitments,
    totalCommitmentsAmount,
    protectedCommitmentsAmount,
    partiallyCoveredCommitmentsAmount,
    uncoveredCommitmentsAmount,
    recurringBillsCount,
    scheduledTxCount,
    partialPaymentsCount,
  };
}

export function getOutlookExplanation(outlook: MoneyOutlookSummary): string {
  const cashStr = formatSpendingMoney(outlook.cashBalance);
  const protStr = formatSpendingMoney(outlook.totalProtections);
  const safeStr = formatSpendingMoney(outlook.safe);
  const shortfallStr = formatSpendingMoney(outlook.shortfall);

  if (outlook.hasShortfall) {
    let explanation = `Your planned protections (${protStr}) exceed your eligible recorded cash (${cashStr}) by ${shortfallStr}. While Safe to Spend displays $0.00 to prevent overspending, your plan has a signed shortfall of -${shortfallStr}. Adjusting budget limits or pot savings can bring your plan into balance.`;
    if (!outlook.isConfirmedAvailable && (outlook.overallFreshness === "stale" || outlook.overallFreshness === "unverified")) {
      explanation += ` Note: Your account balances are unverified (${outlook.freshnessLabel.toLowerCase()}), which adds uncertainty to this shortfall figure.`;
    }
    return explanation;
  }

  let baseExplanation = `Your Safe to Spend is ${safeStr}. It starts with your eligible recorded cash of ${cashStr} and reserves ${protStr} for your savings pots (${formatSpendingMoney(outlook.pots)}), remaining category budgets (${formatSpendingMoney(outlook.budgets)}), upcoming bills (${formatSpendingMoney(outlook.bills)}), credit-card commitments (${formatSpendingMoney(outlook.totalReadyToPay + outlook.creditCardMinimums)}), and scheduled expenses (${formatSpendingMoney(outlook.uncoveredScheduledExpenses)}).`;

  if (outlook.overallFreshness === "stale" || outlook.overallFreshness === "unverified") {
    baseExplanation += ` Note: Because account balances are unverified (${outlook.freshnessLabel.toLowerCase()}), this Safe to Spend amount is an estimate based on recorded ledger entries rather than confirmed available bank cash. Verifying your balances in Accounts will confirm your true spendable total.`;
  } else if (outlook.overallFreshness === "fallback") {
    baseExplanation += ` Note: You have no checking or savings accounts linked; this total is calculated from your initial manual baseline and recorded transactions rather than confirmed bank balances.`;
  } else {
    baseExplanation += ` What remains is completely safe for daily spending before payday.`;
  }

  return baseExplanation;
}



export function migrateState(raw: any, now = today()): State {
  if (!raw || typeof raw !== "object") {
    return blank();
  }

  // Support envelope objects ({ app: "mika-budget", data: State } or { state: State })
  let envelopeExportedAt: string | undefined;
  if (raw.app === "mika-budget") {
    const formatVersion = Number(raw.formatVersion) || 1;
    if (formatVersion > CURRENT_BACKUP_FORMAT_VERSION) {
      throw new Error(
        `Cannot migrate backup envelope with unsupported future format version v${formatVersion} (current format is v${CURRENT_BACKUP_FORMAT_VERSION}).`,
      );
    }
    const schemaVersion = Number(raw.schemaVersion) || 1;
    if (schemaVersion > CURRENT_SCHEMA_VERSION) {
      throw new Error(
        `Cannot migrate backup envelope with unsupported future schema version v${schemaVersion} (current schema is v${CURRENT_SCHEMA_VERSION}).`,
      );
    }
    if (!raw.data || typeof raw.data !== "object") {
      throw new Error(
        "Cannot migrate malformed backup envelope: missing or invalid 'data' payload.",
      );
    }
    if (typeof raw.exportedAt === "string" && raw.exportedAt.trim()) {
      envelopeExportedAt = raw.exportedAt.trim();
    }
    raw = raw.data;
  } else if (raw.state && typeof raw.state === "object") {
    raw = raw.state;
  }

  if (raw.version !== undefined && Number(raw.version) > CURRENT_SCHEMA_VERSION) {
    throw new Error(
      `Cannot migrate state with unsupported future schema version v${raw.version} (current schema is v${CURRENT_SCHEMA_VERSION}).`,
    );
  }

  const hasCoveredCredit = raw.version === 4 || raw.version === 5;
  const creditAccountIds = new Set<string>();
  if (Array.isArray(raw.accounts)) {
    for (const a of raw.accounts) {
      if (a && a.type === "credit" && a.id) {
        creditAccountIds.add(String(a.id));
      }
    }
  }

  const transactions: Transaction[] = Array.isArray(raw.transactions)
    ? raw.transactions.map((t: any) => {
        const isFuture = typeof t.date === "string" && t.date > now;
        let status: TransactionStatus;
        if (t.status === "scheduled") {
          status = "scheduled";
        } else if (t.status === "cleared") {
          status = "cleared";
        } else if (t.status === "pending") {
          status = "pending";
        } else if (t.status === "posted") {
          // Requirement 11: Do not automatically classify old posted transactions as bank-reconciled
          status = "pending";
        } else {
          status = isFuture ? "scheduled" : "pending";
        }
        const kind: TransactionKind =
          t.kind === "transfer" || t.kind === "payment" ? t.kind : "standard";

        const hasExplicitAccounts = Array.isArray(raw.accounts) && raw.accounts.length > 0;
        let accountId: string;
        if (t.accountId) {
          accountId = String(t.accountId);
        } else if (!hasExplicitAccounts || raw.version === 1 || raw.version === 2) {
          // Only migrate known legacy references when their original intended relationship can be determined reliably
          accountId = "acc-default-checking";
        } else {
          // In multi-account datasets, missing accountId must NOT be silently assigned to Primary Checking
          accountId = "";
        }
        const isCreditTx = creditAccountIds.has(accountId);
        const isLegacyDebt = hasCoveredCredit ? Boolean(t.isLegacyDebt) : isCreditTx;

        return {
          id: String(t.id || uid()),
          name: String(t.name || ""),
          amount: Number(t.amount) || 0,
          category: String(
            t.category ||
              (kind === "transfer"
                ? "Transfer"
                : kind === "payment"
                  ? "Payment"
                  : "General"),
          ),
          date: String(t.date || now),
          billId: t.billId ? String(t.billId) : undefined,
          billDueDate: t.billDueDate ? String(t.billDueDate) : undefined,
          status,
          postedDate: t.postedDate ? String(t.postedDate) : undefined,
          accountId,
          kind,
          targetAccountId: t.targetAccountId ? String(t.targetAccountId) : undefined,
          isLegacyDebt,
          createdAt: t.createdAt ? String(t.createdAt) : undefined,
        };
      })
    : [];

  const migrationMonthStart = `${now.slice(0, 7)}-01`;
  const bills: Bill[] = Array.isArray(raw.bills)
    ? raw.bills.map((b: any) => ({
        id: String(b.id || uid()),
        name: String(b.name || ""),
        amount: Number(b.amount) || 0,
        day: Math.min(31, Math.max(1, Math.round(Number(b.day)) || 1)),
        protected: Boolean(b.protected),
        settledDueDates: Array.isArray(b.settledDueDates)
          ? b.settledDueDates.map(String)
          : [],
        trackingStartDate: isValidDateString(b.trackingStartDate)
          ? b.trackingStartDate
          : migrationMonthStart,
      }))
    : [];

  const settledBills: BillSettlement[] = Array.isArray(raw.settledBills)
    ? raw.settledBills.map((sb: any) => ({
        billId: String(sb.billId),
        dueDate: String(sb.dueDate),
        settledAt: sb.settledAt ? String(sb.settledAt) : undefined,
      }))
    : [];

  const budgets: Budget[] = Array.isArray(raw.budgets)
    ? raw.budgets.map((b: any) => ({
        id: String(b.id || uid()),
        name: b.name ? String(b.name) : undefined,
        category: String(b.category || "General"),
        limit: Number(b.limit) || 0,
        color: String(b.color || colors[0]),
      }))
    : [];

  const pots: Pot[] = Array.isArray(raw.pots)
    ? raw.pots.map((p: any) => ({
        id: String(p.id || uid()),
        name: String(p.name || ""),
        saved: Number(p.saved !== undefined ? p.saved : p.amount) || 0,
        target: Number(p.target) || 0,
        color: String(p.color || colors[0]),
      }))
    : [];

  const payday = isValidDateString(raw.payday) ? raw.payday : nextPayday();
  const followingPayday =
    isValidDateString(raw.followingPayday) && raw.followingPayday > payday
      ? raw.followingPayday
      : addDays(payday, 14);

  let paydaySchedule: PaydaySchedule;
  if (raw.paydaySchedule && typeof raw.paydaySchedule === "object") {
    const rawSched = raw.paydaySchedule;
    const validFreqs: PaydayFrequency[] = [
      "manual",
      "weekly",
      "biweekly",
      "semimonthly",
      "monthly",
    ];
    const frequency: PaydayFrequency = validFreqs.includes(rawSched.frequency)
      ? rawSched.frequency
      : "manual";

    const anchorDate = isValidDateString(rawSched.anchorDate)
      ? rawSched.anchorDate
      : payday;

    const weekendRule: WeekendRule =
      rawSched.weekendRule === "preceding_friday" ? "preceding_friday" : "exact";

    let manualFollowingPayday: string | undefined;
    if (
      isValidDateString(rawSched.manualFollowingPayday) &&
      rawSched.manualFollowingPayday > anchorDate
    ) {
      manualFollowingPayday = rawSched.manualFollowingPayday;
    } else if (frequency === "manual") {
      manualFollowingPayday =
        followingPayday > anchorDate
          ? followingPayday
          : addDays(anchorDate, 14);
    }

    const sanitizeScheduleDay = (val: any): number | undefined => {
      if (val === undefined || val === null || val === "") return undefined;
      const num = typeof val === "number" ? val : Number(val);
      if (!Number.isFinite(num)) return undefined;
      const rounded = Math.round(num);
      return Math.min(31, Math.max(1, rounded));
    };

    let dayOfMonth: number | undefined;
    if (rawSched.dayOfMonth !== undefined) {
      dayOfMonth = sanitizeScheduleDay(rawSched.dayOfMonth);
    } else if (frequency === "monthly") {
      dayOfMonth = Number(anchorDate.split("-")[2]) || 1;
    }

    let firstDay: number | undefined;
    let secondDay: number | undefined;
    if (rawSched.firstDay !== undefined || rawSched.secondDay !== undefined) {
      firstDay = sanitizeScheduleDay(rawSched.firstDay);
      secondDay = sanitizeScheduleDay(rawSched.secondDay);
    }
    if (frequency === "semimonthly") {
      firstDay = firstDay ?? 15;
      secondDay = secondDay ?? 31;
    }
    if (firstDay !== undefined && secondDay !== undefined) {
      if (firstDay > secondDay) {
        const tmp = firstDay;
        firstDay = secondDay;
        secondDay = tmp;
      }
      if (firstDay === secondDay) {
        if (secondDay < 31) secondDay++;
        else firstDay--;
      }
    }

    const baseSchedule: PaydaySchedule = {
      frequency,
      anchorDate,
      weekendRule,
      overrides: [],
    };
    if (rawSched.configured !== undefined) {
      baseSchedule.configured = Boolean(rawSched.configured);
    }
    if (dayOfMonth !== undefined) baseSchedule.dayOfMonth = dayOfMonth;
    if (firstDay !== undefined) baseSchedule.firstDay = firstDay;
    if (secondDay !== undefined) baseSchedule.secondDay = secondDay;
    if (manualFollowingPayday !== undefined) {
      baseSchedule.manualFollowingPayday = manualFollowingPayday;
    }

    const sanitizedOverrides: PaydayOverride[] = [];
    if (Array.isArray(rawSched.overrides)) {
      for (const o of rawSched.overrides) {
        if (!o || typeof o !== "object") continue;
        const scheduledDate = String(o.scheduledDate || "");
        const overrideDate = String(o.overrideDate || "");

        // Reject invalid calendar dates
        if (
          !isValidDateString(scheduledDate) ||
          !isValidDateString(overrideDate)
        ) {
          continue;
        }

        // Must resolve to a valid nominal occurrence
        const resolvedNominal = resolveNominalOccurrenceDate(
          baseSchedule,
          scheduledDate,
        );
        if (!resolvedNominal) {
          continue;
        }

        // Reject duplicate overrides for the same nominal scheduledDate
        if (
          sanitizedOverrides.some((so) => so.scheduledDate === resolvedNominal)
        ) {
          continue;
        }

        // Reject duplicate overrideDate (collision)
        if (
          sanitizedOverrides.some((so) => so.overrideDate === overrideDate)
        ) {
          continue;
        }

        // Reject invalid sequence bounds using validatePaydayOverride
        const scheduleWithCurrent: PaydaySchedule = {
          ...baseSchedule,
          overrides: sanitizedOverrides,
        };
        const valResult = validatePaydayOverride(
          scheduleWithCurrent,
          resolvedNominal,
          overrideDate,
        );
        if (!valResult.valid) {
          continue;
        }

        sanitizedOverrides.push({
          id: String(o.id || uid()),
          scheduledDate: resolvedNominal,
          overrideDate,
          note: o.note ? String(o.note) : undefined,
          createdAt: o.createdAt ? String(o.createdAt) : now,
        });
      }
      sanitizedOverrides.sort((a, b) =>
        a.scheduledDate.localeCompare(b.scheduledDate),
      );
    }

    paydaySchedule = {
      ...baseSchedule,
      overrides: sanitizedOverrides,
    };
  } else {
    // Schema v5 Migration: Preserves existing v4 payday values and defaults to manual mode
    paydaySchedule = {
      frequency: "manual",
      anchorDate: payday,
      manualFollowingPayday: followingPayday,
      weekendRule: "exact",
      overrides: [],
      configured: isValidDateString(raw.payday),
    };
  }

  const rawOpening = Number(raw.opening) || 0;
  let accounts: Account[] = [];

  if (Array.isArray(raw.accounts) && raw.accounts.length > 0) {
    accounts = raw.accounts.map((a: any) => {
      const isCredit = a.type === "credit";
      const isPrimaryChecking = a.id === "acc-default-checking";
      const type: AccountType =
        a.type === "savings" || a.type === "credit" ? a.type : "checking";

      const opening = isPrimaryChecking
        ? (a.opening !== undefined && Number.isFinite(Number(a.opening)) ? Number(a.opening) : rawOpening)
        : a.opening !== undefined
          ? Number(a.opening)
          : a.balance !== undefined
            ? Number(a.balance)
            : 0;

      const acc: Account = {
        id: String(a.id || uid()),
        name: String(a.name || (isCredit ? "Credit Card" : "Account")),
        type,
        opening,
        includeInSafeToSpend: isCredit
          ? false
          : a.includeInSafeToSpend !== undefined
            ? Boolean(a.includeInSafeToSpend)
            : isPrimaryChecking,
        archived: Boolean(a.archived),
        createdAt: String(a.createdAt || now),
        updatedAt: String(a.updatedAt || now),
        lastVerifiedAt: a.lastVerifiedAt ? String(a.lastVerifiedAt) : undefined,
      };
      if (a.balance !== undefined) {
        acc.balance = Number(a.balance);
      }
      if (isCredit) {
        acc.creditLimit = Number(a.creditLimit) || 0;
        if (a.dueDay) {
          acc.dueDay = Math.min(31, Math.max(1, Number(a.dueDay)));
        }
        if (a.minPayment !== undefined) {
          acc.minPayment = Number(a.minPayment);
        }
        acc.assignedPaymentReserve = hasCoveredCredit ? (Number(a.assignedPaymentReserve) || 0) : 0;
        acc.paymentReservations = (hasCoveredCredit && Array.isArray(a.paymentReservations))
          ? a.paymentReservations.map((pr: any) => ({
              id: String(pr.id || uid()),
              amount: Number(pr.amount) || 0,
              date: String(pr.date || now),
              createdAt: String(pr.createdAt || now),
            }))
          : [];
        acc.coveredCreditBaselineAt = (hasCoveredCredit && a.coveredCreditBaselineAt)
          ? String(a.coveredCreditBaselineAt)
          : now;
        if (a.protected !== undefined) {
          acc.protected = Boolean(a.protected);
        }
        if (Array.isArray(a.confirmedMinimumDueDates)) {
          acc.confirmedMinimumDueDates = a.confirmedMinimumDueDates.map(String);
        }
        if (a.minimumObligations && typeof a.minimumObligations === "object") {
          const sanitized: Record<string, number> = {};
          for (const [d, amt] of Object.entries(a.minimumObligations)) {
            if (isValidDateString(d) && typeof amt === "number" && Number.isFinite(amt) && amt >= 0) {
              sanitized[d] = Math.round(amt);
            }
          }
          acc.minimumObligations = sanitized;
        }
      }
      return acc;
    });
  } else {
    // Phase 1 Migration: convert existing single cash balance into a default checking account
    accounts = [
      {
        id: "acc-default-checking",
        name: "Primary Checking",
        type: "checking",
        opening: rawOpening,
        includeInSafeToSpend: true,
        archived: false,
        createdAt: now,
        updatedAt: now,
        lastVerifiedAt: now,
      },
    ];
  }

  // Ensure there is at least one safe-to-spend cash account
  if (!accounts.some((a) => a.includeInSafeToSpend && !a.archived && a.type !== "credit")) {
    const primary =
      accounts.find((a) => a.type === "checking" && !a.archived) ||
      accounts.find((a) => a.type === "checking");
    if (primary) {
      primary.includeInSafeToSpend = true;
    }
  }

  const version: 2 | 3 | 4 | 5 = (raw.version === 1 || raw.version === 2) ? 2 : (raw.version === 3 ? 4 : 5);

  return {
    version,
    demo: Boolean(raw.demo),
    opening: rawOpening,
    payday,
    followingPayday,
    paydaySchedule,
    transactions,
    budgets,
    pots,
    bills,
    settledBills,
    accounts,
    setupDismissed: raw.setupDismissed !== undefined ? Boolean(raw.setupDismissed) : undefined,
    workspaceCreatedAt: raw.workspaceCreatedAt ? String(raw.workspaceCreatedAt) : undefined,
    lastBackupAt: raw.lastBackupAt ? String(raw.lastBackupAt) : (raw.lastBackupDate ? String(raw.lastBackupDate) : undefined),
    lastBackupDate: raw.lastBackupDate ? String(raw.lastBackupDate) : (raw.lastBackupAt ? String(raw.lastBackupAt) : undefined),
    restoredBackupExportedAt: raw.restoredBackupExportedAt
      ? String(raw.restoredBackupExportedAt)
      : envelopeExportedAt,
  };
}

export function resetWorkspace(current: State, keepPlan: boolean): State {
  const fresh = blank();
  if (keepPlan) {
    fresh.budgets = current.budgets.map((b) => ({ ...b }));
    fresh.bills = current.bills.map((b) => {
      const copy = { ...b };
      delete copy.settledDueDates;
      return copy;
    });
    fresh.settledBills = [];
    fresh.accounts = (current.accounts || []).map((a) => ({
      ...a,
      opening: 0,
      balance: undefined,
      assignedPaymentReserve: 0,
      paymentReservations: [],
      confirmedMinimumDueDates: [],
      minimumObligations: {},
    }));
  }
  return fresh;
}

export const CURRENT_SCHEMA_VERSION = 5;
export const CURRENT_BACKUP_FORMAT_VERSION = 1;

export interface BackupEnvelope {
  app: "mika-budget";
  formatVersion: number;
  schemaVersion: number;
  exportedAt: string;
  metadata: {
    transactionCount: number;
    accountCount: number;
    budgetCount: number;
    potCount: number;
    billCount: number;
    earliestTransactionDate?: string;
    latestTransactionDate?: string;
  };
  data: State;
}

export interface RestorePreview {
  valid: boolean;
  error?: string;
  isLegacyRaw: boolean;
  schemaVersion: number;
  formatVersion?: number;
  exportedAt?: string;
  accountCount: number;
  transactionCount: number;
  budgetCount: number;
  potCount: number;
  billCount: number;
  earliestDate?: string;
  latestDate?: string;
  totalCashBalance: number;
  totalReadyToPay: number;
  safeToSpend: number;
  rawShortfall: number;
  warnings: string[];
}

export function exportBackup(state: State): string {
  const dates = (state.transactions || [])
    .map((t) => t.date)
    .filter((d): d is string => isValidDateString(d))
    .sort();
  const earliestTransactionDate = dates[0];
  const latestTransactionDate = dates[dates.length - 1];

  const envelope: BackupEnvelope = {
    app: "mika-budget",
    formatVersion: CURRENT_BACKUP_FORMAT_VERSION,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    metadata: {
      transactionCount: (state.transactions || []).length,
      accountCount: (state.accounts || []).length,
      budgetCount: (state.budgets || []).length,
      potCount: (state.pots || []).length,
      billCount: (state.bills || []).length,
      earliestTransactionDate,
      latestTransactionDate,
    },
    data: JSON.parse(JSON.stringify(state)),
  };

  return JSON.stringify(envelope, null, 2);
}

export function validateAndPreviewBackup(
  rawJsonOrObj: string | unknown,
  now = today(),
): { valid: boolean; preview?: RestorePreview; stateToRestore?: State; error?: string } {
  let parsed: any;
  if (typeof rawJsonOrObj === "string") {
    try {
      parsed = JSON.parse(rawJsonOrObj);
    } catch {
      return {
        valid: false,
        error: "The selected file is not valid JSON. Please choose a valid Mika Budget backup file.",
      };
    }
  } else {
    parsed = rawJsonOrObj;
  }

  if (!parsed || typeof parsed !== "object") {
    return {
      valid: false,
      error: "The selected file is empty or does not contain a valid JSON object.",
    };
  }

  const isEnvelope = Boolean(
    parsed.app === "mika-budget" && parsed.data && typeof parsed.data === "object",
  );
  const rawState = isEnvelope ? parsed.data : parsed;

  if (!rawState || typeof rawState !== "object") {
    return {
      valid: false,
      error: "The backup file does not contain valid budget state data.",
    };
  }

  // Version check
  const formatVersion = isEnvelope ? Number(parsed.formatVersion) || 1 : undefined;
  if (formatVersion !== undefined && formatVersion > CURRENT_BACKUP_FORMAT_VERSION) {
    return {
      valid: false,
      error: `This backup uses a newer format (format v${formatVersion}). Please update Mika Budget to restore this file.`,
    };
  }

  const schemaVersion = Number(
    isEnvelope
      ? parsed.schemaVersion || rawState.version
      : rawState.version,
  ) || 1;

  if (schemaVersion > CURRENT_SCHEMA_VERSION) {
    return {
      valid: false,
      error: `This backup was created with a newer version of Mika Budget (schema v${schemaVersion}). Please update Mika Budget to restore this file.`,
    };
  }

  // Check required collections
  if (
    !Array.isArray(rawState.transactions) &&
    !Array.isArray(rawState.budgets) &&
    !Array.isArray(rawState.pots) &&
    !Array.isArray(rawState.bills)
  ) {
    return {
      valid: false,
      error: "The file does not match the Mika Budget backup format (missing required collections: transactions, budgets, pots, or bills).",
    };
  }

  // Strict Account Relationship Validation:
  // Reject invalid or orphaned account references to prevent silent financial reassignment.
  const hasExplicitAccounts = Array.isArray(rawState.accounts) && rawState.accounts.length > 0;
  if (hasExplicitAccounts) {
    const definedAccountIds = new Set(
      rawState.accounts.map((a: any) => String(a?.id || "").trim()).filter(Boolean),
    );
    for (const t of rawState.transactions || []) {
      const txDesc = t.name ? `"${t.name}"` : `with ID "${t.id}"`;
      if (!t.accountId) {
        return {
          valid: false,
          error: `Import rejected: Transaction ${txDesc} is missing an account assignment. In a multi-account budget, every transaction must belong to a verified account. Records cannot be silently reassigned.`,
        };
      }
      const accId = String(t.accountId).trim();
      if (!definedAccountIds.has(accId)) {
        return {
          valid: false,
          error: `Import rejected: Transaction ${txDesc} references non-existent account ID "${accId}". To protect financial integrity, records cannot be silently reassigned to Primary Checking.`,
        };
      }
      if (t.destinationAccountId) {
        const destId = String(t.destinationAccountId).trim();
        if (!definedAccountIds.has(destId)) {
          return {
            valid: false,
            error: `Import rejected: Transfer transaction ${txDesc} references non-existent destination account ID "${destId}". Account relationships cannot be silently reassigned.`,
          };
        }
      }
      if (t.targetAccountId) {
        const targetId = String(t.targetAccountId).trim();
        if (!definedAccountIds.has(targetId)) {
          return {
            valid: false,
            error: `Import rejected: Transfer transaction ${txDesc} references non-existent target account ID "${targetId}". Account relationships cannot be silently reassigned.`,
          };
        }
      }
    }
  }

  // Migrate state deterministically
  const stateToRestore = migrateState(rawState, now);
  if (isEnvelope && typeof parsed.exportedAt === "string" && parsed.exportedAt.trim()) {
    stateToRestore.restoredBackupExportedAt = parsed.exportedAt.trim();
  }

  // Check reference integrity & generate helpful warnings
  const warnings: string[] = [];
  if (!isEnvelope) {
    warnings.push(
      `Restoring from legacy un-enveloped format (schema v${schemaVersion}). The file will be upgraded to schema v${CURRENT_SCHEMA_VERSION}.`,
    );
    if (!hasExplicitAccounts) {
      warnings.push("Migrated legacy single-account records to Primary Checking.");
    }
  }

  const dates = (stateToRestore.transactions || [])
    .map((t) => t.date)
    .filter((d): d is string => isValidDateString(d))
    .sort();
  const earliestDate = dates[0];
  const latestDate = dates[dates.length - 1];

  // Recompute financial values through authoritative engine
  const t = totals(stateToRestore, now);

  const preview: RestorePreview = {
    valid: true,
    isLegacyRaw: !isEnvelope,
    schemaVersion,
    formatVersion,
    exportedAt: isEnvelope && typeof parsed.exportedAt === "string" ? parsed.exportedAt : undefined,
    accountCount: (stateToRestore.accounts || []).length,
    transactionCount: (stateToRestore.transactions || []).length,
    budgetCount: (stateToRestore.budgets || []).length,
    potCount: (stateToRestore.pots || []).length,
    billCount: (stateToRestore.bills || []).length,
    earliestDate,
    latestDate,
    totalCashBalance: t.balance,
    totalReadyToPay: t.totalReadyToPay,
    safeToSpend: t.safe,
    rawShortfall: t.shortfall,
    warnings,
  };

  return {
    valid: true,
    preview,
    stateToRestore,
  };
}

export interface SetupChecklistItem {
  id: "balance" | "payday" | "bills" | "budgets";
  title: string;
  description: string;
  completed: boolean;
  actionLabel: string;
  targetPage?: string;
  targetModal?: string;
  targetId?: string;
}

export function getSetupChecklistStatus(s: State) {
  const accounts = s.accounts || [];
  const primaryChecking =
    accounts.find((a) => !a.archived && a.id === "acc-default-checking") ||
    accounts.find((a) => !a.archived && a.type === "checking") ||
    accounts.find((a) => a.type === "checking") ||
    accounts.find((a) => !a.archived && a.type !== "credit");

  const hasChecking =
    accounts.some(
      (a) =>
        a.type === "checking" &&
        ((a as any).openingBalance > 0 ||
          a.opening > 0 ||
          a.lastVerifiedAt !== undefined),
    ) || (s.transactions || []).length > 0;

  const sched = s.paydaySchedule;
  const hasPayday = Boolean(
    sched
      ? sched.configured === true ||
          (sched.frequency &&
            sched.frequency !== "manual" &&
            isValidDateString(sched.anchorDate)) ||
          (Array.isArray(sched.overrides) && sched.overrides.length > 0) ||
          (sched.configured !== false &&
            isValidDateString(s.payday) &&
            sched.anchorDate &&
            s.payday !== sched.anchorDate)
      : isValidDateString(s.payday),
  );

  const hasBills = Boolean(s.bills && s.bills.length > 0);
  const hasBudgets = Boolean(s.budgets && s.budgets.length > 0);

  const items: SetupChecklistItem[] = [
    {
      id: "balance",
      title: "Set primary checking balance",
      description:
        "Confirm your starting cash balance to calculate Safe to Spend.",
      completed: Boolean(hasChecking),
      actionLabel: "Adjust balance",
      targetModal: "Adjust balance",
      targetId: primaryChecking?.id || "acc-default-checking",
    },
    {
      id: "payday",
      title: "Set next payday cadence",
      description:
        "Tell Mika when you get paid so upcoming bills are protected.",
      completed: Boolean(hasPayday),
      actionLabel: "Configure payday",
      targetPage: "Settings",
    },
    {
      id: "bills",
      title: "Add recurring bills",
      description:
        "Reserve money for rent, utilities, or subscriptions ahead of time.",
      completed: Boolean(hasBills),
      actionLabel: "Add bill",
      targetModal: "Add bill",
    },
    {
      id: "budgets",
      title: "Set spending budgets",
      description:
        "Set caps for flexible expenses like groceries and dining.",
      completed: Boolean(hasBudgets),
      actionLabel: "Add budget",
      targetModal: "Add budget",
    },
  ];

  const isAllComplete = items.every((i) => i.completed);
  const isDismissed = Boolean(s.setupDismissed);
  const shouldShow = !isDismissed && !isAllComplete;
  const completedCount = items.filter((i) => i.completed).length;
  const percentComplete = Math.round((completedCount / items.length) * 100);

  return {
    items,
    isAllComplete,
    isDismissed,
    shouldShow,
    completedCount,
    totalCount: items.length,
    percentComplete,
  };
}

export interface BackupReminderStatus {
  shouldRemind: boolean;
  reason:
    | "never_backed_up"
    | "stale_backup"
    | "insufficient_data"
    | "recent_backup"
    | "new_workspace";
  daysSinceBackup: number;
  lastBackupDate?: string;
  restoredBackupExportedAt?: string;
  message?: string;
}

export function getBackupReminderStatus(
  s: State,
  now = today(),
): BackupReminderStatus {
  if (s.demo) {
    return {
      shouldRemind: false,
      reason: "insufficient_data",
      daysSinceBackup: 0,
      message: "",
    };
  }

  const hasAccounts = (s.accounts || []).length > 0;
  const hasRecords =
    (s.transactions || []).length >= 3 ||
    (s.bills || []).length > 0 ||
    (s.budgets || []).length > 0;
  if (!hasAccounts || !hasRecords) {
    return {
      shouldRemind: false,
      reason: "insufficient_data",
      daysSinceBackup: 0,
      message: "",
    };
  }

  const localBackupStr = s.lastBackupDate || s.lastBackupAt;
  const restoredBackupStr = s.restoredBackupExportedAt;
  const candidateBackups = [localBackupStr, restoredBackupStr].filter(
    (v): v is string => typeof v === "string" && isValidDateString(v.slice(0, 10)),
  );

  if (candidateBackups.length > 0) {
    // Pick the most recent backup timestamp (either local export or restored backup envelope)
    const latestBackupStr = candidateBackups.sort((a, b) =>
      b.slice(0, 10).localeCompare(a.slice(0, 10)),
    )[0]!;
    const lastDate = latestBackupStr.slice(0, 10);
    const daysSince = Math.max(0, daysBetween(lastDate, now));
    if (daysSince >= 14) {
      return {
        shouldRemind: true,
        reason: "stale_backup",
        daysSinceBackup: daysSince,
        lastBackupDate: localBackupStr || latestBackupStr,
        restoredBackupExportedAt: restoredBackupStr,
        message: `It has been ${daysSince} days since your last backup.`,
      };
    }
    return {
      shouldRemind: false,
      reason: "recent_backup",
      daysSinceBackup: daysSince,
      lastBackupDate: localBackupStr || latestBackupStr,
      restoredBackupExportedAt: restoredBackupStr,
      message: "",
    };
  }

  // Determine workspace age using reliable creation metadata only (never transaction dates)
  const metadataDates = [
    s.workspaceCreatedAt,
    ...(s.accounts || []).map((a) => a.createdAt),
    ...(s.transactions || []).map((t) => t.createdAt),
  ]
    .filter((d): d is string => typeof d === "string" && isValidDateString(d.slice(0, 10)))
    .map((d) => d.slice(0, 10))
    .sort();

  if (metadataDates.length > 0) {
    const earliest = metadataDates[0]!;
    const daysActive = Math.max(0, daysBetween(earliest, now));
    if (daysActive >= 7) {
      return {
        shouldRemind: true,
        reason: "never_backed_up",
        daysSinceBackup: daysActive,
        message:
          "You have recorded budget data but haven't downloaded a backup yet.",
      };
    }
  }

  return {
    shouldRemind: false,
    reason: "new_workspace",
    daysSinceBackup: 0,
    message: "",
  };
}

/* ==========================================================================
   Phase 2B: Unified Monthly Plan & Allocation Selector Engine
   Pure, deterministic derived selector without secondary calculation engines
   ========================================================================== */

export type AllocationType = "bill" | "budget" | "pot";

export type AllocationFundingStatus =
  | "funded"
  | "partial"
  | "unfunded"
  | "paid"
  | "overspent"
  | "unavailable";

export interface AllocationItem {
  id: string;
  name: string;
  type: AllocationType;
  category?: string;
  color: string;
  intendedAmount?: number;
  allocatedAmount?: number;
  spentAmount?: number;
  fundedRemaining?: number;
  remainingMonthlyBudget?: number;
  cumulativeSaved?: number;
  cumulativeTarget?: number;
  fundingStatus: AllocationFundingStatus;
  dueDate?: string;
  isPaid?: boolean;
  isPartiallyPaid?: boolean;
  isPreFunded?: boolean;
  isOverspent?: boolean;
  overspentAmount?: number;
}

export interface MonthlyPlanGroupSummary {
  intendedTotal?: number;
  allocatedTotal?: number;
  spentTotal?: number;
  availableTotal?: number;
}

export interface MonthlyPlan {
  month: string;
  isCurrentMonth: boolean;
  isFutureMonth: boolean;
  isHistoricalMonth: boolean;
  currentSafeToSpend: number;
  currentShortfall: number;
  totalMonthlyIntended?: number;
  totalMonthlyAllocated?: number;
  totalMonthlySpent: number;
  totalMonthlyAvailable?: number;
  billsSummary: MonthlyPlanGroupSummary;
  livingSummary: MonthlyPlanGroupSummary;
  totalCumulativeSaved: number;
  totalSavingsTarget: number;
  potsCount: number;
  bills: AllocationItem[];
  livingExpenses: AllocationItem[];
  savings: AllocationItem[];
  historicalAllocationSnapshotsSupported: false;
  perMonthVariableBudgetLimitsSupported: false;
  monthlyPotContributionTargetsSupported: false;
}

export function getMonthlyPlan(
  s: State,
  month?: string,
  now = today(),
): MonthlyPlan {
  const validNow = isValidDateString(now) ? now : today();
  const currentMonth = validNow.slice(0, 7);

  const targetMonth =
    typeof month === "string" && /^\d{4}-\d{2}$/.test(month)
      ? month
      : currentMonth;

  const isCurrentMonth = targetMonth === currentMonth;
  const isFutureMonth = targetMonth > currentMonth;
  const isHistoricalMonth = targetMonth < currentMonth;

  // Authoritative baseline calculations from core financial engine
  const t = totals(s, validNow);
  const currentSafeToSpend = t.safe;
  const currentShortfall = t.shortfall;
  const reserveBreakdown = reserveBillsBreakdown(s, validNow);

  const [yStr, mStr] = targetMonth.split("-");
  const targetYear = Number(yStr) || 2026;
  const targetMonthNum = Number(mStr) || 1;

  // 1. Fixed Bills & Commitments
  const bills: AllocationItem[] = [];
  for (const b of s.bills || []) {
    const dueDate = getBillDueDate(b, targetYear, targetMonthNum);
    // If tracking hasn't started yet for this historical month, skip
    if (b.trackingStartDate && b.trackingStartDate > dueDate) {
      continue;
    }

    const occStatus = getBillOccurrenceStatus(s, b, dueDate);
    const intendedAmount = b.amount;
    const spentAmount = occStatus.paidAmount;
    const isPaid =
      occStatus.status === "paid" ||
      occStatus.status === "overpaid" ||
      occStatus.isSettled;
    const isPartiallyPaid = occStatus.status === "partially_paid";

    let allocatedAmount = 0;
    let fundedRemaining = 0;
    let fundingStatus: AllocationFundingStatus = "unfunded";
    let isPreFunded = false;

    if (isCurrentMonth) {
      if (isPaid) {
        allocatedAmount = b.amount;
        fundedRemaining = 0;
        fundingStatus = "paid";
      } else {
        const detail = reserveBreakdown.details.find(
          (d) => d.bill.id === b.id && d.dueDate === dueDate,
        );
        const reserved = detail ? detail.amount : 0;
        allocatedAmount = occStatus.paidAmount + reserved;
        fundedRemaining = reserved;

        if (allocatedAmount >= b.amount && currentShortfall === 0) {
          fundingStatus = "funded";
        } else if (allocatedAmount > 0) {
          fundingStatus = "partial";
        } else {
          fundingStatus = "unfunded";
        }
      }
    } else if (isFutureMonth) {
      // Future month obligations are only funded if genuinely protected in current cash
      const detail = reserveBreakdown.details.find(
        (d) =>
          d.bill.id === b.id &&
          d.dueDate === dueDate &&
          d.cycle === "following_protected",
      );

      if (detail && detail.amount > 0) {
        allocatedAmount = detail.amount;
        fundedRemaining = detail.amount;
        fundingStatus = currentShortfall === 0 ? "funded" : "partial";
        isPreFunded = true;
      } else {
        allocatedAmount = 0;
        fundedRemaining = 0;
        fundingStatus = "unfunded";
        isPreFunded = false;
      }
    } else {
      // Historical month
      allocatedAmount = occStatus.paidAmount;
      fundedRemaining = 0;
      fundingStatus = isPaid
        ? "paid"
        : isPartiallyPaid
          ? "partial"
          : "unfunded";
    }

    bills.push({
      id: `plan-bill-${b.id}`,
      name: b.name,
      type: "bill",
      category: "Bills",
      color: "#cab361",
      intendedAmount,
      allocatedAmount,
      spentAmount,
      fundedRemaining,
      fundingStatus,
      dueDate,
      isPaid,
      isPartiallyPaid,
      isPreFunded,
    });
  }

  // Sort bills by due date ascending
  bills.sort((a, b) => (a.dueDate || "").localeCompare(b.dueDate || ""));

  // 2. Living Expenses (Category Budgets)
  const livingExpenses: AllocationItem[] = [];
  const handledCategories = new Set<string>();

  // Helper to calculate net spending for a category excluding bill payments
  const getCategoryNetSpent = (cat: string) => {
    const txs = (s.transactions || []).filter(
      (tx) =>
        isLedgerStatus(tx.status) &&
        tx.category.toLowerCase() === cat.toLowerCase() &&
        tx.date.startsWith(targetMonth) &&
        (tx.kind === "standard" || !tx.kind) &&
        !tx.isLegacyDebt &&
        !tx.billId, // Exclude bill payments to guarantee zero double-counting
    );

    let cashPurchases = 0;
    let cashRefunds = 0;
    let creditPurchases = 0;
    let creditRefunds = 0;

    for (const tx of txs) {
      const acc = (s.accounts || []).find(
        (a) => a.id === (tx.accountId || "acc-default-checking"),
      );
      const isCredit = acc ? acc.type === "credit" : false;
      const absAmt = Math.abs(tx.amount);

      if (tx.amount < 0) {
        if (isCredit) creditPurchases += absAmt;
        else cashPurchases += absAmt;
      } else if (tx.amount > 0) {
        if (isCredit) creditRefunds += absAmt;
        else cashRefunds += absAmt;
      }
    }

    const netCash = Math.max(0, cashPurchases - cashRefunds);
    const netCredit = Math.max(0, creditPurchases - creditRefunds);
    return netCash + netCredit;
  };

  for (const bg of s.budgets || []) {
    handledCategories.add(bg.category.toLowerCase());
    const spentAmount = getCategoryNetSpent(bg.category);

    let intendedAmount: number | undefined;
    let allocatedAmount: number | undefined;
    let fundedRemaining: number | undefined;
    let remainingMonthlyBudget: number | undefined;
    let isOverspent = false;
    let overspentAmount = 0;
    let fundingStatus: AllocationFundingStatus = "unfunded";

    if (isCurrentMonth) {
      intendedAmount = bg.limit;
      isOverspent = spentAmount > bg.limit;
      overspentAmount = isOverspent ? spentAmount - bg.limit : 0;
      remainingMonthlyBudget = bg.limit - spentAmount;
      allocatedAmount = bg.limit;
      fundedRemaining = Math.max(0, bg.limit - spentAmount);
      fundingStatus = isOverspent
        ? "overspent"
        : currentShortfall === 0
          ? "funded"
          : "partial";
    } else if (isFutureMonth) {
      intendedAmount = bg.limit;
      allocatedAmount = undefined; // Zero-schema does not support future budget pre-allocation
      fundedRemaining = undefined;
      remainingMonthlyBudget = bg.limit;
      fundingStatus = "unfunded";
    } else {
      // Historical month: spending is historical, but limit snapshots are not stored in v5 schema
      intendedAmount = bg.limit;
      allocatedAmount = undefined;
      fundedRemaining = undefined;
      remainingMonthlyBudget = undefined;
      fundingStatus = "unavailable";
    }

    livingExpenses.push({
      id: `plan-budget-${bg.id}`,
      name: bg.name || bg.category,
      type: "budget",
      category: bg.category,
      color: bg.color,
      intendedAmount,
      allocatedAmount,
      spentAmount,
      fundedRemaining,
      remainingMonthlyBudget,
      isOverspent,
      overspentAmount,
      fundingStatus,
    });
  }

  // Check for any unbudgeted category spending in this month to avoid hidden expenses
  const unbudgetedCategories = new Map<string, number>();
  for (const tx of s.transactions || []) {
    if (
      isLedgerStatus(tx.status) &&
      tx.date.startsWith(targetMonth) &&
      (tx.kind === "standard" || !tx.kind) &&
      !tx.isLegacyDebt &&
      !tx.billId
    ) {
      const catLower = (tx.category || "Uncategorized").toLowerCase();
      if (!handledCategories.has(catLower)) {
        if (!unbudgetedCategories.has(catLower)) {
          unbudgetedCategories.set(catLower, getCategoryNetSpent(tx.category || "Uncategorized"));
        }
      }
    }
  }

  for (const [catLower, netSpent] of unbudgetedCategories.entries()) {
    if (netSpent > 0) {
      const displayName =
        (s.transactions || []).find(
          (t) => (t.category || "").toLowerCase() === catLower,
        )?.category || "Uncategorized";

      livingExpenses.push({
        id: `plan-unbudgeted-${catLower}`,
        name: `${displayName} (Unbudgeted)`,
        type: "budget",
        category: displayName,
        color: "#97a0ac",
        intendedAmount: 0,
        allocatedAmount: 0,
        spentAmount: netSpent,
        fundedRemaining: 0,
        remainingMonthlyBudget: -netSpent,
        isOverspent: true,
        overspentAmount: netSpent,
        fundingStatus: "overspent",
      });
    }
  }

  // 3. Savings Goals (Pots)
  const savings: AllocationItem[] = [];
  for (const p of s.pots || []) {
    const cumulativeSaved = Math.max(0, p.saved || 0);
    const cumulativeTarget =
      p.target && p.target > 0 ? p.target : undefined;
    const isTargetMet = cumulativeTarget
      ? cumulativeSaved >= cumulativeTarget
      : false;

    savings.push({
      id: `plan-pot-${p.id}`,
      name: p.name,
      type: "pot",
      color: p.color,
      cumulativeSaved,
      cumulativeTarget,
      // Monthly intended, allocated, and spent are undefined for pots to prevent mixing cumulative with monthly
      intendedAmount: undefined,
      allocatedAmount: undefined,
      spentAmount: undefined,
      fundedRemaining: undefined,
      fundingStatus: isTargetMet ? "funded" : "partial",
    });
  }

  // 4. Summaries & Aggregation Rules
  const billsSummary: MonthlyPlanGroupSummary = {
    intendedTotal: bills.reduce((sum, b) => sum + (b.intendedAmount ?? 0), 0),
    allocatedTotal: bills.reduce((sum, b) => sum + (b.allocatedAmount ?? 0), 0),
    spentTotal: bills.reduce((sum, b) => sum + (b.spentAmount ?? 0), 0),
    availableTotal: bills.reduce((sum, b) => sum + (b.fundedRemaining ?? 0), 0),
  };

  const livingSummary: MonthlyPlanGroupSummary = {
    intendedTotal: isHistoricalMonth
      ? undefined
      : livingExpenses.reduce((sum, l) => sum + (l.intendedAmount ?? 0), 0),
    allocatedTotal: isCurrentMonth
      ? livingExpenses.reduce((sum, l) => sum + (l.allocatedAmount ?? 0), 0)
      : undefined,
    spentTotal: livingExpenses.reduce((sum, l) => sum + (l.spentAmount ?? 0), 0),
    availableTotal: isCurrentMonth
      ? livingExpenses.reduce((sum, l) => sum + (l.fundedRemaining ?? 0), 0)
      : undefined,
  };

  // Monthly totals combine bills and living expenses only (pots are separate cumulative balances)
  const totalMonthlyIntended = isHistoricalMonth
    ? undefined
    : (billsSummary.intendedTotal ?? 0) + (livingSummary.intendedTotal ?? 0);
  const totalMonthlyAllocated = isCurrentMonth
    ? (billsSummary.allocatedTotal ?? 0) + (livingSummary.allocatedTotal ?? 0)
    : isFutureMonth
      ? billsSummary.allocatedTotal
      : undefined;
  const totalMonthlySpent = billsSummary.spentTotal! + livingSummary.spentTotal!;
  const totalMonthlyAvailable = isCurrentMonth
    ? (billsSummary.availableTotal ?? 0) + (livingSummary.availableTotal ?? 0)
    : undefined;

  const totalCumulativeSaved = (s.pots || []).reduce(
    (sum, p) => sum + Math.max(0, p.saved || 0),
    0,
  );
  const totalSavingsTarget = (s.pots || []).reduce(
    (sum, p) => sum + (p.target && p.target > 0 ? p.target : 0),
    0,
  );

  return {
    month: targetMonth,
    isCurrentMonth,
    isFutureMonth,
    isHistoricalMonth,
    currentSafeToSpend,
    currentShortfall,
    totalMonthlyIntended,
    totalMonthlyAllocated,
    totalMonthlySpent,
    totalMonthlyAvailable,
    billsSummary,
    livingSummary,
    totalCumulativeSaved,
    totalSavingsTarget,
    potsCount: (s.pots || []).length,
    bills,
    livingExpenses,
    savings,
    historicalAllocationSnapshotsSupported: false,
    perMonthVariableBudgetLimitsSupported: false,
    monthlyPotContributionTargetsSupported: false,
  };
}


