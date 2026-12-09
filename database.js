const Database = require('better-sqlite3');
const path = require('path');
const { app } = require('electron');

class ActivityDatabase {
  constructor() {
    // Store database in user's app data folder (privacy-first: local only)
    const userDataPath = app.getPath('userData');
    const dbPath = path.join(userDataPath, 'focusloop.db');
    
    this.db = new Database(dbPath);
    this.initializeTables();
    this.initializeDefaultClassifications();
  }

  initializeTables() {
    // Activity logs table - stores every tracked activity
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS activities (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        app_name TEXT NOT NULL,
        window_title TEXT,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        duration_seconds INTEGER DEFAULT 5,
        category TEXT DEFAULT 'uncategorized'
      )
    `);

    // Classifications table - stores user-defined and learned app categories
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS classifications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        app_name TEXT UNIQUE NOT NULL,
        category TEXT NOT NULL,
        is_user_defined INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Daily summaries for faster queries
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS daily_summaries (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date TEXT NOT NULL,
        app_name TEXT NOT NULL,
        total_seconds INTEGER DEFAULT 0,
        category TEXT,
        UNIQUE(date, app_name)
      )
    `);
  }

  initializeDefaultClassifications() {
    // Default productive apps
    const productiveApps = [
      'Code', 'Visual Studio Code', 'Visual Studio', 'IntelliJ', 'PyCharm',
      'WebStorm', 'Sublime Text', 'Atom', 'Notepad++', 'vim', 'neovim',
      'Microsoft Word', 'Word', 'Google Docs', 'Microsoft Excel', 'Excel',
      'Microsoft PowerPoint', 'PowerPoint', 'Notion', 'Obsidian', 'Evernote',
      'Terminal', 'Command Prompt', 'PowerShell', 'Git Bash', 'Windows Terminal',
      'Figma', 'Adobe Photoshop', 'Adobe Illustrator', 'Sketch',
      'Slack', 'Microsoft Teams', 'Zoom', 'Microsoft Outlook', 'Outlook'
    ];

    // Default unproductive apps
    const unproductiveApps = [
      'Netflix', 'YouTube', 'Twitch', 'Disney+', 'Prime Video',
      'Spotify', 'iTunes', 'VLC', 'Steam', 'Epic Games',
      'Discord', 'WhatsApp', 'Telegram', 'Messenger', 'TikTok',
      'Twitter', 'Facebook', 'Instagram', 'Reddit', 'Snapchat'
    ];

    const insertStmt = this.db.prepare(`
      INSERT OR IGNORE INTO classifications (app_name, category, is_user_defined)
      VALUES (?, ?, 0)
    `);

    const insertMany = this.db.transaction((apps, category) => {
      for (const app of apps) {
        insertStmt.run(app, category);
      }
    });

    insertMany(productiveApps, 'productive');
    insertMany(unproductiveApps, 'unproductive');
  }

  // Log a new activity
  logActivity(appName, windowTitle) {
    const category = this.getCategory(appName, windowTitle);
    
    const stmt = this.db.prepare(`
      INSERT INTO activities (app_name, window_title, category)
      VALUES (?, ?, ?)
    `);
    
    stmt.run(appName, windowTitle, category);
    this.updateDailySummary(appName, category);
  }

  // Get category for an app (checks classifications table)
  getCategory(appName, windowTitle = '') {
    // First check exact match
    let stmt = this.db.prepare(`
      SELECT category FROM classifications WHERE app_name = ?
    `);
    let result = stmt.get(appName);
    
    if (result) return result.category;

    // Check if app name contains any classified keywords
    stmt = this.db.prepare(`
      SELECT category FROM classifications WHERE ? LIKE '%' || app_name || '%'
      ORDER BY LENGTH(app_name) DESC LIMIT 1
    `);
    result = stmt.get(appName);
    
    if (result) return result.category;

    // Context-based classification using window title
    const title = windowTitle.toLowerCase();
    
    // Productive indicators
    if (title.includes('.js') || title.includes('.py') || title.includes('.html') ||
        title.includes('.css') || title.includes('.java') || title.includes('.cpp') ||
        title.includes('github') || title.includes('gitlab') || title.includes('stack overflow') ||
        title.includes('documentation') || title.includes('docs.')) {
      return 'productive';
    }
    
    // Unproductive indicators
    if (title.includes('netflix') || title.includes('youtube') || title.includes('twitch') ||
        title.includes('twitter') || title.includes('facebook') || title.includes('instagram') ||
        title.includes('reddit') || title.includes('tiktok')) {
      return 'unproductive';
    }

    return 'neutral';
  }

  // Update daily summary (for performance)
  updateDailySummary(appName, category) {
    const today = new Date().toISOString().split('T')[0];
    
    const stmt = this.db.prepare(`
      INSERT INTO daily_summaries (date, app_name, total_seconds, category)
      VALUES (?, ?, 5, ?)
      ON CONFLICT(date, app_name) DO UPDATE SET
        total_seconds = total_seconds + 5,
        category = ?
    `);
    
    stmt.run(today, appName, category, category);
  }

  // Get today's activities grouped by app
  getTodayActivities() {
    const today = new Date().toISOString().split('T')[0];
    
    const stmt = this.db.prepare(`
      SELECT app_name, category, total_seconds,
             ROUND(total_seconds / 60.0, 1) as minutes
      FROM daily_summaries
      WHERE date = ?
      ORDER BY total_seconds DESC
    `);
    
    return stmt.all(today);
  }

  // Get summary stats
  getActivitySummary() {
    const today = new Date().toISOString().split('T')[0];
    
    const stmt = this.db.prepare(`
      SELECT 
        category,
        SUM(total_seconds) as total_seconds,
        ROUND(SUM(total_seconds) / 60.0, 1) as minutes
      FROM daily_summaries
      WHERE date = ?
      GROUP BY category
    `);
    
    const results = stmt.all(today);
    
    const summary = {
      productive: 0,
      unproductive: 0,
      neutral: 0,
      total: 0
    };
    
    for (const row of results) {
      summary[row.category] = row.minutes || 0;
      summary.total += row.minutes || 0;
    }
    
    // Calculate focus score (percentage of productive time)
    summary.focusScore = summary.total > 0 
      ? Math.round((summary.productive / summary.total) * 100) 
      : 0;
    
    return summary;
  }

  // Get hourly breakdown for today
  getHourlyBreakdown() {
    const today = new Date().toISOString().split('T')[0];
    
    const stmt = this.db.prepare(`
      SELECT 
        strftime('%H', timestamp) as hour,
        category,
        COUNT(*) * 5 as seconds
      FROM activities
      WHERE date(timestamp) = ?
      GROUP BY hour, category
      ORDER BY hour
    `);
    
    const results = stmt.all(today);
    
    // Format for chart
    const hours = {};
    for (let i = 0; i < 24; i++) {
      const h = i.toString().padStart(2, '0');
      hours[h] = { productive: 0, unproductive: 0, neutral: 0 };
    }
    
    for (const row of results) {
      if (hours[row.hour]) {
        hours[row.hour][row.category] = Math.round(row.seconds / 60);
      }
    }
    
    return hours;
  }

  // Get weekly stats
  getWeeklyStats() {
    const stmt = this.db.prepare(`
      SELECT 
        date,
        category,
        SUM(total_seconds) as total_seconds
      FROM daily_summaries
      WHERE date >= date('now', '-7 days')
      GROUP BY date, category
      ORDER BY date
    `);
    
    return stmt.all();
  }

  // Update classification (user feedback)
  updateClassification(appName, category) {
    const stmt = this.db.prepare(`
      INSERT INTO classifications (app_name, category, is_user_defined, updated_at)
      VALUES (?, ?, 1, CURRENT_TIMESTAMP)
      ON CONFLICT(app_name) DO UPDATE SET
        category = ?,
        is_user_defined = 1,
        updated_at = CURRENT_TIMESTAMP
    `);
    
    stmt.run(appName, category, category);
    
    // Also update today's summary for this app
    const today = new Date().toISOString().split('T')[0];
    const updateSummary = this.db.prepare(`
      UPDATE daily_summaries SET category = ? WHERE app_name = ? AND date = ?
    `);
    updateSummary.run(category, appName, today);
    
    return { success: true };
  }

  // Get all classifications
  getClassifications() {
    const stmt = this.db.prepare(`
      SELECT app_name, category, is_user_defined FROM classifications ORDER BY app_name
    `);
    return stmt.all();
  }

  // Close database connection
  close() {
    this.db.close();
  }
}

module.exports = ActivityDatabase;
