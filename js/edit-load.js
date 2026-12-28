/* Saved edits. Runs right after data.js: if edits were saved (on the Projects page or My page), they replace PIPELINE and TASKS before the
   pages draw (page 1 counts from PIPELINE). data.js itself is never changed.
   Served by preview-server.js, the edits are shared test data kept on the server (window.SHARED, from /__shared.js):
   everyone who opens the dashboard sees them. Opened as a plain file, they stay in this browser (localStorage). */
(function () {
  // a fingerprint of data.js as written: edits saved against an older data.js are set aside, so updates to data.js always show
  const raw = JSON.stringify([PIPELINE, TASKS]);
  let h = 5381; for (let i = 0; i < raw.length; i++) h = (h * 33 + raw.charCodeAt(i)) >>> 0;
  window.DATA_SIG = raw.length + "-" + h.toString(36);
  const shared = window.SHARED !== undefined;
  window.EDIT_STORE = shared ? 'shared' : 'local';
  let E = null;
  if (shared) E = window.SHARED;
  else try { E = JSON.parse(localStorage.getItem('nsw-preview-edits-v1')); } catch (e) { }
  window.EDIT_REV = E && E.rev || 0;   // which save these are: a save from an older one is turned back by the server
  if (!E) return;
  // v2: tasks no longer carry their own "critical" flag; older saves are set aside like a changed data.js
  if (E.v !== 2 || (E.sig && E.sig !== window.DATA_SIG)) { window.EDITS_STALE = true; return; }
  if (Array.isArray(E.pipeline)) PIPELINE.splice(0, PIPELINE.length, ...E.pipeline);
  if (Array.isArray(E.tasks)) TASKS.splice(0, TASKS.length, ...E.tasks);
  window.EDITED = true;
})();
