import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  DEFAULT_BEFORE_MEAL_MINUTES,
  DEFAULT_ENDING_SOON_MINUTES,
  DEFAULT_REMINDER_TIMES,
  isValidClockTime,
  MAX_REMINDER_OFFSET_MINUTES,
  MEALS,
  MIN_REMINDER_OFFSET_MINUTES,
} from "../constants/meals";
import { DEFAULT_USER_PREFERENCES } from "../constants/preferences";
import {
  ImportedMenus,
  MealType,
  MessType,
  SavedMenus,
  WeeklyMenu,
} from "../types/menu";
import {
  AppearanceMode,
  UserPreferences,
} from "../types/settings";

const MENU_KEY = "@mess_menu";
const MESS_KEY = "@mess_type";
const PREFERENCES_KEY = "@messmate_preferences";

const APPEARANCE_MODES: AppearanceMode[] = ["system", "light", "dark"];

function isValidReminderOffset(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= MIN_REMINDER_OFFSET_MINUTES &&
    value <= MAX_REMINDER_OFFSET_MINUTES
  );
}

function isMessType(value: unknown): value is MessType {
  return value === "Veg & Non-Veg" || value === "Special";
}

function isWeeklyMenu(value: unknown): value is WeeklyMenu {
  if (typeof value !== "object" || value === null) return false;

  const menu = value as Record<string, unknown>;
  return (
    typeof menu.id === "string" &&
    typeof menu.name === "string" &&
    isMessType(menu.messType) &&
    typeof menu.month === "number" &&
    typeof menu.year === "number" &&
    Array.isArray(menu.days)
  );
}

export async function saveMenus(menus: ImportedMenus) {
  await AsyncStorage.setItem(MENU_KEY, JSON.stringify(menus));
}

export async function getMenus(): Promise<SavedMenus | null> {
  const data = await AsyncStorage.getItem(MENU_KEY);
  if (!data) return null;

  const stored: unknown = JSON.parse(data);
  if (isWeeklyMenu(stored)) {
    return { [stored.messType]: stored };
  }
  if (typeof stored !== "object" || stored === null) {
    throw new Error("The saved menu data is invalid.");
  }

  const collection = stored as Partial<Record<MessType, unknown>>;
  const menus: SavedMenus = {};

  for (const type of ["Veg & Non-Veg", "Special"] as const) {
    const candidate = collection[type];
    if (candidate === undefined) continue;

    if (!isWeeklyMenu(candidate) || candidate.messType !== type) {
      throw new Error(`The saved "${type}" menu data is invalid.`);
    }

    menus[type] = candidate;
  }

  return Object.keys(menus).length ? menus : null;
}

export async function deleteMenu() {
  await AsyncStorage.removeItem(MENU_KEY);
}

export async function saveMessType(type: MessType) {
  await AsyncStorage.setItem(MESS_KEY, type);
}

export async function getMessType(): Promise<MessType | null> {
  const value = await AsyncStorage.getItem(MESS_KEY);

  return isMessType(value) ? value : null;
}

export async function getUserPreferences(): Promise<UserPreferences> {
  const data = await AsyncStorage.getItem(PREFERENCES_KEY);
  if (!data) return DEFAULT_USER_PREFERENCES;

  const parsed: unknown = JSON.parse(data);
  const stored =
    typeof parsed === "object" && parsed !== null
      ? (parsed as Record<string, unknown>)
      : {};
  const savedReminders =
    typeof stored.mealReminders === "object" && stored.mealReminders !== null
      ? (stored.mealReminders as Record<string, unknown>)
      : {};
  const appearance =
    typeof stored.appearance === "string" &&
    APPEARANCE_MODES.includes(stored.appearance as AppearanceMode)
      ? (stored.appearance as AppearanceMode)
      : DEFAULT_USER_PREFERENCES.appearance;
  const readReminder = (mealType: MealType) => {
    const rawSaved = savedReminders[mealType];
    const saved =
      typeof rawSaved === "object" && rawSaved !== null
        ? (rawSaved as Record<string, unknown>)
        : {};
    const fallback = DEFAULT_USER_PREFERENCES.mealReminders[mealType];
    const startCandidate = isValidClockTime(saved.startTime)
      ? saved.startTime
      : fallback.startTime;
    const endCandidate = isValidClockTime(saved.endTime)
      ? saved.endTime
      : fallback.endTime;
    const hasValidWindow = startCandidate < endCandidate;
    const startTime = hasValidWindow ? startCandidate : fallback.startTime;
    const endTime = hasValidWindow ? endCandidate : fallback.endTime;
    const legacyTime = saved.time;
    const reminderTime = isValidClockTime(saved.reminderTime)
      ? saved.reminderTime
      : isValidClockTime(legacyTime)
        ? legacyTime
        : DEFAULT_REMINDER_TIMES[mealType];

    return {
      enabled: typeof saved.enabled === "boolean" ? saved.enabled : false,
      startTime,
      endTime,
      beforeMealEnabled:
        typeof saved.beforeMealEnabled === "boolean"
          ? saved.beforeMealEnabled
          : true,
      mealTimeEnabled:
        typeof saved.mealTimeEnabled === "boolean"
          ? saved.mealTimeEnabled
          : true,
      endingSoonEnabled:
        typeof saved.endingSoonEnabled === "boolean"
          ? saved.endingSoonEnabled
          : true,
      reminderTime,
      beforeMealMinutes: isValidReminderOffset(saved.beforeMealMinutes)
        ? saved.beforeMealMinutes
        : DEFAULT_BEFORE_MEAL_MINUTES,
      endingSoonMinutes: isValidReminderOffset(saved.endingSoonMinutes)
        ? saved.endingSoonMinutes
        : DEFAULT_ENDING_SOON_MINUTES,
    };
  };

  const preferences: UserPreferences = {
    ...DEFAULT_USER_PREFERENCES,
    ...stored,
    displayName:
      typeof stored.displayName === "string" ? stored.displayName : "",
    appearance,
    mealReminders: {
      breakfast: readReminder("breakfast"),
      lunch: readReminder("lunch"),
      snacks: readReminder("snacks"),
      dinner: readReminder("dinner"),
    },
  };

  const needsScheduleMigration = MEALS.some((meal) => {
    const saved = savedReminders[meal.type];
    if (typeof saved !== "object" || saved === null) return true;

    const fields = saved as Record<string, unknown>;
    return (
      !isValidClockTime(fields.startTime) ||
      !isValidClockTime(fields.endTime) ||
      typeof fields.beforeMealEnabled !== "boolean" ||
      typeof fields.mealTimeEnabled !== "boolean" ||
      typeof fields.endingSoonEnabled !== "boolean" ||
      !isValidClockTime(fields.reminderTime) ||
      !isValidReminderOffset(fields.beforeMealMinutes) ||
      !isValidReminderOffset(fields.endingSoonMinutes)
    );
  });

  if (needsScheduleMigration) {
    try {
      await AsyncStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences));
    } catch (error) {
      console.error("Could not persist reminder preference migration:", error);
    }
  }

  return preferences;
}

export async function saveUserPreferences(preferences: UserPreferences) {
  await AsyncStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences));
}

export async function deleteUserPreferences() {
  await AsyncStorage.removeItem(PREFERENCES_KEY);
}
