import { MealType } from "./menu";

export type AppearanceMode = "system" | "light" | "dark";

export interface MealReminderPreference {
  enabled: boolean;
  time: string;
}

export interface UserPreferences {
  displayName: string;
  appearance: AppearanceMode;
  mealReminders: Record<MealType, MealReminderPreference>;
}
