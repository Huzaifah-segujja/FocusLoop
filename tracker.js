const activeWin = require('active-win');

class Tracker {
  constructor(database) {
    this.database = database;
    this.interval = null;
    this.trackingInterval = 5000; // Track every 5 seconds
    this.isTracking = false;
    this.lastApp = null;
    this.lastTitle = null;
  }

  async start() {
    if (this.isTracking) return;
    
    this.isTracking = true;
    console.log('[FocusLoop] Tracker started');
    
    // Track immediately on start
    await this.track();
    
    // Then track at regular intervals
    this.interval = setInterval(() => {
      this.track();
    }, this.trackingInterval);
  }

  stop() {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
    this.isTracking = false;
    console.log('[FocusLoop] Tracker stopped');
  }

  async track() {
    try {
      const window = await activeWin();
      
      if (window) {
        const appName = window.owner.name || 'Unknown';
        const windowTitle = window.title || '';
        
        // Only log if it's a different app/title (avoid duplicate entries)
        if (appName !== this.lastApp || windowTitle !== this.lastTitle) {
          console.log(`[FocusLoop] Tracking: ${appName} - ${windowTitle.substring(0, 50)}...`);
          this.lastApp = appName;
          this.lastTitle = windowTitle;
        }
        
        // Always log to database for time tracking
        this.database.logActivity(appName, windowTitle);
      }
    } catch (error) {
      // Silently handle errors (e.g., when no window is focused)
      if (error.message && !error.message.includes('No active window')) {
        console.error('[FocusLoop] Tracking error:', error.message);
      }
    }
  }

  // Change tracking frequency
  setInterval(ms) {
    this.trackingInterval = ms;
    if (this.isTracking) {
      this.stop();
      this.start();
    }
  }
}

module.exports = Tracker;
