import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { FONT } from "../constants/typography";
import { RADIUS } from "../constants/theme";
import { useTheme } from "../hooks/useTheme";
import { DailyMenu } from "../types/menu";

interface Props {
  days: DailyMenu[];
  selectedDate: string;
  todayDate: string;
  onSelect: (date: string) => void;
}

export default function DateSelector({
  days,
  selectedDate,
  todayDate,
  onSelect,
}: Props) {
  const { colors } = useTheme();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {days.map((day) => {
        const date = new Date(`${day.date}T12:00:00`);
        const selected = day.date === selectedDate;
        const today = day.date === todayDate;
        const foreground = selected ? colors.accentForeground : colors.text;

        return (
          <Pressable
            key={day.date}
            accessibilityRole="button"
            accessibilityLabel={`${date.toLocaleDateString("en-IN", {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}${today ? ", today" : ""}`}
            accessibilityState={{ selected }}
            onPress={() => onSelect(day.date)}
            style={({ pressed }) => [
              styles.day,
              {
                backgroundColor: selected ? colors.accent : colors.surface,
                borderColor: selected
                  ? colors.accent
                  : today
                    ? colors.accent
                    : colors.border,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <Text
              style={[
                styles.label,
                {
                  color: selected ? colors.accentForeground : colors.textMuted,
                },
              ]}
            >
              {date.toLocaleDateString("en-IN", { weekday: "short" })}
            </Text>
            <Text style={[styles.number, { color: foreground }]}>
              {date.getDate()}
            </Text>
            <View
              style={[
                styles.marker,
                {
                  backgroundColor:
                    today && !selected ? colors.accent : "transparent",
                },
              ]}
            />
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 9,
    paddingVertical: 3,
  },
  day: {
    width: 56,
    height: 76,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontFamily: FONT.medium,
    fontSize: 11,
  },
  number: {
    fontFamily: FONT.heading,
    fontSize: 19,
    marginTop: 1,
  },
  marker: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginTop: 3,
  },
});
