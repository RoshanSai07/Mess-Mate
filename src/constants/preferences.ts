import { DEFAULT_REMINDER_TIMES } from "./meals";
import { UserPreferences } from "../types/settings";

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  displayName: "",
  appearance: "system",
  mealReminders: {
    breakfast: { enabled: false, time: DEFAULT_REMINDER_TIMES.breakfast },
    lunch: { enabled: false, time: DEFAULT_REMINDER_TIMES.lunch },
    snacks: { enabled: false, time: DEFAULT_REMINDER_TIMES.snacks },
    dinner: { enabled: false, time: DEFAULT_REMINDER_TIMES.dinner },
  },
};
