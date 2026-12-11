import { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AppHeader from "./AppHeader";
import DateSelector from "./DateSelector";
import EmptyState from "./EmptyState";
import FeedbackNotice, { NoticeKind } from "./FeedbackNotice";
import MealSection from "./MealSection";
import MessTypeSelector from "./MessTypeSelector";
import PrimaryButton from "./PrimaryButton";
import { FONT } from "../constants/typography";
import { RADIUS, SPACING } from "../constants/theme";
import { useTheme } from "../hooks/useTheme";
import { MessType, SavedMenus } from "../types/menu";

interface Props {
  menus: SavedMenus;
  messType: MessType;
  displayName: string;
  onSettingsPress: () => void;
  onMessTypeChange: (type: MessType) => void;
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
  onReplaceMenu,
  notice,
  onDismissNotice,
}: Props) {
  const { colors } = useTheme();
  const menu = menus[messType] ?? null;
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const now = new Date();
  const todayDate = getLocalDateKey(now);
  const selectedDay =
    menu?.days.find((day) => day.date === selectedDate) ??
    menu?.days.find((day) => day.date === todayDate) ??
    menu?.days[0] ??
    null;
  const date = selectedDay ? new Date(`${selectedDay.date}T12:00:00`) : now;
  const isToday = selectedDay?.date === todayDate;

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
        <AppHeader onSettingsPress={onSettingsPress} />

        <Text style={[styles.greeting, { color: colors.textSecondary }]}>
          {getGreeting(now.getHours(), displayName.trim())}
        </Text>
        <Text style={[styles.intro, { color: colors.textMuted }]}>
          A thoughtful day starts at the table.
        </Text>

        <View style={styles.selectorSection}>
          <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
            SHOW MENU FOR
          </Text>
          <MessTypeSelector selected={messType} onSelect={onMessTypeChange} />
        </View>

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
                  style={[
                    styles.monthRule,
                    { backgroundColor: colors.accent },
                  ]}
                />
                <View style={styles.monthInfo}>
                  <Text style={[styles.monthLabel, { color: colors.textMuted }]}>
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

              <DateSelector
                days={menu.days}
                selectedDate={selectedDay?.date ?? ""}
                todayDate={todayDate}
                onSelect={setSelectedDate}
              />

              {selectedDay ? (
                <View style={styles.meals}>
                  <View style={styles.mealHeading}>
                    <Text
                      style={[
                        styles.sectionLabel,
                        { color: colors.textMuted },
                      ]}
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

        {onReplaceMenu && menu ? (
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
        ) : null}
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
  selectorSection: {
    marginBottom: SPACING.xl,
    gap: SPACING.sm,
  },
  monthCard: {
    minHeight: 93,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
  },
  monthRule: {
    width: 3,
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
    paddingHorizontal: 10,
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
    letterSpacing: 1.2,
  },
  dateTitle: {
    fontFamily: FONT.heading,
    fontSize: 22,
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
});
