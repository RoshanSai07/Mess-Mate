import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import ConfirmDialog from "../components/ConfirmDialog";
import FeedbackNotice, { NoticeKind } from "../components/FeedbackNotice";
import MenuExperience from "../components/MenuExperience";
import MessTypeSelector from "../components/MessTypeSelector";
import PrimaryButton from "../components/PrimaryButton";
import { RADIUS, SPACING } from "../constants/theme";
import { FONT, TYPE_SIZE } from "../constants/typography";
import { useTheme } from "../hooks/useTheme";
import { importMenuFromExcel } from "../services/importMenu";
import { reconcileMealNotifications } from "../services/notifications";
import { getMenus, getMessType, saveMessType } from "../services/storage";
import { MessType, SavedMenus } from "../types/menu";

export default function HomeScreen() {
  const { colors, preferences, preferencesLoaded } = useTheme();
  const [messType, setMessType] = useState<MessType | null>(null);
  const [menus, setMenus] = useState<SavedMenus | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [confirmReplace, setConfirmReplace] = useState(false);
  const [notice, setNotice] = useState<{
    message: string;
    kind: NoticeKind;
  } | null>(null);

  const refreshHome = useCallback(async () => {
    try {
      const [savedMessType, savedMenus] = await Promise.all([
        getMessType(),
        getMenus(),
      ]);
      const availableType =
        savedMenus?.["Veg & Non-Veg"] !== undefined
          ? "Veg & Non-Veg"
          : savedMenus?.Special
            ? "Special"
            : null;
      setMessType(savedMessType ?? availableType);
      setMenus(savedMenus);
    } catch (error) {
      console.error("Could not load saved menu:", error);
      setNotice({
        message:
          "Your saved menus could not be loaded. You can import the workbook again.",
        kind: "error",
      });
    } finally {
      setInitializing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refreshHome();
    }, [refreshHome]),
  );

  async function selectMess(type: MessType) {
    try {
      await saveMessType(type);
      setMessType(type);
      await reconcileMealNotifications();
      setNotice({
        message: menus?.[type]
          ? `${type} selected. Showing its saved menu.`
          : `${type} selected. Import the workbook once to save both sheets.`,
        kind: menus?.[type] ? "success" : "info",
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

  async function importExcel() {
    if (!messType) {
      setNotice({
        message: "Choose which menu to show before importing the workbook.",
        kind: "error",
      });
      return;
    }

    setUploading(true);
    setNotice(null);

    try {
      const importedMenus = await importMenuFromExcel();
      if (!importedMenus) return;

      setMenus(importedMenus);
      try {
        await reconcileMealNotifications();
      } catch (error) {
        console.error("Could not update reminders after menu import:", error);
        setNotice({
          message:
            "Both menus were saved, but meal reminders could not be updated.",
          kind: "error",
        });
        return;
      }
      setNotice({
        message: `Both menus are saved offline. Showing ${messType}.`,
        kind: "success",
      });
    } catch (error) {
      console.error("Menu import failed:", error);
      setNotice({
        message:
          error instanceof Error
            ? error.message
            : "The spreadsheet could not be imported. Check the file and try again.",
        kind: "error",
      });
    } finally {
      setUploading(false);
      setConfirmReplace(false);
    }
  }

  if (initializing || !preferencesLoaded) {
    return (
      <SafeAreaView
        edges={["top", "bottom"]}
        style={[styles.loadingScreen, { backgroundColor: colors.background }]}
      >
        <ActivityIndicator size="small" color={colors.accent} />
      </SafeAreaView>
    );
  }

  if (menus) {
    const displayedMessType =
      messType ?? (menus["Veg & Non-Veg"] ? "Veg & Non-Veg" : "Special");

    return (
      <>
        <MenuExperience
          menus={menus}
          messType={displayedMessType}
          displayName={preferences.displayName}
          onSettingsPress={() => router.push("/settings")}
          onMessTypeChange={selectMess}
          onReplaceMenu={() => setConfirmReplace(true)}
          notice={notice}
          onDismissNotice={() => setNotice(null)}
        />
        <ConfirmDialog
          visible={confirmReplace}
          title="Replace both menus?"
          message="Your current menus stay saved unless both worksheets are read and imported successfully."
          confirmLabel={uploading ? "Importing…" : "Choose Excel file"}
          busy={uploading}
          onConfirm={() => void importExcel()}
          onCancel={() => setConfirmReplace(false)}
        />
      </>
    );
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
        <View style={styles.brandHeader}>
          <Text style={[styles.brandName, { color: colors.text }]}>
            Messy
            <span style={{ color: colors.accent }}>.</span>
          </Text>

          <Pressable
            onPress={() => router.push("/settings")}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Open settings"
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
        </View>

        <View
          style={[
            styles.hero,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <Image
            source={require("../../assets/images/messy-logo.png")}
            style={[styles.heroLogo, { tintColor: colors.accent }]}
            resizeMode="contain"
          />

          <Text style={[styles.eyebrow, { color: colors.accent }]}>
            A CLEARER WAY TO PLAN YOUR DAY
          </Text>

          <Text style={[styles.heading, { color: colors.text }]}>
            Your menu,{"\n"}made effortless.
          </Text>

          <Text style={[styles.description, { color: colors.textSecondary }]}>
            Your monthly meals, organized by day and ready whenever you need
            them.
          </Text>
        </View>

        <View style={styles.setupSection}>
          <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
            CHOOSE YOUR MESS
          </Text>
          <MessTypeSelector selected={messType} onSelect={selectMess} />
        </View>

        <View
          style={[
            styles.importCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.cardEyebrow, { color: colors.textMuted }]}>
            MONTHLY MENU
          </Text>
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            Bring your menu with you.
          </Text>
          <Text
            style={[styles.cardDescription, { color: colors.textSecondary }]}
          >
            Import an Excel file. Your menu is saved on this device for offline
            access.
          </Text>
          <PrimaryButton
            label="Import Excel menu"
            onPress={() => void importExcel()}
            disabled={!messType}
            loading={uploading}
          />
        </View>

        <Text style={[styles.privacyNote, { color: colors.textMuted }]}>
          No account required. Your menu stays on your device.
        </Text>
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
  loadingScreen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  hero: {
    position: "relative",
    overflow: "hidden",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 26,
    paddingVertical: 30,
    paddingTop: 34,
    marginTop: SPACING.md,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 2,
  },

  eyebrow: {
    fontFamily: FONT.bold,
    fontSize: 10,
    letterSpacing: 1.5,
    marginBottom: 20,
  },

  heading: {
    fontFamily: FONT.headingHeavy,
    fontSize: TYPE_SIZE.display,
    lineHeight: 43,
    letterSpacing: -0.7,
  },

  description: {
    fontFamily: FONT.body,
    fontSize: 14,
    lineHeight: 22,
    marginTop: 16,
    maxWidth: 340,
  },

  setupSection: {
    marginTop: SPACING.section,
  },
  sectionTitle: {
    fontFamily: FONT.bold,
    fontSize: 10,
    letterSpacing: 1.25,
    marginBottom: SPACING.md,
  },
  importCard: {
    marginTop: SPACING.xl,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    padding: SPACING.xl,
  },
  cardEyebrow: {
    fontFamily: FONT.bold,
    fontSize: 9,
    letterSpacing: 1.2,
  },
  cardTitle: {
    fontFamily: FONT.heading,
    fontSize: 20,
    marginTop: 7,
  },
  cardDescription: {
    fontFamily: FONT.body,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 7,
    marginBottom: SPACING.lg,
  },
  privacyNote: {
    fontFamily: FONT.body,
    fontSize: 12,
    textAlign: "center",
    marginTop: SPACING.xl,
  },
  brandHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: SPACING.xl,
    minHeight: 74,
  },

  brandName: {
    fontFamily: FONT.heading,
    fontSize: 30,
    letterSpacing: -0.5,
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
  heroLogo: {
    position: "absolute",
    right: -150,
    top: -50,
    width: "100%",
    height: 400,
    opacity: 0.07,
  },
});
