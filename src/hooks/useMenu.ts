import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { reconcileMealNotifications } from "../services/notifications";
import { getMessType, getMenus, saveMessType } from "../services/storage";
import { MessType, SavedMenus } from "../types/menu";

export function useMenu() {
  const [menus, setMenus] = useState<SavedMenus | null>(null);
  const [messType, setMessType] = useState<MessType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refreshMenu = useCallback(async () => {
    try {
      const [savedType, savedMenus] = await Promise.all([
        getMessType(),
        getMenus(),
      ]);
      const availableType =
        savedMenus?.["Veg & Non-Veg"] !== undefined
          ? "Veg & Non-Veg"
          : savedMenus?.Special
            ? "Special"
            : null;
      setMessType(savedType ?? availableType);
      setMenus(savedMenus);
      setError("");
    } catch (error) {
      console.error("Failed to load menu:", error);
      setMenus(null);
      setError("The saved menu could not be loaded from this device.");
    } finally {
      setLoading(false);
    }
  }, []);

  const selectMessType = useCallback(async (type: MessType) => {
    await saveMessType(type);
    setMessType(type);
    await reconcileMealNotifications();
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refreshMenu();
    }, [refreshMenu]),
  );

  return {
    menus,
    messType,
    loading,
    error,
    refreshMenu,
    selectMessType,
  };
}
