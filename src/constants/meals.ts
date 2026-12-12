import { MealType } from "../types/menu";
import { MealReminderPreference } from "../types/settings";

export interface MealConfig {
  type: MealType;
  label: string;
  startTime: string;
  endTime: string;
}

export const DEFAULT_REMINDER_TIMES: Record<MealType, string> = {
  breakfast: "07:30",
  lunch: "12:30",
  snacks: "16:30",
  dinner: "19:30",
};

export const DEFAULT_BEFORE_MEAL_MINUTES = 10;
export const DEFAULT_ENDING_SOON_MINUTES = 30;
export const MIN_REMINDER_OFFSET_MINUTES = 5;
export const MAX_REMINDER_OFFSET_MINUTES = 180;

export const MEALS: MealConfig[] = [
  {
    type: "breakfast",
    label: "Breakfast",
    startTime: "07:00",
    endTime: "10:00",
  },
  {
    type: "lunch",
    label: "Lunch",
    startTime: "12:00",
    endTime: "14:00",
  },
  {
    type: "snacks",
    label: "Snacks",
    startTime: "16:00",
    endTime: "18:00",
  },
  {
    type: "dinner",
    label: "Dinner",
    startTime: "19:00",
    endTime: "22:00",
  },
];

export function isValidClockTime(time: unknown): time is string {
  return typeof time === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time);
}

function toMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function hasValidOffset(value: number): boolean {
  return (
    Number.isInteger(value) &&
    value >= MIN_REMINDER_OFFSET_MINUTES &&
    value <= MAX_REMINDER_OFFSET_MINUTES
  );
}

export function getMealScheduleError(
  mealType: MealType,
  reminder: MealReminderPreference,
  schedules: Record<MealType, MealReminderPreference>,
): string | null {
  const meal = MEALS.find(({ type }) => type === mealType);
  if (!meal) return "This meal schedule is unavailable.";

  if (
    !isValidClockTime(reminder.startTime) ||
    !isValidClockTime(reminder.endTime) ||
    (reminder.mealTimeEnabled && !isValidClockTime(reminder.reminderTime))
  ) {
    return "Choose valid start, reminder, and end times.";
  }

  const start = toMinutes(reminder.startTime);
  const end = toMinutes(reminder.endTime);
  const reminderAt = isValidClockTime(reminder.reminderTime)
    ? toMinutes(reminder.reminderTime)
    : -1;

  if (start >= end) {
    return "The meal start time must be earlier than its end time.";
  }

  if (
    reminder.mealTimeEnabled &&
    (reminderAt < start || reminderAt >= end)
  ) {
    return "The meal-time reminder must fall inside this meal break.";
  }

  if (
    reminder.beforeMealEnabled &&
    !hasValidOffset(reminder.beforeMealMinutes)
  ) {
    return `Set the before-meal offset between ${MIN_REMINDER_OFFSET_MINUTES} and ${MAX_REMINDER_OFFSET_MINUTES} minutes.`;
  }

  if (
    reminder.endingSoonEnabled &&
    !hasValidOffset(reminder.endingSoonMinutes)
  ) {
    return `Set the ending-soon offset between ${MIN_REMINDER_OFFSET_MINUTES} and ${MAX_REMINDER_OFFSET_MINUTES} minutes.`;
  }

  const beforeAt = start - reminder.beforeMealMinutes;
  const endingAt = end - reminder.endingSoonMinutes;

  if (reminder.beforeMealEnabled && beforeAt < 0) {
    return "The before-meal reminder cannot fall on the previous day.";
  }

  if (reminder.endingSoonEnabled && endingAt <= start) {
    return "The ending-soon reminder must fall inside this meal break.";
  }

  if (
    reminder.endingSoonEnabled &&
    reminder.mealTimeEnabled &&
    endingAt <= reminderAt
  ) {
    return "The ending-soon reminder must be after the meal-time reminder and before the meal ends.";
  }

  const currentTimes: number[] = [];
  if (reminder.beforeMealEnabled) currentTimes.push(beforeAt);
  if (reminder.mealTimeEnabled) currentTimes.push(reminderAt);
  if (reminder.endingSoonEnabled) currentTimes.push(endingAt);

  if (!reminder.enabled || currentTimes.length === 0) return null;

  for (const otherMeal of MEALS) {
    if (otherMeal.type === mealType) continue;

    const other = schedules[otherMeal.type];
    if (
      !other ||
      !other.enabled ||
      !isValidClockTime(other.startTime) ||
      !isValidClockTime(other.endTime)
    ) {
      continue;
    }

    const otherStart = toMinutes(other.startTime);
    const otherEnd = toMinutes(other.endTime);
    if (otherStart >= otherEnd) continue;
    const otherBefore = otherStart - other.beforeMealMinutes;
    const otherReminderAt = isValidClockTime(other.reminderTime)
      ? toMinutes(other.reminderTime)
      : -1;
    const otherEnding = otherEnd - other.endingSoonMinutes;
    const otherTimes: number[] = [];

    if (other.beforeMealEnabled && hasValidOffset(other.beforeMealMinutes)) {
      otherTimes.push(otherBefore);
    }
    if (other.mealTimeEnabled && otherReminderAt >= 0) {
      otherTimes.push(otherReminderAt);
    }
    if (
      other.endingSoonEnabled &&
      hasValidOffset(other.endingSoonMinutes) &&
      otherEnding > otherStart
    ) {
      otherTimes.push(otherEnding);
    }
    if (otherTimes.length === 0) continue;

    if (start < otherEnd && otherStart < end) {
      return `${meal.label} and ${otherMeal.label} meal breaks cannot overlap.`;
    }

    if (
      reminder.beforeMealEnabled &&
      beforeAt >= otherStart &&
      beforeAt < otherEnd
    ) {
      return `The before-meal reminder cannot fall during ${otherMeal.label.toLowerCase()}.`;
    }

    if (
      other.beforeMealEnabled &&
      otherBefore >= start &&
      otherBefore < end
    ) {
      return `The ${otherMeal.label.toLowerCase()} before-meal reminder cannot fall during ${meal.label.toLowerCase()}.`;
    }

    if (otherTimes.some((time) => currentTimes.includes(time))) {
      return `Reminder stages for ${meal.label.toLowerCase()} and ${otherMeal.label.toLowerCase()} cannot occur at the same time.`;
    }
  }

  return null;
}
