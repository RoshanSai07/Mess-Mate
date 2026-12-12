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

export const BEFORE_MEAL_REMINDER_MINUTES = 15;

export const MEALS: MealConfig[] = [
  {
    type: "breakfast",
    label: "Breakfast",
    startTime: "07:30",
    endTime: "09:00",
  },
  {
    type: "lunch",
    label: "Lunch",
    startTime: "12:30",
    endTime: "14:00",
  },
  {
    type: "snacks",
    label: "Snacks",
    startTime: "16:45",
    endTime: "18:30",
  },
  {
    type: "dinner",
    label: "Dinner",
    startTime: "19:30",
    endTime: "21:00",
  },
];

export function isValidClockTime(time: unknown): time is string {
  return typeof time === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time);
}

function toMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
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
    (reminder.notificationChoice === "custom" &&
      !isValidClockTime(reminder.reminderTime))
  ) {
    return "Choose valid meal and notification times.";
  }

  const start = toMinutes(reminder.startTime);
  const end = toMinutes(reminder.endTime);

  if (start >= end) {
    return "The meal start time must be earlier than its end time.";
  }

  for (const otherMeal of MEALS) {
    if (otherMeal.type === mealType) continue;

    const other = schedules[otherMeal.type];
    if (
      !other ||
      !isValidClockTime(other.startTime) ||
      !isValidClockTime(other.endTime)
    ) {
      continue;
    }

    const otherStart = toMinutes(other.startTime);
    const otherEnd = toMinutes(other.endTime);
    if (otherStart >= otherEnd) continue;

    if (start < otherEnd && otherStart < end) {
      return `${meal.label} and ${otherMeal.label} meal breaks cannot overlap.`;
    }
  }

  return null;
}
