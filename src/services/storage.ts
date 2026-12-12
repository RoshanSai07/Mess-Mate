import AsyncStorage from "@react-native-async-storage/async-storage";
import { isReminderTimeInMealWindow } from "../constants/meals";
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

  const stored = JSON.parse(data) as Partial<UserPreferences>;
  const appearance =
    stored.appearance && APPEARANCE_MODES.includes(stored.appearance)
      ? stored.appearance
      : DEFAULT_USER_PREFERENCES.appearance;
  const readReminder = (mealType: MealType) => {
    const saved = stored.mealReminders?.[mealType];
    const fallback = DEFAULT_USER_PREFERENCES.mealReminders[mealType];

    return {
      enabled:
        typeof saved?.enabled === "boolean" ? saved.enabled : fallback.enabled,
      time:
        typeof saved?.time === "string" &&
        isReminderTimeInMealWindow(mealType, saved.time)
          ? saved.time
          : fallback.time,
    };
  };

  return {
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
}

export async function saveUserPreferences(preferences: UserPreferences) {
  await AsyncStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences));
}

export async function deleteUserPreferences() {
  await AsyncStorage.removeItem(PREFERENCES_KEY);
}
