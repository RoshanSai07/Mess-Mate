import * as DocumentPicker from "expo-document-picker";
import { File } from "expo-file-system";
import { Platform } from "react-native";
import { parseExcelWorkbook } from "./excelParser";
import { saveMenus } from "./storage";
import { ImportedMenus } from "../types/menu";

export async function importMenuFromExcel(): Promise<ImportedMenus | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: [
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.ms-excel",
    ],
    copyToCacheDirectory: true,
    base64: false,
  });

  if (result.canceled) return null;

  const asset = result.assets[0];
  if (!asset) {
    throw new Error("No Excel file was returned by the document picker.");
  }

  let bytes: Uint8Array;
  if (Platform.OS === "web") {
    if (asset.file) {
      bytes = new Uint8Array(await asset.file.arrayBuffer());
    } else {
      const response = await fetch(asset.uri);
      if (!response.ok) {
        throw new Error("Unable to read the selected Excel file.");
      }
      bytes = new Uint8Array(await response.arrayBuffer());
    }
  } else {
    bytes = await new File(asset.uri).bytes();
  }

  if (!bytes.length) {
    throw new Error("The selected Excel file is empty or could not be read.");
  }

  const menus = parseExcelWorkbook(bytes, asset.name);
  await saveMenus(menus);
  return menus;
}
