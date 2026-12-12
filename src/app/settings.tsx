import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AppHeader from "../components/AppHeader";
import ConfirmDialog from "../components/ConfirmDialog";
import FeedbackNotice, { NoticeKind } from "../components/FeedbackNotice";
import MessTypeSelector from "../components/MessTypeSelector";
import PrimaryButton from "../components/PrimaryButton";
import SettingsSection from "../components/SettingsSection";
import { isReminderTimeInMealWindow, MEALS } from "../constants/meals";
import { RADIUS, SPACING } from "../constants/theme";
import { FONT } from "../constants/typography";
import { useTheme } from "../hooks/useTheme";
import { importMenuFromExcel } from "../services/importMenu";
import {
  reconcileMealNotifications,
  requestMealReminderPermissions,
} from "../services/notifications";
import {
  deleteMenu,
  getMenus,
  getMessType,
  saveMessType,
} from "../services/storage";
import { MealType, MessType, SavedMenus } from "../types/menu";
import { AppearanceMode } from "../types/settings";

const APPEARANCE_OPTIONS: { value: AppearanceMode; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

export default function SettingsScreen() {
  const { colors, preferences, updatePreferences } = useTheme();
  const [messType, setMessType] = useState<MessType | null>(null);
  const [savedMenus, setSavedMenus] = useState<SavedMenus | null>(null);
  const [nameDraft, setNameDraft] = useState(preferences.displayName);
  const [timeDrafts, setTimeDrafts] = useState<Record<MealType, string>>({
    breakfast: preferences.mealReminders.breakfast.time,
    lunch: preferences.mealReminders.lunch.time,
    snacks: preferences.mealReminders.snacks.time,
    dinner: preferences.mealReminders.dinner.time,
  });
  const [confirmReplace, setConfirmReplace] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [importing, setImporting] = useState(false);
  const [notice, setNotice] = useState<{
    message: string;
    kind: NoticeKind;
  } | null>(null);

  useEffect(() => {
    let active = true;

    Promise.all([getMessType(), getMenus()])
      .then(([savedType, menus]) => {
        if (!active) return;
        const availableType =
          menus?.["Veg & Non-Veg"] !== undefined
            ? "Veg & Non-Veg"
            : menus?.Special
              ? "Special"
              : null;
        setMessType(savedType ?? availableType);
        setSavedMenus(menus);
      })
      .catch((error) => {
        console.error("Could not load mess type:", error);
        if (active) {
          setNotice({
            message: "Your saved preferences could not be loaded.",
            kind: "error",
          });
        }
      });

    return () => {
      active = false;
    };
  }, []);

  async function saveName() {
    try {
      await updatePreferences({ displayName: nameDraft.trim() });
      setNotice({ message: "Profile saved on this device.", kind: "success" });
    } catch (error) {
      console.error("Could not save profile:", error);
      setNotice({
        message: "Your profile could not be saved. Please try again.",
        kind: "error",
      });
    }
  }

  async function selectMess(type: MessType) {
    try {
      await saveMessType(type);
      setMessType(type);
      await reconcileMealNotifications();
      setNotice({
        message: savedMenus?.[type]
          ? `${type} selected. Its saved menu will show on Home.`
          : `No ${type} menu is saved yet. Import a workbook with both sheets once.`,
        kind: savedMenus?.[type] ? "success" : "info",
      });
    } catch (error) {
      console.error("Could not save mess type:", error);
      setNotice({
        message:
          "Your mess selection was saved, but meal reminders could not be updated.",
        kind: "error",
      });
    }
  }

  async function selectAppearance(appearance: AppearanceMode) {
    try {
      await updatePreferences({ appearance });
      setNotice({
        message: `${appearance === "system" ? "System" : appearance} appearance selected.`,
        kind: "success",
      });
    } catch (error) {
      console.error("Could not save appearance preference:", error);
      setNotice({
        message: "Your appearance preference could not be saved.",
        kind: "error",
      });
    }
  }

  async function toggleReminder(type: MealType, enabled: boolean) {
    try {
      if (enabled) {
        if (!messType || !savedMenus?.[messType]) {
          setNotice({
            message:
              "Import a menu for the selected mess before enabling reminders.",
            kind: "info",
          });
          return;
        }

        const permission = await requestMealReminderPermissions();
        if (!permission.granted) {
          const message =
            permission.reason === "notifications"
              ? "Allow notifications in device settings, then enable this reminder again."
              : permission.reason === "exact-alarm"
                ? "Allow Alarms & reminders access in device settings for on-time reminders, then try again."
                : "Local meal notifications are only available in the Android and iOS app.";
          setNotice({ message, kind: "error" });
          if (permission.reason !== "unsupported") {
            Alert.alert("Notifications are not enabled", message, [
              { text: "Not now", style: "cancel" },
              {
                text: "Open Settings",
                onPress: () => {
                  void Linking.openSettings().catch((error) => {
                    console.error(
                      "Could not open notification settings:",
                      error,
                    );
                    setNotice({
                      message:
                        "Open your device settings and allow notifications and Alarms & reminders for MessMate.",
                      kind: "error",
                    });
                  });
                },
              },
            ]);
          }
          return;
        }
      }

      await updatePreferences((current) => ({
        ...current,
        mealReminders: {
          ...current.mealReminders,
          [type]: { ...current.mealReminders[type], enabled },
        },
      }));
      await reconcileMealNotifications();
      setNotice({
        message: `${MEALS.find((meal) => meal.type === type)?.label ?? "Meal"} reminder ${enabled ? "enabled" : "disabled"}.`,
        kind: "success",
      });
    } catch (error) {
      console.error("Could not save reminder preference:", error);
      setNotice({
        message:
          "Your reminder preference was saved, but the notification schedule could not be updated.",
        kind: "error",
      });
    }
  }

  async function saveReminderTime(type: MealType) {
    const time = timeDrafts[type];
    if (!isReminderTimeInMealWindow(type, time)) {
      const meal = MEALS.find((candidate) => candidate.type === type);
      setTimeDrafts((current) => ({
        ...current,
        [type]: preferences.mealReminders[type].time,
      }));
      setNotice({
        message: `Choose a time between ${meal?.startTime ?? "the meal start"} and ${meal?.endTime ?? "the meal end"} (end time is excluded).`,
        kind: "error",
      });
      return;
    }

    try {
      await updatePreferences((current) => ({
        ...current,
        mealReminders: {
          ...current.mealReminders,
          [type]: { ...current.mealReminders[type], time },
        },
      }));
      await reconcileMealNotifications();
      setNotice({ message: "Reminder time saved.", kind: "success" });
    } catch (error) {
      console.error("Could not save reminder time:", error);
      setNotice({
        message:
          "The reminder time was saved, but notifications could not be rescheduled.",
        kind: "error",
      });
    }
  }

  async function replaceMenu() {
    if (!messType) {
      setNotice({
        message: "Choose the mess menu to show before importing the workbook.",
        kind: "error",
      });
      setConfirmReplace(false);
      return;
    }

    setImporting(true);
    setNotice(null);
    try {
      const importedMenus = await importMenuFromExcel();
      if (importedMenus) {
        setSavedMenus(importedMenus);
        try {
          await reconcileMealNotifications();
          setNotice({
            message: `Both menus are saved offline. ${messType} remains selected.`,
            kind: "success",
          });
        } catch (error) {
          console.error(
            "Could not update reminders after menu replacement:",
            error,
          );
          setNotice({
            message:
              "Both menus were saved, but meal reminders could not be updated.",
            kind: "error",
          });
        }
      }
    } catch (error) {
      console.error("Menu replacement failed:", error);
      setNotice({
        message:
          error instanceof Error
            ? error.message
            : "The workbook could not be imported. Your saved menus are unchanged.",
        kind: "error",
      });
    } finally {
      setImporting(false);
      setConfirmReplace(false);
    }
  }

  async function resetMenu() {
    try {
      await deleteMenu();
      setConfirmDelete(false);
      try {
        await reconcileMealNotifications();
      } catch (error) {
        console.error("Could not cancel reminders after menu deletion:", error);
        setNotice({
          message:
            "The menu was deleted, but some meal reminders could not be cancelled.",
          kind: "error",
        });
        return;
      }
      router.back();
    } catch (error) {
      console.error("Could not delete saved menu:", error);
      setNotice({
        message: "The saved menu could not be deleted. Please try again.",
        kind: "error",
      });
      setConfirmDelete(false);
    }
  }

  return (
    <SafeAreaView
      edges={["top", "bottom"]}
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      <FeedbackNotice
        message={notice?.message ?? null}
        kind={notice?.kind}
        onDismiss={() => setNotice(null)}
      />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <AppHeader variant="page" onBackPress={() => router.back()} />
        <Text style={[styles.heading, { color: colors.text }]}>Settings</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Your preferences, saved privately on this device.
        </Text>

        <SettingsSection title="PROFILE">
          <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
            DISPLAY NAME · OPTIONAL
          </Text>
          <TextInput
            accessibilityLabel="Display name"
            autoCapitalize="words"
            maxLength={40}
            onBlur={() => void saveName()}
            onChangeText={setNameDraft}
            onSubmitEditing={() => void saveName()}
            placeholder="What should we call you?"
            placeholderTextColor={colors.textMuted}
            returnKeyType="done"
            style={[
              styles.textInput,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
            value={nameDraft}
          />
        </SettingsSection>

        <SettingsSection
          title="MESS PREFERENCE"
          description="Changing this does not alter the menu already saved."
        >
          <MessTypeSelector selected={messType} onSelect={selectMess} />
        </SettingsSection>

        <SettingsSection
          title="APPEARANCE"
          description="System Default follows your device setting."
        >
          <View style={styles.appearanceRow}>
            {APPEARANCE_OPTIONS.map((option) => {
              const selected = preferences.appearance === option.value;

              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={() => void selectAppearance(option.value)}
                  style={[
                    styles.appearanceOption,
                    {
                      backgroundColor: selected
                        ? colors.accentSoft
                        : colors.surface,
                      borderColor: selected ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.appearanceText,
                      { color: selected ? colors.text : colors.textSecondary },
                    ]}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </SettingsSection>

        <SettingsSection
          title="MEAL REMINDERS"
          description="Reminders are scheduled only on available menu days and expire when each meal ends."
        >
          <View style={styles.reminderList}>
            {MEALS.map((meal) => {
              const reminder = preferences.mealReminders[meal.type];

              return (
                <View
                  key={meal.type}
                  style={[
                    styles.reminderCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View style={styles.reminderTop}>
                    <View style={styles.reminderInfo}>
                      <Text style={[styles.mealName, { color: colors.text }]}>
                        {meal.label}
                      </Text>
                      <Text
                        style={[styles.mealTime, { color: colors.textMuted }]}
                      >
                        Daily window · {meal.startTime}–{meal.endTime}
                      </Text>
                    </View>
                    <Switch
                      accessibilityLabel={`${meal.label} reminder`}
                      value={reminder.enabled}
                      onValueChange={(enabled) =>
                        void toggleReminder(meal.type, enabled)
                      }
                      thumbColor={
                        reminder.enabled ? colors.accent : colors.surfaceRaised
                      }
                      trackColor={{
                        false: colors.border,
                        true: colors.accentSoft,
                      }}
                    />
                  </View>
                  <View style={styles.timeRow}>
                    <Text
                      style={[styles.fieldLabel, { color: colors.textMuted }]}
                    >
                      REMIND ME AT
                    </Text>
                    <TextInput
                      accessibilityLabel={`${meal.label} reminder time`}
                      keyboardType="numbers-and-punctuation"
                      maxLength={5}
                      onBlur={() => void saveReminderTime(meal.type)}
                      onChangeText={(time) =>
                        setTimeDrafts((current) => ({
                          ...current,
                          [meal.type]: time,
                        }))
                      }
                      placeholder="HH:MM"
                      placeholderTextColor={colors.textMuted}
                      style={[
                        styles.timeInput,
                        {
                          backgroundColor: colors.surfaceRaised,
                          color: colors.text,
                        },
                      ]}
                      value={timeDrafts[meal.type]}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        </SettingsSection>

        <SettingsSection title="MONTHLY MENU">
          <PrimaryButton
            label={importing ? "Importing menus…" : "Replace both menus"}
            onPress={() => setConfirmReplace(true)}
            loading={importing}
          />
          <Text style={[styles.localNote, { color: colors.textMuted }]}>
            Both sheets are saved together. A failed import keeps your current
            menus.
          </Text>
        </SettingsSection>

        <SettingsSection title="APP INFORMATION">
          <View
            style={[
              styles.infoCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.infoTitle, { color: colors.text }]}>
              MessMate
            </Text>
            <Text style={[styles.infoDescription, { color: colors.textMuted }]}>
              Your personal monthly mess menu. All menu data stays on this
              device.
            </Text>
          </View>
        </SettingsSection>

        <SettingsSection title="RESET">
          <Pressable
            accessibilityRole="button"
            onPress={() => setConfirmDelete(true)}
            style={({ pressed }) => [
              styles.deleteButton,
              {
                backgroundColor: colors.dangerSoft,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <Text style={[styles.deleteText, { color: colors.danger }]}>
              Delete saved menu
            </Text>
          </Pressable>
        </SettingsSection>
      </ScrollView>

      <ConfirmDialog
        visible={confirmReplace}
        title="Replace both menus?"
        message="Your current menus remain available unless both worksheets import successfully."
        confirmLabel={importing ? "Importing…" : "Choose Excel file"}
        busy={importing}
        onConfirm={() => void replaceMenu()}
        onCancel={() => setConfirmReplace(false)}
      />
      <ConfirmDialog
        visible={confirmDelete}
        title="Delete the saved menu?"
        message="This removes both offline menus from this device. Your profile and preferences will remain."
        confirmLabel="Delete menus"
        destructive
        onConfirm={() => void resetMenu()}
        onCancel={() => setConfirmDelete(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.md,
    paddingBottom: 42,
    maxWidth: 680,
    width: "100%",
    alignSelf: "center",
  },
  heading: {
    fontFamily: FONT.headingHeavy,
    fontSize: 30,
    marginTop: 2,
  },
  subtitle: {
    fontFamily: FONT.body,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 6,
  },
  fieldLabel: {
    fontFamily: FONT.bold,
    fontSize: 10,
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  textInput: {
    minHeight: 50,
    borderWidth: 1,
    borderRadius: 5,
    paddingHorizontal: 14,
    fontFamily: FONT.body,
    fontSize: 14,
  },
  appearanceRow: {
    flexDirection: "row",
    gap: 8,
  },
  appearanceOption: {
    flex: 1,
    minHeight: 46,
    borderWidth: 1,
    borderRadius: 5,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  appearanceText: {
    fontFamily: FONT.semibold,
    fontSize: 13,
  },
  reminderList: {
    gap: 10,
  },
  reminderCard: {
    borderWidth: 1,
    borderRadius: 5,
    padding: SPACING.lg,
  },
  reminderTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: SPACING.md,
  },
  reminderInfo: {
    flex: 1,
  },
  mealName: {
    fontFamily: FONT.semibold,
    fontSize: 15,
  },
  mealTime: {
    fontFamily: FONT.body,
    fontSize: 12,
    marginTop: 3,
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: SPACING.md,
  },
  timeInput: {
    width: 82,
    height: 36,
    borderRadius: RADIUS.sm,
    textAlign: "center",
    fontFamily: FONT.medium,
    fontSize: 13,
    padding: 0,
  },
  localNote: {
    fontFamily: FONT.body,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 10,
  },
  infoCard: {
    borderWidth: 1,
    borderRadius: 7,
    padding: SPACING.lg,
  },
  infoTitle: {
    fontFamily: FONT.heading,
    fontSize: 17,
  },
  infoDescription: {
    fontFamily: FONT.body,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 6,
  },
  deleteButton: {
    minHeight: 50,
    borderRadius: RADIUS.sm,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: SPACING.lg,
  },
  deleteText: {
    fontFamily: FONT.semibold,
    fontSize: 14,
  },
});
