const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods to the renderer process
contextBridge.exposeInMainWorld('focusLoop', {
  // Get today's activities
  getTodayActivities: () => ipcRenderer.invoke('get-today-activities'),
  
  // Get summary statistics
  getActivitySummary: () => ipcRenderer.invoke('get-activity-summary'),
  
  // Get hourly breakdown
  getHourlyBreakdown: () => ipcRenderer.invoke('get-hourly-breakdown'),
  
  // Get weekly stats
  getWeeklyStats: () => ipcRenderer.invoke('get-weekly-stats'),
  
  // Update app classification (user feedback)
  updateClassification: (appName, category) => 
    ipcRenderer.invoke('update-classification', appName, category),
  
  // Get all classifications
  getClassifications: () => ipcRenderer.invoke('get-classifications')
});
