import { reportUrl } from "./shared.js";

const menuId = "mylinkscan-link";

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    if (chrome.runtime.lastError) return;
    chrome.contextMenus.create({
      id: menuId,
      title: "Scan Link with MyLinkscan",
      contexts: ["link"],
      targetUrlPatterns: ["http://*/*", "https://*/*"],
    }, () => {
      // Access lastError so a service-worker restart or duplicate menu never
      // leaves an unchecked runtime.lastError in the extension console.
      void chrome.runtime.lastError;
    });
  });
});

chrome.contextMenus.onClicked.addListener(({ menuItemId, linkUrl }) => {
  if (menuItemId !== menuId || !linkUrl) return;
  let destination;
  try { destination = reportUrl(linkUrl); }
  catch { return; }
  chrome.tabs.create({ url: destination }, () => {
    void chrome.runtime.lastError;
  });
});
