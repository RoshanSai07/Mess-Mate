import { MealType } from "./menu";

export type AppearanceMode = "system" | "light" | "dark";
export type MealNotificationChoice = "before" | "custom" | "off";

export interface MealReminderPreference {
  startTime: string;
  endTime: string;
  notificationChoice: MealNotificationChoice;
  reminderTime: string;
}

export interface UserPreferences {
  displayName: string;
  appearance: AppearanceMode;
  mealReminders: Record<MealType, MealReminderPreference>;
}
