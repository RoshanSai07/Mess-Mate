import { StyleSheet, Text, View } from "react-native";
import { RADIUS, SPACING } from "../constants/theme";
import { FONT } from "../constants/typography";
import { useTheme } from "../hooks/useTheme";
import { Meal } from "../types/menu";

interface Props {
  meal: Meal;
  time: string;
  start: string;
  end: string;
}

export default function MealCard({ meal, time, start, end }: Props) {
  const { colors } = useTheme();
  const label = meal.type.charAt(0).toUpperCase() + meal.type.slice(1);

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <View style={styles.header}>
        <View>
          <Text style={[styles.kicker, { color: colors.textMuted }]}>MEAL</Text>
          <Text style={[styles.title, { color: colors.text }]}>{label}</Text>
        </View>
        <View
          style={[styles.timePill, { backgroundColor: colors.surfaceRaised }]}
        >
          <Text style={[styles.time, { color: colors.textSecondary }]}>
            {start} - {end}
          </Text>
        </View>
      </View>

      {meal.items.length ? (
        <View style={styles.items}>
          {meal.items.map((item, index) => (
            <View key={`${item}-${index}`} style={styles.itemRow}>
              <View
                style={[styles.itemMark, { backgroundColor: colors.accent }]}
              />
              <Text style={[styles.item, { color: colors.textSecondary }]}>
                {item}
              </Text>
            </View>
          ))}
        </View>
      ) : (
        <Text style={[styles.empty, { color: colors.textMuted }]}>
          No items listed for this meal.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.sm,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    borderWidth: 1,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  kicker: {
    fontFamily: FONT.bold,
    fontSize: 9,
    letterSpacing: 1.2,
    marginBottom: 3,
  },
  title: {
    fontSize: 17,
    fontFamily: FONT.heading,
  },
  timePill: {
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  time: {
    fontFamily: FONT.medium,
    fontSize: 12,
  },
  items: {
    gap: 9,
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  itemMark: {
    width: 5,
    height: 5,
    borderRadius: 3,
    marginTop: 8,
  },
  item: {
    flex: 1,
    fontFamily: FONT.body,
    fontSize: 14,
    lineHeight: 22,
  },
  empty: {
    fontFamily: FONT.body,
    fontSize: 13,
  },
});
