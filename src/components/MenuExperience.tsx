import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { MEALS } from "../constants/meals";
import { RADIUS, SPACING } from "../constants/theme";
import { FONT } from "../constants/typography";
import { useTheme } from "../hooks/useTheme";
import { MealType, MessType, SavedMenus } from "../types/menu";

import AppHeader from "./AppHeader";
import DateSelector from "./DateSelector";
import EmptyState from "./EmptyState";
import FeedbackNotice, { NoticeKind } from "./FeedbackNotice";
import MealSection from "./MealSection";
import PrimaryButton from "./PrimaryButton";

interface Props {
  menus: SavedMenus;
  messType: MessType;
  displayName: string;
  onSettingsPress: () => void;
  onMessTypeChange: (type: MessType) => void;
  initialDate?: string;
  onReplaceMenu?: () => void;
  notice?: { message: string; kind: NoticeKind } | null;
  onDismissNotice?: () => void;
}

type MealPreview = {
  type: MealType;
  label: string;
  status: "Upcoming" | "Ongoing";
  remainingMs: number;
  items: string[];
  isTomorrow: boolean;
};

function getLocalDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function getDateAtTime(dateKey: string, time: string): Date {
  const [year, month, day] = dateKey.split("-").map(Number);
  const [hours, minutes] = time.split(":").map(Number);

  return new Date(year, month - 1, day, hours, minutes, 0, 0);
}

function getMealItems(
  menu: SavedMenus[keyof SavedMenus] | null,
  dateKey: string,
  mealType: MealType,
): string[] {
  const day = menu?.days.find((entry) => entry.date === dateKey);
  const meal = day?.meals.find((entry) => entry.type === mealType);

  return meal?.items ?? [];
}

function getNextMeal(
  menu: SavedMenus[keyof SavedMenus] | null,
  reminders: ReturnType<typeof useTheme>["preferences"]["mealReminders"],
  now: Date,
): MealPreview | null {
  const todayKey = getLocalDateKey(now);

  // Check whether a meal is currently ongoing.
  for (const meal of MEALS) {
    const schedule = reminders[meal.type];

    const start = getDateAtTime(todayKey, schedule.startTime);
    const end = getDateAtTime(todayKey, schedule.endTime);

    if (now >= start && now < end) {
      return {
        type: meal.type,
        label: meal.label,
        status: "Ongoing",
        remainingMs: end.getTime() - now.getTime(),
        items: getMealItems(menu, todayKey, meal.type),
        isTomorrow: false,
      };
    }
  }

  // Find the next meal that has not started today.
  for (const meal of MEALS) {
    const schedule = reminders[meal.type];
    const start = getDateAtTime(todayKey, schedule.startTime);

    if (now < start) {
      return {
        type: meal.type,
        label: meal.label,
        status: "Upcoming",
        remainingMs: start.getTime() - now.getTime(),
        items: getMealItems(menu, todayKey, meal.type),
        isTomorrow: false,
      };
    }
  }

  // All meals are over. Move to tomorrow's breakfast.
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const tomorrowKey = getLocalDateKey(tomorrow);
  const breakfast = MEALS.find((meal) => meal.type === "breakfast");

  if (!breakfast) return null;

  const breakfastStart = getDateAtTime(
    tomorrowKey,
    reminders.breakfast.startTime,
  );

  return {
    type: breakfast.type,
    label: breakfast.label,
    status: "Upcoming",
    remainingMs: breakfastStart.getTime() - now.getTime(),
    items: getMealItems(menu, tomorrowKey, breakfast.type),
    isTomorrow: true,
  };
}

function formatCountdown(milliseconds: number): string {
  const totalMinutes = Math.max(0, Math.floor(milliseconds / 60000));

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours > 0 && minutes > 0) {
    return `${hours} hr ${minutes} min`;
  }

  if (hours > 0) {
    return `${hours} hr`;
  }

  if (minutes > 0) {
    return `${minutes} min`;
  }

  return "Less than a minute";
}

export default function MenuExperience({
  menus,
  messType,
  displayName,
  onSettingsPress,
  onMessTypeChange,
  initialDate,
  onReplaceMenu,
  notice,
  onDismissNotice,
}: Props) {
  const { colors, preferences } = useTheme();

  const menu = menus[messType] ?? null;

  const [selectedDate, setSelectedDate] = useState<string | null>(
    initialDate ?? null,
  );

  const [now, setNow] = useState(() => new Date());

  const [scrollToTodayKey, setScrollToTodayKey] = useState(0);

  // Keep the countdown and meal status updated.
  useEffect(() => {
    const interval = setInterval(() => {
      setNow(new Date());
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const todayDate = getLocalDateKey(now);

  const selectedDay =
    menu?.days.find((day) => day.date === selectedDate) ??
    menu?.days.find((day) => day.date === todayDate) ??
    menu?.days[0] ??
    null;

  const date = selectedDay ? new Date(`${selectedDay.date}T12:00:00`) : now;

  const isToday = selectedDay?.date === todayDate;

  // Independent of the date selected in the calendar.
  const nextMeal = menu
    ? getNextMeal(menu, preferences.mealReminders, now)
    : null;

  return (
    <SafeAreaView
      edges={["top", "bottom"]}
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      {notice && onDismissNotice ? (
        <FeedbackNotice
          message={notice.message}
          kind={notice.kind}
          onDismiss={onDismissNotice}
        />
      ) : null}

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <AppHeader
          displayName={displayName}
          onSettingsPress={onSettingsPress}
        />

        {menu ? (
          menu.days.length ? (
            <>
              {/* Current menu heading */}
              <View
                style={[
                  styles.monthCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View
                  style={[styles.monthRule, { backgroundColor: colors.accent }]}
                />

                <View style={styles.monthInfo}>
                  {/* <Text
                    style={[styles.monthLabel, { color: colors.textMuted }]}
                  >
                    CURRENT MENU
                  </Text> */}

                  <Text style={[styles.monthName, { color: colors.text }]}>
                    {menu.name}
                  </Text>
                </View>

                <View
                  style={[
                    styles.typeBadge,
                    { backgroundColor: colors.accentSoft },
                  ]}
                >
                  <Text style={[styles.typeText, { color: colors.text }]}>
                    {messType}
                  </Text>
                </View>
              </View>

              {/* Next meal preview */}
              {nextMeal ? (
                <View
                  style={[
                    styles.nextMealCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor:
                        nextMeal.status === "Ongoing"
                          ? colors.success
                          : colors.border,
                    },
                  ]}
                >
                  <View style={styles.nextMealHeader}>
                    <View style={styles.nextMealTitleRow}>
                      <Text
                        style={[styles.nextMealLabel, { color: colors.text }]}
                      >
                        {nextMeal.label}
                      </Text>

                      <View
                        style={[
                          styles.statusBadge,
                          {
                            backgroundColor:
                              nextMeal.status === "Ongoing"
                                ? colors.success
                                : colors.accentSoft,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusText,
                            {
                              color:
                                nextMeal.status === "Ongoing"
                                  ? "#FFFFFF"
                                  : colors.text,
                            },
                          ]}
                        >
                          {nextMeal.status.toUpperCase()}
                        </Text>
                      </View>

                      {nextMeal.isTomorrow ? (
                        <View
                          style={[
                            styles.tomorrowBadge,
                            { borderColor: colors.border },
                          ]}
                        >
                          <Text
                            style={[
                              styles.tomorrowText,
                              { color: colors.textMuted },
                            ]}
                          >
                            TOMORROW
                          </Text>
                        </View>
                      ) : null}
                    </View>

                    <View style={styles.countdownContainer}>
                      <Text
                        style={[styles.countdown, { color: colors.accent }]}
                      >
                        {formatCountdown(nextMeal.remainingMs)}
                      </Text>

                      <Text
                        style={[
                          styles.countdownCaption,
                          { color: colors.textMuted },
                        ]}
                      >
                        {nextMeal.status === "Ongoing"
                          ? "remaining"
                          : "until it starts"}
                      </Text>
                    </View>
                  </View>

                  <View
                    style={[
                      styles.previewDivider,
                      { backgroundColor: colors.border },
                    ]}
                  />

                  {nextMeal.items.length > 0 ? (
                    <View style={styles.foodItems}>
                      {nextMeal.items.map((item, index) => (
                        <Text
                          key={`${nextMeal.type}-${index}-${item}`}
                          style={[
                            styles.foodItem,
                            { color: colors.textSecondary },
                          ]}
                        >
                          {item}
                          {index < nextMeal.items.length - 1 ? "  ·  " : ""}
                        </Text>
                      ))}
                    </View>
                  ) : (
                    <Text
                      style={[styles.noMenuText, { color: colors.textMuted }]}
                    >
                      {nextMeal.isTomorrow
                        ? "Tomorrow's breakfast menu is not available."
                        : "Menu details are not available for this meal."}
                    </Text>
                  )}
                </View>
              ) : null}

              {/* Date heading */}
              <View style={styles.dateHeader}>
                <View>
                  <Text
                    style={[styles.sectionLabel, { color: colors.textMuted }]}
                  >
                    AVAILABLE DAYS
                  </Text>

                  <Text style={[styles.dateTitle, { color: colors.text }]}>
                    {date.toLocaleDateString("en-IN", {
                      weekday: "long",
                    })}
                  </Text>
                </View>

                <View style={styles.dateActions}>
                  {!isToday &&
                  menu.days.some((day) => day.date === todayDate) ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Return to today's menu"
                      onPress={() => {
                        setSelectedDate(todayDate);
                        setScrollToTodayKey((key) => key + 1);
                      }}
                      style={({ pressed }) => [
                        styles.todayButton,
                        {
                          backgroundColor: colors.accentSoft,
                          opacity: pressed ? 0.65 : 1,
                        },
                      ]}
                    >
                      <Text
                        style={[styles.todayButtonText, { color: colors.text }]}
                      >
                        ↺ Today
                      </Text>
                    </Pressable>
                  ) : null}

                  <Text
                    style={[styles.dateValue, { color: colors.textSecondary }]}
                  >
                    {date.toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </Text>
                </View>
              </View>

              {/* Date selector */}
              <DateSelector
                days={menu.days}
                selectedDate={selectedDay?.date ?? ""}
                todayDate={todayDate}
                onSelect={setSelectedDate}
                scrollToTodayKey={scrollToTodayKey}
              />

              {/* Selected day's meals */}
              {selectedDay ? (
                <View style={styles.meals}>
                  <View style={styles.mealHeading}>
                    <Text
                      style={[styles.sectionLabel, { color: colors.textMuted }]}
                    >
                      {isToday ? "TODAY'S TABLE" : "MENU FOR THIS DAY"}
                    </Text>

                    {isToday ? (
                      <View
                        style={[
                          styles.todayBadge,
                          { backgroundColor: colors.accentSoft },
                        ]}
                      >
                        <Text
                          style={[styles.todayText, { color: colors.text }]}
                        >
                          TODAY
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  <MealSection meals={selectedDay.meals} />
                </View>
              ) : null}
            </>
          ) : (
            <EmptyState
              title={`${messType} menu has no dated entries`}
              description="Import a complete workbook to browse this menu by day."
            />
          )
        ) : (
          <EmptyState
            title={`No ${messType} menu saved`}
            description="Your other menu remains available. Import the workbook once to save both sheets for offline use."
          >
            {onReplaceMenu ? (
              <PrimaryButton
                label="Import both menus"
                onPress={onReplaceMenu}
              />
            ) : null}
          </EmptyState>
        )}

        {/* Settings shortcut */}
        <View style={styles.settingsSection}>
          <View
            style={[
              styles.settingsCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={styles.settingsCardContent}>
              <Text
                style={[styles.settingsEyebrow, { color: colors.textMuted }]}
              >
                MAKE IT YOURS
              </Text>

              <Text style={[styles.settingsTitle, { color: colors.text }]}>
                Need to change something?
              </Text>

              <Text
                style={[
                  styles.settingsDescription,
                  { color: colors.textSecondary },
                ]}
              >
                Update your profile, switch your mess menu or import a new
                monthly menu.
              </Text>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open settings"
              onPress={onSettingsPress}
              style={({ pressed }) => [
                styles.settingsAction,
                {
                  backgroundColor: colors.accentSoft,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <Text style={[styles.settingsActionText, { color: colors.text }]}>
                Manage settings
              </Text>

              <Text style={[styles.settingsArrow, { color: colors.accent }]}>
                →
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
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
    paddingBottom: 30,
    maxWidth: 680,
    width: "100%",
    alignSelf: "center",
  },

  monthCard: {
    minHeight: 50,
    borderRadius: 7,
    borderWidth: 1,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
  },
  monthRule: {
    width: 5,
    alignSelf: "stretch",
    borderRadius: 2,
  },
  monthInfo: {
    flex: 1,
  },
  monthLabel: {
    fontFamily: FONT.bold,
    fontSize: 9,
    letterSpacing: 1.4,
    marginBottom: 5,
  },
  monthName: {
    fontFamily: FONT.heading,
    fontSize: 16,
  },
  typeBadge: {
    borderRadius: RADIUS.pill,
    paddingHorizontal: 15,
    paddingVertical: 6,
    maxWidth: 125,
  },
  typeText: {
    fontFamily: FONT.semibold,
    fontSize: 10,
    textAlign: "center",
  },

  // Next meal preview
  nextMealCard: {
    marginTop: SPACING.md,
    borderRadius: 5,
    borderWidth: 1,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
  },
  nextMealHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: SPACING.md,
  },
  nextMealTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    flex: 1,
    gap: 7,
  },
  nextMealLabel: {
    fontFamily: FONT.heading,
    fontSize: 18,
  },
  statusBadge: {
    borderRadius: RADIUS.pill,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  statusText: {
    fontFamily: FONT.bold,
    fontSize: 9,
    letterSpacing: 0.7,
  },
  tomorrowBadge: {
    borderWidth: 1,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  tomorrowText: {
    fontFamily: FONT.semibold,
    fontSize: 9,
    letterSpacing: 0.6,
  },
  countdownContainer: {
    alignItems: "flex-end",
  },
  countdown: {
    fontFamily: FONT.semibold,
    fontSize: 17,
    fontVariant: ["tabular-nums"],
  },
  countdownCaption: {
    fontFamily: FONT.body,
    fontSize: 11,
    marginTop: 2,
  },
  previewDivider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: SPACING.md,
  },
  foodItems: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
  },
  foodItem: {
    fontFamily: FONT.body,
    fontSize: 14,
    lineHeight: 23,
  },
  noMenuText: {
    fontFamily: FONT.body,
    fontSize: 13,
    lineHeight: 20,
  },

  dateHeader: {
    marginTop: SPACING.xxl,
    marginBottom: SPACING.md,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: SPACING.sm,
  },
  sectionLabel: {
    fontFamily: FONT.bold,
    fontSize: 10,
    letterSpacing: 1.1,
  },
  dateTitle: {
    fontFamily: FONT.heading,
    fontSize: 24,
    marginTop: 6,
  },
  dateValue: {
    fontFamily: FONT.medium,
    fontSize: 12,
    textAlign: "right",
    marginBottom: 3,
  },
  dateActions: {
    alignItems: "flex-end",
    gap: 8,
  },
  todayButton: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  todayButtonText: {
    fontFamily: FONT.semibold,
    fontSize: 11,
  },

  meals: {
    marginTop: SPACING.xl,
  },
  mealHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: SPACING.md,
  },
  todayBadge: {
    borderRadius: RADIUS.pill,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  todayText: {
    fontFamily: FONT.bold,
    fontSize: 9,
    letterSpacing: 0.8,
  },

  settingsSection: {
    marginTop: SPACING.xxl,
    marginBottom: SPACING.md,
  },
  settingsCard: {
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    padding: SPACING.lg,
  },
  settingsCardContent: {
    gap: 8,
  },
  settingsEyebrow: {
    fontFamily: FONT.bold,
    fontSize: 9,
    letterSpacing: 1.5,
  },
  settingsTitle: {
    fontFamily: FONT.heading,
    fontSize: 18,
  },
  settingsDescription: {
    fontFamily: FONT.body,
    fontSize: 12,
    lineHeight: 19,
  },
  settingsAction: {
    marginTop: SPACING.lg,
    minHeight: 44,
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACING.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  settingsActionText: {
    fontFamily: FONT.semibold,
    fontSize: 12,
  },
  settingsArrow: {
    fontFamily: FONT.bold,
    fontSize: 19,
  },
});
