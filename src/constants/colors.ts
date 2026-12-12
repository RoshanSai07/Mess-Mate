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
  background: "#F5F5F3",
  surface: "#FFFFFF",
  surfaceRaised: "#EBEBE8",
  border: "#D9D9D4",
  text: "#171717",
  textSecondary: "#555555",
  textMuted: "#858585",
  accent: "#B99550",
  accentSoft: "#F0EDE5",
  accentForeground: "#FFFFFF",
  danger: "#B8433C",
  dangerSoft: "#F8E9E7",
  success: "#82B99A",
};

export const DARK_COLORS: ThemeColors = {
  background: "#101113",
  surface: "#191A1D",
  surfaceRaised: "#252629",
  border: "#36373A",
  text: "#F5F5F2",
  textSecondary: "#C4C4C0",
  textMuted: "#898A8D",
  accent: "#D5A638",
  accentSoft: "#30291C",
  accentForeground: "#101113",
  danger: "#F08078",
  dangerSoft: "#382422",
  success: "#397354",
};
