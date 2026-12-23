/* Edit mode. Runs right after data.js: if edits were saved in this browser (edit.js), they replace
   PIPELINE and TASKS before the pages draw (page 1 counts from PIPELINE). data.js itself is never changed. */
(function () {
  // a fingerprint of data.js as written: edits saved against an older data.js are set aside, so updates to data.js always show
  const raw = JSON.stringify([PIPELINE, TASKS]);
  let h = 5381; for (let i = 0; i < raw.length; i++) h = (h * 33 + raw.charCodeAt(i)) >>> 0;
  window.DATA_SIG = raw.length + "-" + h.toString(36);
  let E = null;
  try { E = JSON.parse(localStorage.getItem('nsw-preview-edits-v1')); } catch (e) { }
  if (!E) return;
  // v2: tasks no longer carry their own "critical" flag; older saves are set aside like a changed data.js
  if (E.v !== 2 || (E.sig && E.sig !== window.DATA_SIG)) { window.EDITS_STALE = true; return; }
  if (Array.isArray(E.pipeline)) PIPELINE.splice(0, PIPELINE.length, ...E.pipeline);
  if (Array.isArray(E.tasks)) TASKS.splice(0, TASKS.length, ...E.tasks);
  window.EDITED = true;
})();
