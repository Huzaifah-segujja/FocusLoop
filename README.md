# FocusLoop - Smart Focus Tracker

A desktop application that learns your work patterns to help manage focus and reduce digital distractions.

## Features

- **Automatic Activity Tracking**: Monitors which applications you use and for how long
- **Smart Classification**: Categorizes apps as productive, unproductive, or neutral
- **Focus Score**: Real-time productivity metric based on your activity
- **User Feedback Loop**: Reclassify apps to improve accuracy over time
- **Privacy-First**: All data stored locally on your computer

## Installation

### Prerequisites
- Node.js (v16 or higher)
- npm

### Setup Steps

1. **Open Command Prompt or PowerShell in the FocusLoop folder**

2. **Install dependencies:**
   ```bash
   npm install
   ```

   **Note:** If you get errors with `better-sqlite3`, run:
   ```bash
   npm install --build-from-source better-sqlite3
   ```

   If that fails, you may need to install build tools:
   ```bash
   npm install -g windows-build-tools
   ```

3. **Start the application:**
   ```bash
   npm start
   ```

## How It Works

1. **Tracker** (tracker.js): Monitors the active window every 5 seconds
2. **Database** (database.js): Stores activity logs in a local SQLite database
3. **Classification**: Uses rule-based logic to categorize apps:
   - Pre-defined productive apps (VS Code, Word, etc.)
   - Pre-defined unproductive apps (YouTube, Netflix, etc.)
   - Context-based detection using window titles
4. **Dashboard** (src/index.html): React-based UI showing stats and activity

## Project Structure

```
FocusLoop/
├── main.js           # Electron main process
├── preload.js        # Secure IPC bridge
├── database.js       # SQLite database handler
├── tracker.js        # Active window tracker
├── package.json      # Dependencies and scripts
├── src/
│   └── index.html    # React dashboard UI
└── assets/           # App icons and resources
```

## Technical Decisions (For FYP Report)

### Why Electron?
- Cross-platform desktop app using web technologies
- Access to native OS APIs (window tracking)
- React for familiar, component-based UI development

### Why SQLite (better-sqlite3)?
- Local-only storage (privacy requirement)
- Fast, embedded database
- No server required

### Why active-win?
- Cross-platform active window detection
- Returns app name and window title for context

### Classification Approach
- Rule-based rather than ML due to time constraints
- Pre-defined categories for common apps
- Window title analysis for context (e.g., "GitHub" in browser = productive)
- User feedback mechanism to improve over time

## Limitations & Future Work

- Currently Windows-focused (works on Mac/Linux but untested)
- Rule-based classification (could be improved with ML)
- No browser URL tracking (extension would be needed)
- No alert/notification system yet

## Author

Huzaifah Segujja - Kingston University FYP 2024
