import {
  DEFAULT_BEFORE_MEAL_MINUTES,
  DEFAULT_ENDING_SOON_MINUTES,
  DEFAULT_REMINDER_TIMES,
  MEALS,
} from "./meals";
import { UserPreferences } from "../types/settings";

const defaultMealReminder = (type: keyof typeof DEFAULT_REMINDER_TIMES) => {
  const meal = MEALS.find((candidate) => candidate.type === type);

  if (!meal) throw new Error(`Missing default settings for ${type}.`);

  return {
    enabled: false,
    startTime: meal.startTime,
    endTime: meal.endTime,
    beforeMealEnabled: true,
    mealTimeEnabled: true,
    endingSoonEnabled: true,
    reminderTime: DEFAULT_REMINDER_TIMES[type],
    beforeMealMinutes: DEFAULT_BEFORE_MEAL_MINUTES,
    endingSoonMinutes: DEFAULT_ENDING_SOON_MINUTES,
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
