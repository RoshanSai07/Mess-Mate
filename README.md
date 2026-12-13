# Messy

**Your mess menu, organized.**

Messy is a lightweight, offline-first mobile app that makes checking your college mess menu a little easier.

Import your monthly mess menu from an Excel file, browse meals by date, and get timely reminders about upcoming meals — all without needing an internet connection.

## Features

- **Excel Import** — Import your monthly mess menu directly from an Excel workbook.
- **Offline Access** — Your imported menus are stored locally and remain accessible without an internet connection.
- **Daily Menu** — Browse breakfast, lunch, snacks, and dinner for different dates.
- **Next Meal Preview** — Quickly see what's coming up, including the meal timing and menu items.
- **Meal Reminders** — Get notified before meals, choose a custom reminder time, or turn reminders off.
- **Theme Support** — Switch between light and dark appearances.

## Built With

- [React Native](https://reactnative.dev/)
- [Expo](https://expo.dev/)
- [TypeScript](https://www.typescriptlang.org/)
- [Expo Router](https://docs.expo.dev/router/introduction/)
- [AsyncStorage](https://react-native-async-storage.github.io/async-storage/)
- [SheetJS (xlsx)](https://sheetjs.com/)

## Getting Started

### Prerequisites

- Node.js
- npm
- Expo Go or an Android emulator

### Installation

```bash
# Clone the repository
git clone <your-repository-url>

# Navigate to the project
cd mess-menu

# Install dependencies
npm install

# Start the development server
npx expo start
```

Scan the QR code using Expo Go or launch the app on an Android emulator.

## Project Structure

```text
mess-menu/
├── src/
│   ├── app/           # App screens and navigation
│   ├── components/    # Reusable UI components
│   ├── constants/     # Theme and meal configuration
│   ├── hooks/         # Custom React hooks
│   ├── services/      # Storage and notification logic
│   └── types/         # TypeScript definitions
├── assets/            # Images, icons and fonts
├── app.json
└── package.json
```

## Platform

Currently developed with Android as the primary target.

## Why Messy?

Sometimes, even something as simple as checking what's for lunch involves opening a spreadsheet, finding the right date, and scrolling through a bunch of cells.

Messy was built to make that experience simpler.

---

*Built as a small personal project while exploring React Native and Expo.*
