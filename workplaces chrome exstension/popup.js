const STORAGE_KEY = "workplaces";

const workplaceNameInput = document.getElementById("workplaceName");
const saveBtn = document.getElementById("saveBtn");
const refreshBtn = document.getElementById("refreshBtn");
const workplacesList = document.getElementById("workplacesList");
const statusEl = document.getElementById("status");

init();

function init() {
  saveBtn.addEventListener("click", saveCurrentWorkspace);
  refreshBtn.addEventListener("click", renderWorkplaces);
  renderWorkplaces();
}

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.style.color = isError ? "#b91c1c" : "#475569";
}

async function getStoredWorkplaces() {
  const data = await chrome.storage.local.get(STORAGE_KEY);
  return data[STORAGE_KEY] || [];
}

async function setStoredWorkplaces(workplaces) {
  await chrome.storage.local.set({ [STORAGE_KEY]: workplaces });
}

async function saveCurrentWorkspace() {
  const name = workplaceNameInput.value.trim();
  if (!name) {
    setStatus("Give the workplace a name first.", true);
    return;
  }

  try {
    const currentWindow = await chrome.windows.getCurrent({ populate: true });

    const serializedWindows = [currentWindow]
      .map((win) => {
        const tabs = (win.tabs || [])
          .filter((tab) => isSavableUrl(tab.url))
          .map((tab) => ({
            url: tab.url,
            title: tab.title || "Untitled",
            pinned: Boolean(tab.pinned),
            active: Boolean(tab.active),
          }));
        return {
          focused: Boolean(win.focused),
          tabs,
        };
      })
      .filter((win) => win.tabs.length > 0);

    if (serializedWindows.length === 0) {
      setStatus("No savable tabs found. Chrome internal pages are skipped.", true);
      return;
    }

    const allWorkplaces = await getStoredWorkplaces();

    const workplace = {
      id: crypto.randomUUID(),
      name,
      createdAt: new Date().toISOString(),
      windows: serializedWindows,
    };

    allWorkplaces.unshift(workplace);
    await setStoredWorkplaces(allWorkplaces);

    workplaceNameInput.value = "";
    setStatus(`Saved workplace "${name}".`);
    renderWorkplaces();
  } catch (error) {
    console.error(error);
    setStatus("Could not save workplace.", true);
  }
}

function isSavableUrl(url) {
  if (!url || typeof url !== "string") return false;
  const blockedPrefixes = [
    "chrome://",
    "chrome-extension://",
    "devtools://",
    "edge://",
    "about:",
  ];
  return !blockedPrefixes.some((prefix) => url.startsWith(prefix));
}

async function renderWorkplaces() {
  const workplaces = await getStoredWorkplaces();

  if (!workplaces.length) {
    workplacesList.innerHTML = '<div class="empty">No workplaces saved yet.</div>';
    return;
  }

  workplacesList.innerHTML = "";

  for (const workplace of workplaces) {
    const totalTabs = workplace.windows.reduce((sum, win) => sum + win.tabs.length, 0);

    const sampleTitles = workplace.windows
      .flatMap((win) => win.tabs)
      .slice(0, 4)
      .map((tab) => `• ${escapeHtml(tab.title)}`)
      .join("<br>");

    const item = document.createElement("div");
    item.className = "item";
    item.dataset.id = workplace.id;

    item.innerHTML = `
      <div class="itemTop">
        <div>
          <div class="itemName">${escapeHtml(workplace.name)}</div>
          <div class="meta">${workplace.windows.length} window(s) • ${totalTabs} tab(s)</div>
          <div class="meta">Saved ${formatDate(workplace.createdAt)}</div>
        </div>
      </div>
      <div class="preview">${sampleTitles || "No preview available"}</div>
      <div class="itemActions">
        <button data-action="open">Open new window</button>
        <button data-action="open-here" class="secondary">Open here</button>
        <button data-action="rename" class="secondary">Rename</button>
        <button data-action="delete" class="danger">Delete</button>
      </div>
    `;

    item.querySelector('[data-action="open"]').addEventListener("click", () =>
      openWorkplace(workplace.id)
    );
    item.querySelector('[data-action="open-here"]').addEventListener("click", () =>
      openWorkplaceInCurrentWindow(workplace.id)
    );
    item.querySelector('[data-action="rename"]').addEventListener("click", () =>
      showRenameUI(item, workplace.id)
    );
    item.querySelector('[data-action="delete"]').addEventListener("click", () =>
      showDeleteUI(item, workplace.id)
    );

    workplacesList.appendChild(item);
  }
}

/* Inline rename — replaces the action row with an input + confirm/cancel */
function showRenameUI(itemEl, workplaceId) {
  const actionsEl = itemEl.querySelector(".itemActions");
  if (actionsEl.querySelector(".renameRow")) return; // already open

  const nameEl = itemEl.querySelector(".itemName");
  const currentName = nameEl.textContent;

  actionsEl.innerHTML = `
    <div class="renameRow">
      <input class="renameInput" type="text" value="${escapeHtml(currentName)}" />
      <button class="confirmRename">Save</button>
      <button class="cancelRename secondary">Cancel</button>
    </div>
  `;

  const input = actionsEl.querySelector(".renameInput");
  input.focus();
  input.select();

  actionsEl.querySelector(".confirmRename").addEventListener("click", () =>
    commitRename(workplaceId, input.value)
  );
  actionsEl.querySelector(".cancelRename").addEventListener("click", renderWorkplaces);
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") commitRename(workplaceId, input.value);
    if (e.key === "Escape") renderWorkplaces();
  });
}

async function commitRename(workplaceId, rawName) {
  const trimmedName = rawName.trim();
  if (!trimmedName) {
    setStatus("Workplace name cannot be empty.", true);
    return;
  }

  const workplaces = await getStoredWorkplaces();
  const workplace = workplaces.find((item) => item.id === workplaceId);
  if (!workplace) {
    setStatus("Workplace not found.", true);
    return;
  }

  workplace.name = trimmedName;
  await setStoredWorkplaces(workplaces);
  setStatus("Workplace renamed.");
  renderWorkplaces();
}

/* Inline delete confirmation — replaces action row with a confirm/cancel prompt */
function showDeleteUI(itemEl, workplaceId) {
  const actionsEl = itemEl.querySelector(".itemActions");
  if (actionsEl.querySelector(".deleteConfirmRow")) return; // already open

  actionsEl.innerHTML = `
    <div class="deleteConfirmRow renameRow">
      <span style="font-size:12px;flex:1">Delete this workplace?</span>
      <button class="confirmDelete danger">Delete</button>
      <button class="cancelDelete secondary">Cancel</button>
    </div>
  `;

  actionsEl.querySelector(".confirmDelete").addEventListener("click", () =>
    deleteWorkplace(workplaceId)
  );
  actionsEl.querySelector(".cancelDelete").addEventListener("click", renderWorkplaces);
}

async function deleteWorkplace(workplaceId) {
  const workplaces = await getStoredWorkplaces();
  const updated = workplaces.filter((item) => item.id !== workplaceId);
  await setStoredWorkplaces(updated);
  setStatus("Workplace deleted.");
  renderWorkplaces();
}

async function openWorkplace(workplaceId) {
  try {
    const workplaces = await getStoredWorkplaces();
    const workplace = workplaces.find((item) => item.id === workplaceId);
    if (!workplace) {
      setStatus("Workplace not found.", true);
      return;
    }

    for (const win of workplace.windows) {
      const validUrls = win.tabs
        .map((tab) => tab.url)
        .filter((url) => isSavableUrl(url));

      if (!validUrls.length) continue;

      const createdWindow = await chrome.windows.create({ url: validUrls[0] });

      const createdTabs = await chrome.tabs.query({ windowId: createdWindow.id });
      const firstTab = createdTabs[0];

      if (firstTab && win.tabs[0]?.pinned) {
        await chrome.tabs.update(firstTab.id, {
          pinned: true,
          active: Boolean(win.tabs[0].active),
        });
      }

      for (let i = 1; i < win.tabs.length; i += 1) {
        const tab = win.tabs[i];
        if (!isSavableUrl(tab.url)) continue;
        await chrome.tabs.create({
          windowId: createdWindow.id,
          url: tab.url,
          pinned: Boolean(tab.pinned),
          active: Boolean(tab.active),
        });
      }
    }

    setStatus(`Opened workplace "${workplace.name}" in a new window.`);
  } catch (error) {
    console.error(error);
    setStatus("Could not open workplace.", true);
  }
}

async function openWorkplaceInCurrentWindow(workplaceId) {
  try {
    const workplaces = await getStoredWorkplaces();
    const workplace = workplaces.find((item) => item.id === workplaceId);
    if (!workplace) {
      setStatus("Workplace not found.", true);
      return;
    }

    const currentWindow = await chrome.windows.getCurrent();

    const tabsToOpen = workplace.windows
      .flatMap((win) => win.tabs)
      .map((tab) => ({
        url: tab.url,
        pinned: Boolean(tab.pinned),
        active: Boolean(tab.active),
      }))
      .filter((tab) => isSavableUrl(tab.url));

    if (!tabsToOpen.length) {
      setStatus("No savable tabs found in this workplace.", true);
      return;
    }

    let firstCreatedTabId = null;
    let activeTabId = null;

    for (let i = 0; i < tabsToOpen.length; i += 1) {
      const tab = tabsToOpen[i];
      const createdTab = await chrome.tabs.create({
        windowId: currentWindow.id,
        url: tab.url,
        pinned: tab.pinned,
        active: false,
      });

      if (i === 0) firstCreatedTabId = createdTab.id;
      if (tab.active && activeTabId === null) activeTabId = createdTab.id;
    }

    if (activeTabId !== null) {
      await chrome.tabs.update(activeTabId, { active: true });
    } else if (firstCreatedTabId !== null) {
      await chrome.tabs.update(firstCreatedTabId, { active: true });
    }

    setStatus(`Opened workplace "${workplace.name}" in the current window.`);
  } catch (error) {
    console.error(error);
    setStatus("Could not open workplace in the current window.", true);
  }
}

function formatDate(isoString) {
  const date = new Date(isoString);
  return date.toLocaleString();
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
