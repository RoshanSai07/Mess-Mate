import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AppHeader from "../components/AppHeader";
import ConfirmDialog from "../components/ConfirmDialog";
import FeedbackNotice, { NoticeKind } from "../components/FeedbackNotice";
import MenuExperience from "../components/MenuExperience";
import MessTypeSelector from "../components/MessTypeSelector";
import PrimaryButton from "../components/PrimaryButton";
import { FONT, TYPE_SIZE } from "../constants/typography";
import { RADIUS, SPACING } from "../constants/theme";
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
      messType ??
      (menus["Veg & Non-Veg"] ? "Veg & Non-Veg" : "Special");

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
        <AppHeader onSettingsPress={() => router.push("/settings")} />

        <View
          style={[
            styles.hero,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={[styles.heroRule, { backgroundColor: colors.accent }]} />
          <Text style={[styles.eyebrow, { color: colors.textMuted }]}>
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
          <Text style={[styles.cardDescription, { color: colors.textSecondary }]}>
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
    borderRadius: RADIUS.lg,
    padding: SPACING.xl,
    paddingTop: SPACING.xxl,
  },
  heroRule: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
  },
  eyebrow: {
    fontFamily: FONT.bold,
    fontSize: 10,
    letterSpacing: 1.25,
    marginBottom: 14,
  },
  heading: {
    fontFamily: FONT.headingHeavy,
    fontSize: TYPE_SIZE.display,
    lineHeight: 39,
  },
  description: {
    fontFamily: FONT.body,
    fontSize: 15,
    lineHeight: 23,
    marginTop: SPACING.md,
    maxWidth: 360,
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
    borderRadius: RADIUS.md,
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
});
