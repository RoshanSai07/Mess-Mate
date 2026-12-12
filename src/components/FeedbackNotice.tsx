import { useEffect, useRef } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { FONT } from "../constants/typography";
import { useTheme } from "../hooks/useTheme";

export type NoticeKind = "success" | "error" | "info";

interface Props {
  message: string | null;
  kind?: NoticeKind;
  onDismiss: () => void;
}

export default function FeedbackNotice({
  message,
  kind = "info",
  onDismiss,
}: Props) {
  const { colors } = useTheme();
  const dismissRef = useRef(onDismiss);

  useEffect(() => {
    dismissRef.current = onDismiss;
  }, [onDismiss]);

  useEffect(() => {
    if (!message) return;

    const timer = setTimeout(() => dismissRef.current(), 3500);
    return () => clearTimeout(timer);
  }, [message]);

  if (!message) return null;

  const foreground =
    kind === "error"
      ? colors.danger
      : kind === "success"
        ? colors.success
        : colors.text;

  const background =
    kind === "error"
      ? colors.dangerSoft
      : kind === "success"
        ? colors.accentSoft
        : colors.surface;

  const indicator =
    kind === "error"
      ? colors.danger
      : kind === "success"
        ? colors.success
        : colors.accent;

  return (
    <View pointerEvents="box-none" style={styles.position}>
      <View
        accessibilityLiveRegion="polite"
        accessibilityRole="alert"
        style={[
          styles.notice,
          {
            backgroundColor: background,
            borderColor: colors.border,
            shadowColor: "#000000",
          },
        ]}
      >
        {/* <View style={[styles.indicator, { backgroundColor: indicator }]} /> */}

        <Text style={[styles.message, { color: foreground }]}>{message}</Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss notification"
          hitSlop={10}
          onPress={onDismiss}
          style={styles.dismissButton}
        >
          <Text style={[styles.dismiss, { color: colors.textMuted }]}>×</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  position: {
    position: "absolute",
    bottom: 28,
    left: 20,
    right: 20,
    zIndex: 100,
    alignItems: "center",
  },
  notice: {
    width: "100%",
    maxWidth: 420,
    minHeight: 46,
    borderWidth: 1,
    borderRadius: 5,
    paddingHorizontal: 13,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    shadowOpacity: 0.1,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 5 },
    elevation: 4,
  },
  indicator: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  message: {
    flex: 1,
    fontFamily: FONT.medium,
    fontSize: 12,
    lineHeight: 18,
  },
  dismissButton: {
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  dismiss: {
    fontFamily: FONT.body,
    fontSize: 19,
    lineHeight: 22,
  },
});
