import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { RADIUS, SPACING } from "../constants/theme";
import { FONT } from "../constants/typography";
import { useTheme } from "../hooks/useTheme";
import { MessType, SavedMenus } from "../types/menu";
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

function getLocalDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function getGreeting(hour: number, name: string): string {
  const greeting =
    hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  return name ? `${greeting}, ${name}` : "Your menu, ready.";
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
  const { colors } = useTheme();
  const menu = menus[messType] ?? null;
  const [selectedDate, setSelectedDate] = useState<string | null>(
    initialDate ?? null,
  );
  const now = new Date();
  const todayDate = getLocalDateKey(now);
  const selectedDay =
    menu?.days.find((day) => day.date === selectedDate) ??
    menu?.days.find((day) => day.date === todayDate) ??
    menu?.days[0] ??
    null;
  const date = selectedDay ? new Date(`${selectedDay.date}T12:00:00`) : now;
  const isToday = selectedDay?.date === todayDate;
  const [scrollToTodayKey, setScrollToTodayKey] = useState(0);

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
                  <Text
                    style={[styles.monthLabel, { color: colors.textMuted }]}
                  >
                    CURRENT MENU
                  </Text>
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

              <View style={styles.dateHeader}>
                <View>
                  <Text
                    style={[styles.sectionLabel, { color: colors.textMuted }]}
                  >
                    AVAILABLE DAYS
                  </Text>

                  <Text style={[styles.dateTitle, { color: colors.text }]}>
                    {date.toLocaleDateString("en-IN", { weekday: "long" })}
                  </Text>
                </View>

                <View style={styles.dateActions}>
                  {!isToday &&
                  menu?.days.some((day) => day.date === todayDate) ? (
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

              <DateSelector
                days={menu.days}
                selectedDate={selectedDay?.date ?? ""}
                todayDate={todayDate}
                onSelect={setSelectedDate}
                scrollToTodayKey={scrollToTodayKey}
              />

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

        {/* {onReplaceMenu && menu ? (
          <Pressable
            accessibilityRole="button"
            onPress={onReplaceMenu}
            style={({ pressed }) => [
              styles.replaceButton,
              { opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <Text style={[styles.replaceText, { color: colors.textSecondary }]}>
              Replace both monthly menus
            </Text>
            <Text style={[styles.replaceArrow, { color: colors.accent }]}>
              →
            </Text>
          </Pressable>
        ) : null} */}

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
    paddingBottom: 36,
    maxWidth: 680,
    width: "100%",
    alignSelf: "center",
  },
  greeting: {
    fontFamily: FONT.medium,
    fontSize: 16,
    marginBottom: 5,
  },
  intro: {
    fontFamily: FONT.body,
    fontSize: 13,
    marginBottom: SPACING.xl,
  },
  monthCard: {
    minHeight: 93,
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
  replaceButton: {
    minHeight: 48,
    marginTop: SPACING.sm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  replaceText: {
    fontFamily: FONT.semibold,
    fontSize: 13,
  },
  replaceArrow: {
    fontFamily: FONT.bold,
    fontSize: 18,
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
