import {
  DEFAULT_REMINDER_TIMES,
  MEALS,
} from "./meals";
import { MealReminderPreference, UserPreferences } from "../types/settings";

const defaultMealReminder = (
  type: keyof typeof DEFAULT_REMINDER_TIMES,
): MealReminderPreference => {
  const meal = MEALS.find((candidate) => candidate.type === type);

  if (!meal) throw new Error(`Missing default settings for ${type}.`);

  return {
    startTime: meal.startTime,
    endTime: meal.endTime,
    notificationChoice: "before",
    reminderTime: DEFAULT_REMINDER_TIMES[type],
  };
};

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  displayName: "",
  appearance: "system",
  mealReminders: {
    breakfast: defaultMealReminder("breakfast"),
    lunch: defaultMealReminder("lunch"),
    snacks: defaultMealReminder("snacks"),
    dinner: defaultMealReminder("dinner"),
  },
};
