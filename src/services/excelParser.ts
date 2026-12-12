import * as XLSX from "xlsx";
import {
  DailyMenu,
  ImportedMenus,
  MealType,
  MessType,
  WeeklyMenu,
} from "../types/menu";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const MEAL_HEADERS: Record<MealType, string[]> = {
  breakfast: ["breakfast"],
  lunch: ["lunch"],
  snacks: ["snack", "snacks"],
  dinner: ["dinner"],
};

function normalize(value: unknown): string {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function worksheetRows(sheet: XLSX.WorkSheet): unknown[][] {
  return XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    defval: "",
    raw: false,
  });
}

function matchesMessTitle(title: string, messType: MessType): boolean {
  const normalizedTitle = normalize(title);

  if (messType === "Special") {
    return normalizedTitle.includes("special");
  }

  return normalizedTitle.includes("nonveg");
}

interface WorksheetData {
  name: string;
  rows: unknown[][];
}

function getWorksheets(workbook: XLSX.WorkBook): WorksheetData[] {
  return workbook.SheetNames.map((name) => {
    const sheet = workbook.Sheets[name];

    if (!sheet) {
      throw new Error(`Worksheet "${name}" could not be read.`);
    }

    return { name, rows: worksheetRows(sheet) };
  });
}

function getWorksheet(
  worksheets: WorksheetData[],
  messType: MessType,
  allowSingleSheetFallback = false,
): WorksheetData {
  const namedSheet = worksheets.find(
    ({ name }) => normalize(name) === normalize(messType),
  );
  if (namedSheet) return namedSheet;

  const titledSheet = worksheets.find(({ rows }) => {
    const title = rows.slice(0, 4).flat().map(String).join(" ");
    return matchesMessTitle(title, messType);
  });
  if (titledSheet) return titledSheet;

  if (allowSingleSheetFallback && worksheets.length === 1) {
    return worksheets[0];
  }

  throw new Error(
    `Could not identify the "${messType}" worksheet. Rename the worksheet tab or include "${messType}" in its title. Available worksheets: ${worksheets.map(({ name }) => name).join(", ")}`,
  );
}

function getMonthYear(rows: unknown[][], fileName: string) {
  const text = [...rows.slice(0, 4).flat(), fileName].map(String).join(" ");
  const monthIndex = MONTHS.findIndex((month) =>
    text.toLowerCase().includes(month.toLowerCase()),
  );

  const yearMatch = text.match(/20\d{2}/);
  if (monthIndex === -1 || !yearMatch) {
    throw new Error(
      "Could not identify the month and year. Include both in the worksheet title or file name.",
    );
  }

  return {
    month: monthIndex + 1,
    year: Number(yearMatch[0]),
  };
}

function getMealColumns(header: unknown[]): Partial<Record<MealType, number>> {
  const columns: Partial<Record<MealType, number>> = {};

  for (const [index, cell] of header.entries()) {
    const normalizedCell = normalize(cell);

    for (const [mealType, aliases] of Object.entries(MEAL_HEADERS) as [
      MealType,
      string[],
    ][]) {
      if (aliases.some((alias) => normalizedCell === alias)) {
        columns[mealType] = index;
      }
    }
  }

  return columns;
}

function findMenuHeader(rows: unknown[][]) {
  for (let index = 0; index < rows.length; index++) {
    const row = rows[index];
    const columns = getMealColumns(row);

    if (
      normalize(row[0]) === "day" &&
      Object.keys(columns).length === Object.keys(MEAL_HEADERS).length
    ) {
      return { index, columns };
    }
  }

  throw new Error(
    "Could not find a header row with Day, Breakfast, Lunch, Snacks, and Dinner columns.",
  );
}

function splitItems(value: string): string[] {
  const items: string[] = [];
  let current = "";
  let depth = 0;

  for (const character of value) {
    if (character === "(") depth++;
    if (character === ")") depth = Math.max(0, depth - 1);

    if (character === "," && depth === 0) {
      if (current.trim()) items.push(current.trim());
      current = "";
    } else {
      current += character;
    }
  }

  if (current.trim()) items.push(current.trim());
  return items;
}

function parseItems(value: string, day: number): string[] {
  return splitItems(value)
    .map((item) => {
      const match = item.match(/^(.*?)\s*\((\d+(?:\s*,\s*\d+)*)\)(.*)$/);

      if (!match) return item;

      const [, name, dateText, suffix] = match;
      const dates = dateText.split(",").map((date) => Number(date.trim()));

      if (!dates.includes(day)) return null;

      return `${name.trim()}${suffix || ""}`.trim();
    })
    .filter((item): item is string => Boolean(item));
}

function parseDayHeader(value: string): number[] {
  const match = value.match(
    /(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)[\s\S]*?(\d{1,2}(?:\s*,\s*\d{1,2})*)/i,
  );

  if (!match) return [];

  return match[1]
    .split(",")
    .map((day) => Number(day.trim()))
    .filter((day) => day >= 1 && day <= 31);
}

function parseWorksheet(
  rows: unknown[][],
  messType: MessType,
  fileName: string,
): WeeklyMenu {
  const { month, year } = getMonthYear(rows, fileName);
  const { index: headerIndex, columns } = findMenuHeader(rows);
  const daysInMonth = new Date(year, month, 0).getDate();
  const dailyMenus = new Map<number, DailyMenu>();
  const mealTypes = Object.keys(MEAL_HEADERS) as MealType[];
  let currentDays: number[] = [];

  for (const row of rows.slice(headerIndex + 1)) {
    // Stop parsing when the instructions section begins.
    const isInstructionsSection = row.some((cell) =>
      normalize(cell).includes("messserviceinstructions"),
    );

    if (isInstructionsSection) break;

    const firstCell = String(row[0] ?? "").trim();

    if (firstCell) {
      const parsedDays = parseDayHeader(firstCell).filter(
        (day) => day <= daysInMonth,
      );

      if (!parsedDays.length) {
        currentDays = [];
        continue;
      }

      currentDays = parsedDays;

      for (const day of currentDays) {
        if (!dailyMenus.has(day)) {
          dailyMenus.set(day, {
            date: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
            meals: mealTypes.map((type) => ({ type, items: [] })),
          });
        }
      }
    }

    if (!currentDays.length) continue;

    for (const type of mealTypes) {
      const column = columns[type];
      if (column === undefined) continue;

      const value = String(row[column] ?? "").trim();
      if (!value) continue;

      for (const day of currentDays) {
        const menu = dailyMenus.get(day);
        const meal = menu?.meals.find((item) => item.type === type);
        meal?.items.push(...parseItems(value, day));
      }
    }
  }

  const days = [...dailyMenus.values()].sort((first, second) =>
    first.date.localeCompare(second.date),
  );

  if (!days.some((day) => day.meals.some((meal) => meal.items.length))) {
    throw new Error(
      "No menu items were extracted. Check that weekday/date groups and meal values are under the expected columns.",
    );
  }

  return {
    id: `${year}-${month}-${Date.now()}`,
    name: `${MONTHS[month - 1]} ${year} Mess Menu`,
    messType,
    month,
    year,
    days,
  };
}

export function parseExcelWorkbook(
  bytes: Uint8Array,
  fileName: string,
): ImportedMenus {
  const workbook = XLSX.read(bytes, { type: "array" });
  const worksheets = getWorksheets(workbook);

  return {
    "Veg & Non-Veg": parseWorksheet(
      getWorksheet(worksheets, "Veg & Non-Veg").rows,
      "Veg & Non-Veg",
      fileName,
    ),
    Special: parseWorksheet(
      getWorksheet(worksheets, "Special").rows,
      "Special",
      fileName,
    ),
  };
}

export function parseExcel(
  bytes: Uint8Array,
  messType: MessType,
  fileName: string,
): WeeklyMenu {
  const workbook = XLSX.read(bytes, { type: "array" });
  const worksheets = getWorksheets(workbook);

  return parseWorksheet(
    getWorksheet(worksheets, messType, true).rows,
    messType,
    fileName,
  );
}
