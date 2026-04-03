Workplace Snapshot — Chrome Extension
======================================

DESCRIPTION
-----------
Workplace Snapshot is a lightweight tab workspace manager for Chrome.
It lets you save your current browsing setup as a named "workplace" and
reopen it later — perfect for switching between different tasks like work,
research, shopping, or personal browsing.

Features:
  - Save all open tabs from your current Chrome window as a named workplace
  - Store and manage multiple workplaces
  - Reopen a workplace in a brand-new Chrome window
  - Open a workplace's tabs into your current Chrome window
  - Rename saved workplaces
  - Delete saved workplaces
  - Automatically skips Chrome internal pages (chrome://, about:, etc.)
    that cannot be restored normally


HOW TO INSTALL (Developer Mode)
--------------------------------
1. Open Chrome and go to:  chrome://extensions

2. Enable Developer mode using the toggle in the top-right corner.

3. Click the "Load unpacked" button that appears.

4. Select the folder containing these extension files:
     manifest.json
     popup.html
     popup.css
     popup.js

5. The "Workplace Snapshot" extension will appear in your extensions list.
   Click the puzzle-piece icon in the Chrome toolbar to pin it for easy access.


HOW TO USE
----------
  Saving a workplace:
    1. Open the extension popup by clicking its icon in the toolbar.
    2. Type a name for your workplace in the input box.
    3. Click "Save current tabs".
       All open tabs in your current Chrome window will be saved.

  Opening a workplace:
    - "Open new window" — reopens the saved tabs in a new Chrome window.
    - "Open here"       — opens the saved tabs in your current window.

  Managing workplaces:
    - "Rename" — click to edit the name inline, then press Save or Enter.
    - "Delete" — click and confirm to permanently remove the workplace.
    - "Refresh" — reloads the list of saved workplaces.


NOTES
-----
  - Workplaces are stored locally in Chrome's storage (chrome.storage.local).
    They persist across browser restarts but are tied to your Chrome profile.
  - Incognito tabs and Chrome internal pages (chrome://, edge://, about:, etc.)
    are not saved.
  - This extension does not collect or transmit any data.
