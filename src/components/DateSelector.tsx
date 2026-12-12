import type { ComponentRef } from "react";
import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { FONT } from "../constants/typography";
import { useTheme } from "../hooks/useTheme";
import { DailyMenu } from "../types/menu";

interface Props {
  days: DailyMenu[];
  selectedDate: string;
  todayDate: string;
  onSelect: (date: string) => void;
  scrollToTodayKey?: number;
}

export default function DateSelector({
  days,
  selectedDate,
  todayDate,
  onSelect,
  scrollToTodayKey = 0,
}: Props) {
  const { colors } = useTheme();

  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [containerWidth, setContainerWidth] = useState(0);

  function scrollToDate(dateToScroll: string, animated = false) {
    if (!containerWidth) return;

    const index = days.findIndex((day) => day.date === dateToScroll);

    if (index === -1) return;

    const itemWidth = 56;
    const gap = 9;

    const itemPosition = index * (itemWidth + gap);
    const centeredPosition = itemPosition - (containerWidth - itemWidth) / 2;

    scrollRef.current?.scrollTo({
      x: Math.max(0, centeredPosition),
      animated,
    });
  }

  // Initially position the selector at today's date.
  useEffect(() => {
    scrollToDate(todayDate);
  }, [days, todayDate, containerWidth]);

  // Return to today when the external trigger changes.
  useEffect(() => {
    if (scrollToTodayKey > 0) {
      scrollToDate(todayDate, true);
    }
  }, [scrollToTodayKey]);

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      onLayout={(event) => setContainerWidth(event.nativeEvent.layout.width)}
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
              {date.toLocaleDateString("en-IN", {
                weekday: "short",
              })}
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
    height: 70,
    borderRadius: 7,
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
