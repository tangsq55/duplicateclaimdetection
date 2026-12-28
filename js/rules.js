/* The rules that keep the three pages agreeing with each other, and a check of the data against them.
   Edit mode uses the same rules. The check runs on every load (after any saved edits are put in) and lists
   problems in the browser console (F12), so a slip in data.js written by hand shows up. Load after edit-load.js. */
const RULES = {
  // the status follows the slip, as page 1 explains it: on plan or early, 1–7 days late, over 7 days late
  statusOf: slip => (+slip || 0) > 7 ? 'delayed' : (+slip || 0) > 0 ? 'risk' : 'ontrack',
  // why a task does not fit its project's phase, or '' when it does. t: { phase, ok }; p: its project.
  // An open task belongs to the phase the project is in or the next one; a completed one to a phase it has reached.
  misfit(t, p) {
    if (!p) return '';
    const N = PHASES.length, ph = PHASES.findIndex(x => x.name === t.phase), cur = p.done < N ? PHASES[p.done].name : null;
    if (!t.ok && !cur) return `${p.id} is shipped, but this task is still open.`;
    if (!t.ok && ph < p.done) return `${p.id} has finished ${t.phase} and is in ${cur} now, but this task is still open.`;
    if (!t.ok && ph > p.done + 1) return `${p.id} is still in ${cur}, too early for a ${t.phase} task.`;
    if (t.ok && cur && ph > p.done) return `Marked completed, but ${p.id} has not reached ${t.phase} yet.`;
    return '';
  },
  // design progress, worked out (not typed): for each design team, the share of its Design tasks on the project
  // that are completed. 0 before the project reaches Design, 100 once Design is finished.
  // tasks: rows like TASKS [team, pic, area, pid, phase, due, high, ok, task]. Gives [{ name, team, pct, done, of }].
  DESIGN: [['Mechanical', 'ME team'], ['Electrical', 'EE team'], ['Software', 'SW team']],
  designOf(p, tasks = TASKS) {
    const D = PHASES.findIndex(x => x.name === 'Design');
    return RULES.DESIGN.map(([name, team]) => {
      const T = tasks.filter(r => r[3] === p.id && r[0] === 'Product Development' && r[2] === name && r[4] === 'Design');
      const done = T.filter(r => r[7]).length, of = T.length;
      const pct = p.done > D ? 100 : p.done < D || !of ? 0 : Math.round(done / of * 100);
      return { name, team, pct, done, of };
    });
  },
};

(function checkData() {
  const N = PHASES.length, ISO = /^\d{4}-\d{2}-\d{2}$/, out = [];
  const bad = (where, problem) => out.push({ where, problem });
  const ids = new Map();
  PIPELINE.forEach(p => {
    const w = 'PIPELINE ' + (p.id || '(no id)');
    if (ids.has(p.id)) bad(w, 'Two projects have this id.'); ids.set(p.id, p);
    if (!p.cust || !p.pm) bad(w, 'Needs a customer (cust) and a project manager (pm).');
    if (!(p.done >= 0 && p.done <= N)) bad(w, `done should be 0 to ${N} (${N} is shipped).`);
    if (!ISO.test(p.forecast || '')) bad(w, 'forecast should be a date like 2027-02-04.');
    if (!['ontrack', 'risk', 'delayed'].includes(p.status)) bad(w, 'status should be ontrack, risk or delayed.');
    else if (p.done < N && p.status !== RULES.statusOf(p.slip)) bad(w, `status is ${p.status}, but a slip of ${p.slip} days makes it ${RULES.statusOf(p.slip)}.`);
    ['plan', 'fc'].forEach(k => { if (p[k] && (p[k].length !== N || p[k].some(w2 => !ISO.test(w2[0]) || !ISO.test(w2[1])))) bad(w, `${k} should have ${N} [start, end] dates, one per phase.`); });
  });
  const TEAM = Object.fromEntries(TEAMS.map(t => [t.k, t]));
  TASKS.forEach((r, i) => {
    const [team, pic, area, pid, phase, due, , ok, text] = r, w = `TASKS row ${i + 1} (${text || 'no text'})`;
    if (r.length !== 10) { bad(w, `Has ${r.length} items; a task has 10.`); return; }
    if (!TEAM[team]) bad(w, `No team called ${team}.`);
    else if (!TEAM[team].areas.includes(area)) bad(w, `${team} has no work area called ${area}.`);
    if (!PHASES.some(x => x.name === phase)) bad(w, `No phase called ${phase}.`);
    if (!ISO.test(due || '')) bad(w, 'The due date should be like 2026-12-24.');
    if (!pic) bad(w, 'No person in charge.');
    const p = ids.get(pid);
    if (!p) { bad(w, `No project ${pid} in PIPELINE.`); return; }
    const m = RULES.misfit({ phase, ok }, p); if (m) bad(w, m);
    if (team === 'PMO' && pic !== p.pm) bad(w, `PMO tasks are the project manager's: ${pid}'s PM is ${p.pm}, not ${pic}.`);
  });
  if (out.length) { console.warn(`data.js: ${out.length} problem${out.length === 1 ? '' : 's'} found (the pages may not agree)`); console.table(out); }
  else console.info(`data.js checked: ${PIPELINE.length} projects and ${TASKS.length} tasks, no problems.`);
  window.DATA_PROBLEMS = out;
})();
