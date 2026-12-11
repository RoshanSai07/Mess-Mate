import {
  createContext,
  ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useColorScheme } from "react-native";
import { DARK_COLORS, LIGHT_COLORS, ThemeColors } from "../constants/colors";
import { DEFAULT_USER_PREFERENCES } from "../constants/preferences";
import { getUserPreferences, saveUserPreferences } from "../services/storage";
import { UserPreferences } from "../types/settings";

interface ThemeContextValue {
  colors: ThemeColors;
  colorMode: "light" | "dark";
  preferences: UserPreferences;
  preferencesLoaded: boolean;
  updatePreferences: (
    update:
      | Partial<UserPreferences>
      | ((current: UserPreferences) => UserPreferences),
  ) => Promise<void>;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);

interface Props {
  children: ReactNode;
}

export default function ThemeProvider({ children }: Props) {
  const systemMode = useColorScheme();
  const [preferences, setPreferences] = useState(DEFAULT_USER_PREFERENCES);
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);
  const preferencesRef = useRef(preferences);

  useEffect(() => {
    let active = true;

    getUserPreferences()
      .then((storedPreferences) => {
        if (!active) return;
        preferencesRef.current = storedPreferences;
        setPreferences(storedPreferences);
      })
      .catch((error) => {
        console.error("Could not load saved preferences:", error);
      })
      .finally(() => {
        if (active) setPreferencesLoaded(true);
      });

    return () => {
      active = false;
    };
  }, []);

  const updatePreferences = useCallback(
    async (
      update:
        | Partial<UserPreferences>
        | ((current: UserPreferences) => UserPreferences),
    ) => {
      const current = preferencesRef.current;
      const next =
        typeof update === "function"
          ? update(current)
          : {
              ...current,
              ...update,
              mealReminders: {
                ...current.mealReminders,
                ...update.mealReminders,
              },
            };

      await saveUserPreferences(next);
      preferencesRef.current = next;
      setPreferences(next);
    },
    [],
  );

  const colorMode: "light" | "dark" =
    preferences.appearance === "system"
      ? systemMode === "dark"
        ? "dark"
        : "light"
      : preferences.appearance;
  const colors = colorMode === "dark" ? DARK_COLORS : LIGHT_COLORS;

  const value = useMemo(
    () => ({
      colors,
      colorMode,
      preferences,
      preferencesLoaded,
      updatePreferences,
    }),
    [colors, colorMode, preferences, preferencesLoaded, updatePreferences],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}
