import { MealType } from "../types/menu";

export interface MealConfig {
  type: MealType;
  label: string;
  time: string;
  reminderTime: string;
  startTime: string;
  endTime: string;
}

export const DEFAULT_REMINDER_TIMES: Record<MealType, string> = {
  breakfast: "07:30",
  lunch: "12:30",
  snacks: "16:30",
  dinner: "19:30",
};

export const MEALS: MealConfig[] = [
  {
    type: "breakfast",
    label: "Breakfast",
    time: "7:30 AM",
    reminderTime: DEFAULT_REMINDER_TIMES.breakfast,
    startTime: "07:00",
    endTime: "10:00",
  },
  {
    type: "lunch",
    label: "Lunch",
    time: "12:30 PM",
    reminderTime: DEFAULT_REMINDER_TIMES.lunch,
    startTime: "12:00",
    endTime: "14:00",
  },
  {
    type: "snacks",
    label: "Snacks",
    time: "4:30 PM",
    reminderTime: DEFAULT_REMINDER_TIMES.snacks,
    startTime: "16:00",
    endTime: "18:00",
  },
  {
    type: "dinner",
    label: "Dinner",
    time: "7:30 PM",
    reminderTime: DEFAULT_REMINDER_TIMES.dinner,
    startTime: "19:00",
    endTime: "22:00",
  },
];

export function isReminderTimeInMealWindow(
  mealType: MealType,
  time: string,
): boolean {
  const meal = MEALS.find(({ type }) => type === mealType);
  return Boolean(
    meal &&
      /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time) &&
      time >= meal.startTime &&
      time < meal.endTime,
  );
}
