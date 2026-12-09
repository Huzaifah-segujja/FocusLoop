const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const Database = require('./database');
const Tracker = require('./tracker');

let mainWindow;
let database;
let tracker;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    },
    icon: path.join(__dirname, 'assets', 'icon.png'),
    title: 'FocusLoop'
  });

  mainWindow.loadFile('src/index.html');
  
  // Uncomment to open DevTools for debugging
  // mainWindow.webContents.openDevTools();
}

app.whenReady().then(() => {
  // Initialize database
  database = new Database();
  
  // Initialize tracker
  tracker = new Tracker(database);
  tracker.start();
  
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  tracker.stop();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC handlers for renderer process communication
ipcMain.handle('get-today-activities', async () => {
  return database.getTodayActivities();
});

ipcMain.handle('get-activity-summary', async () => {
  return database.getActivitySummary();
});

ipcMain.handle('get-hourly-breakdown', async () => {
  return database.getHourlyBreakdown();
});

ipcMain.handle('get-weekly-stats', async () => {
  return database.getWeeklyStats();
});

ipcMain.handle('update-classification', async (event, appName, category) => {
  return database.updateClassification(appName, category);
});

ipcMain.handle('get-classifications', async () => {
  return database.getClassifications();
});
