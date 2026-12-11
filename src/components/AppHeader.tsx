import { Pressable, StyleSheet, Text, View } from "react-native";
import { FONT } from "../constants/typography";
import { useTheme } from "../hooks/useTheme";

interface Props {
  onSettingsPress?: () => void;
  onBackPress?: () => void;
}

function GearMark() {
  const { colors } = useTheme();

  return (
    <View style={styles.gear}>
      <View style={[styles.tooth, styles.toothTop, { backgroundColor: colors.text }]} />
      <View style={[styles.tooth, styles.toothBottom, { backgroundColor: colors.text }]} />
      <View style={[styles.toothSide, styles.toothLeft, { backgroundColor: colors.text }]} />
      <View style={[styles.toothSide, styles.toothRight, { backgroundColor: colors.text }]} />
      <View style={[styles.gearRing, { borderColor: colors.text }]}>
        <View style={[styles.gearCenter, { backgroundColor: colors.text }]} />
      </View>
    </View>
  );
}

export default function AppHeader({ onSettingsPress, onBackPress }: Props) {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <View style={styles.brandLockup}>
        {onBackPress ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={onBackPress}
            style={styles.backButton}
          >
            <Text style={[styles.backText, { color: colors.textSecondary }]}>
              ‹
            </Text>
          </Pressable>
        ) : null}
        <View>
          <Text style={[styles.brand, { color: colors.text }]}>
            MESS<Text style={{ color: colors.accent }}>MATE</Text>
          </Text>
          <Text style={[styles.tagline, { color: colors.textMuted }]}>
            YOUR MENU, REFINED
          </Text>
        </View>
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
              opacity: pressed ? 0.72 : 1,
            },
          ]}
        >
          <GearMark />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 26,
  },
  brandLockup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  brand: {
    fontFamily: FONT.headingHeavy,
    fontSize: 17,
    letterSpacing: 1.4,
  },
  tagline: {
    fontFamily: FONT.semibold,
    fontSize: 9,
    letterSpacing: 1.65,
    marginTop: 4,
  },
  backButton: {
    width: 30,
    height: 40,
    justifyContent: "center",
  },
  backText: {
    fontFamily: FONT.body,
    fontSize: 32,
    lineHeight: 34,
  },
  settingsButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  gear: {
    width: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  gearRing: {
    width: 13,
    height: 13,
    borderWidth: 1.6,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
  },
  gearCenter: {
    width: 3,
    height: 3,
    borderRadius: 2,
  },
  tooth: {
    position: "absolute",
    width: 2,
    height: 4,
    borderRadius: 1,
  },
  toothTop: {
    top: 0,
  },
  toothBottom: {
    bottom: 0,
  },
  toothSide: {
    position: "absolute",
    width: 4,
    height: 2,
    borderRadius: 1,
  },
  toothLeft: {
    left: 0,
  },
  toothRight: {
    right: 0,
  },
});
