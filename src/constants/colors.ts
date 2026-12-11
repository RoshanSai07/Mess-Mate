export interface ThemeColors {
  background: string;
  surface: string;
  surfaceRaised: string;
  border: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  accentForeground: string;
  danger: string;
  dangerSoft: string;
  success: string;
}

export const LIGHT_COLORS: ThemeColors = {
  background: "#F5F3EC",
  surface: "#FFFFFF",
  surfaceRaised: "#EEEAE0",
  border: "#D9D4C5",
  text: "#171A19",
  textSecondary: "#535A55",
  textMuted: "#777D77",
  accent: "#C9A84C",
  accentSoft: "#F3ECD8",
  accentForeground: "#171A19",
  danger: "#A63B32",
  dangerSoft: "#F7E9E6",
  success: "#37664A",
};

export const DARK_COLORS: ThemeColors = {
  background: "#171A19",
  surface: "#202522",
  surfaceRaised: "#303632",
  border: "#414842",
  text: "#F5F3EC",
  textSecondary: "#C6C5BC",
  textMuted: "#9B9D95",
  accent: "#D6B95F",
  accentSoft: "#383321",
  accentForeground: "#171A19",
  danger: "#F08B7E",
  dangerSoft: "#3B2825",
  success: "#9AC5A2",
};