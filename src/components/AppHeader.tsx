import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { FONT } from "../constants/typography";
import { useTheme } from "../hooks/useTheme";

interface Props {
  displayName?: string;
  onSettingsPress?: () => void;
  onBackPress?: () => void;
  variant?: "home" | "page";
}

function getGreeting(name: string) {
  const hour = new Date().getHours();

  const greeting =
    hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return {
    greeting: name ? `${greeting}, ${name.trim()}` : greeting,
    subtitle:
      hour < 12
        ? "What's cooking today?"
        : hour < 18
          ? "Here's what's on the menu."
          : "What's cooking tonight?",
  };
}

export default function AppHeader({
  displayName = "",
  onSettingsPress,
  onBackPress,
  variant = "home",
}: Props) {
  const { colors } = useTheme();

  const { greeting, subtitle } = getGreeting(displayName);

  const today = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());

  // Simplified header for secondary pages such as Settings
  if (variant === "page") {
    return (
      <View style={styles.pageHeader}>
        <View style={styles.greetingContent}>
          <Text
            style={[styles.pageTitle, { color: colors.text, marginBottom: 5 }]}
          >
            Messy<Text style={{ color: colors.accent }}>.</Text>
          </Text>
          <Text
            style={[styles.date, { color: colors.textMuted, fontSize: 12 }]}
          >
            {today.toUpperCase()}
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={onBackPress}
          hitSlop={8}
          style={({ pressed }) => [
            styles.pageBackButton,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              opacity: pressed ? 0.65 : 1,
            },
          ]}
        >
          <Svg
            viewBox="0 0 24 24"
            width={21}
            height={21}
            fill="none"
            stroke={colors.text}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <Path d="M19 12H5M12 19l-7-7 7-7" />
          </Svg>
        </Pressable>
      </View>
    );
  }

  // Home header
  return (
    <View style={styles.container}>
      <View style={styles.headerContent}>
        <View style={styles.greetingContent}>
          <Text style={[styles.date, { color: colors.textMuted }]}>
            {today.toUpperCase()}
          </Text>

          <Text style={[styles.greeting, { color: colors.text }]}>
            {greeting}
            <Text style={{ color: colors.accent }}>.</Text>
          </Text>

          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {subtitle}
          </Text>
        </View>

        {onSettingsPress ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open settings"
            onPress={onSettingsPress}
            hitSlop={8}
            style={({ pressed }) => [
              styles.settingsButton,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            <Svg viewBox="0 0 24 24" width={23} height={23} fill={colors.text}>
              <Path d="M9.25,22l-0.4-3.2q-0.32-0.13-0.61-0.3T7.68,18.13L4.7,19.38L1.95,14.63l2.58-1.95Q4.5,12.5 4.5,12.34q0-0.16 0-0.34t0-0.34t0-0.34L1.95,9.38L4.7,4.63L7.68,5.88Q7.95,5.68 8.25,5.5t0.6-0.3L9.25,2h5.5l0.4,3.2q0.33,0.13 0.61,0.3t0.56,0.38L19.3,4.63l2.75,4.75l-2.57,1.95q0.02,0.18 0.02,0.34t0,0.34t0,0.34t-0.05,0.34l2.57,1.95l-2.75,4.75l-2.95-1.25q-0.27,0.2-0.57,0.38t-0.6,0.3L14.75,22H9.25ZM11,20h1.98l0.35-2.65q0.78-0.2 1.44-0.59t1.21-0.94l2.47,1.03l0.98-1.7l-2.15-1.63q0.13-0.35 0.17-0.74T17.5,12t-0.05-0.79q-0.05-0.39-0.17-0.74l2.15-1.63l-0.98-1.7L15.98,8.2q-0.55-0.57-1.21-0.96T13.33,6.65L13,4H11.03L10.68,6.65Q9.9,6.85 9.24,7.24T8.03,8.17L5.55,7.15L4.58,8.85l2.15,1.6Q6.6,10.83 6.55,11.2T6.5,12q0,0.4 0.05,0.77t0.17,0.75L4.58,15.15l0.98,1.7L8.03,15.8q0.55 0.58 1.21 0.96t1.44 0.59L11,20Zm1.05-4.5q1.45 0 2.47-1.03T15.55,12T14.53,9.52T12.05,8.5q-1.47,0-2.49,1.02T8.55,12t1.01,2.47t2.49,1.03ZM12,12Z" />
            </Svg>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 30,
  },

  headerContent: {
    minHeight: 104,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  greetingContent: {
    flex: 1,
  },

  date: {
    fontFamily: FONT.semibold,
    fontSize: 8,
    letterSpacing: 1.8,
    marginBottom: 0,
    marginLeft: 2,
  },

  greeting: {
    fontFamily: FONT.headingHeavy,
    fontSize: 24,
    letterSpacing: -0.7,
  },

  subtitle: {
    fontFamily: FONT.body,
    fontSize: 14,
    marginTop: 5,
    marginLeft: 1,
  },

  settingsButton: {
    width: 46,
    height: 46,
    borderRadius: 7,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 12,
  },

  pageHeader: {
    minHeight: 104,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },

  pageTitle: {
    fontFamily: FONT.headingHeavy,
    fontSize: 23,
    letterSpacing: -0.7,
  },

  pageBackButton: {
    width: 42,
    height: 42,
    borderRadius: 7,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },

  backButton: {
    width: 34,
    height: 44,
    justifyContent: "center",
  },

  backText: {
    fontFamily: FONT.body,
    fontSize: 34,
    lineHeight: 38,
  },
});
