import { MealType } from "./menu";

export type AppearanceMode = "system" | "light" | "dark";

export interface MealReminderPreference {
  enabled: boolean;
  startTime: string;
  endTime: string;
  beforeMealEnabled: boolean;
  mealTimeEnabled: boolean;
  endingSoonEnabled: boolean;
  reminderTime: string;
  beforeMealMinutes: number;
  endingSoonMinutes: number;
}

export interface UserPreferences {
  displayName: string;
  appearance: AppearanceMode;
  mealReminders: Record<MealType, MealReminderPreference>;
}
