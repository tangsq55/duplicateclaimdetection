/* Project data from the weekly meeting deck: projects, actions, dates, stages, departments. */

/* ============ DATA (from the 07/12/2026 deck) ============ */
const P = [
  { id: 'AP-LINE', cust: 'IN', stage: 'build', crit: true, status: 'Critical', remarks: 'Priority list: R2343, R2339, R2357, R2358. QC to focus on the highest priority for the items under R2343. Please make sure to finish checking all of the items under these projects by the end of the week.' },
  { id: 'X2318', cust: 'G', stage: 'ship', today: true, status: 'Pending Shipment', remarks: 'Packing and Shipment on 07/12/2026 (Today)' },
  { id: 'X2320', cust: 'G', stage: 'ship', today: true, status: 'Pending Shipment', remarks: 'Packing and Shipment on 07/12/2026 (Today)' },
  { id: 'X2294 / X2295', cust: 'UCD', stage: 'build', crit: true, status: 'Critical + Delay', remarks: 'Attention from engineer is needed for closing open item. Should close all the open item by 24/11 - (Delay 2 weeks for EUV)' },
  { id: 'X2332', cust: 'AT&S', stage: 'wait', crit: true, status: 'Critical', remarks: '1 machine will arrive on 30-Dec. The other 5 machines will arrive at NSW on 15-Jan. Will be shipped by sets. Pending ETA (Purchasing)' },
  { id: 'X2317', cust: 'PTI', stage: 'wait', crit: true, status: 'Pulled in', remarks: 'Tentative shipment on end of Dec. Due to long lead item (actuator for the X-Gantry. ETA would arrive on end of Jan. This would delay the timeline from end of Dec to early Feb)' },
  { id: 'X2282', cust: 'K', stage: 'design', crit: true, status: 'Critical', remarks: 'Pending customer direction on machine model and specs' },
  { id: 'X2303', cust: 'CEL', stage: 'wait', crit: true, status: 'Critical', remarks: 'In-Progress, Closing the open item from supplier site. ETD to be confirmed by this week.' },
  { id: 'X2327 / X2328 / X2329', cust: 'HN', stage: 'wait', status: 'Waiting machine', remarks: 'Pending machine and parts arrival. ETD: 10/12. New revised ETD all for three machines are 04/01/2027.' },
  { id: 'X2308', cust: 'Zpl', stage: 'hold', status: 'On Hold', remarks: 'Customer to on-hold the project for 3 Month' },
  { id: 'X2312', cust: 'Nuk', stage: 'wait', status: 'Waiting parts', remarks: 'Pending green light to deliver the machine after buyoff dispensing' },
  { id: 'X2087', sub: 'SO204080', cust: 'Sy', stage: 'ship', status: 'Pending Shipment', remarks: 'FAT complete. Pending Shipment (Customer Arrange)' },
  { id: 'X2325', cust: 'TIEM', stage: 'wait', status: 'Waiting parts', remarks: 'Granite arrived, production to start assemble. Purchasing to expedite the part included B2288.' },
  { id: 'X2326', cust: 'ADI', stage: 'wait', status: 'Waiting parts', remarks: 'Purchasing to expedite the parts before 18/12. All parts need to received before that' },
  { id: 'X2330', cust: 'ETS', stage: 'wait', status: 'Waiting parts', remarks: 'Production assemble - In progress, missing parts' },
  { id: 'X2335', cust: 'TICL', stage: 'wait', status: 'Waiting parts', remarks: 'In progress part received.' },
  { id: 'X2336', cust: 'Osr', stage: 'wait', status: 'Waiting parts', remarks: 'Pending parts arrival.' },
  { id: 'X2337', cust: 'Med', stage: 'design', status: 'Pending design', remarks: 'Machine delays to 8 of January. Design improvement on the motor.' },
  { id: 'X2322', cust: 'NSWAPP', stage: 'build', status: 'Production assembly', remarks: 'Module arrived. Production to proceed with the machine assembly.' },
  { id: 'X2315', cust: 'NSW', stage: 'hold', status: 'Low priority', remarks: 'PO issued. Pending module arrival.' },
  { id: 'R2387', cust: 'R&D', stage: 'design', status: 'Design phase', remarks: 'SD2X in design phase.' },
  { id: 'X2338', cust: 'Lyten', stage: 'wait', status: 'Waiting parts', remarks: 'Pending parts arrival' },
  { id: 'X2339', cust: 'Magic Leap', stage: 'design', status: 'Design phase', remarks: 'BOM release this week. Purchasing to provide ETA for the parts already purchased' },
  { id: 'X2340', cust: 'NSWAPP', stage: 'design', status: 'Pending Quotation', remarks: 'Pending machine quotation, need to be issued out by this week' },
  { id: 'X2341', cust: 'Phn', stage: 'wait', crit: true, status: 'Pending parts', remarks: 'Purchasing to expedite all the part include B2290, BOM masterlist for LUL need to PR on Monday' },
  { id: 'X2342', cust: 'NSWAPP', stage: 'design', status: 'Design phase & Testing phase', remarks: 'Machine need to be at NSW by the third week of January 2027. In the meanwhile, testing for plasma and AOI need to be done concurrently by using R&D in house machine. Pending AOI final candidate and mounting design.' },
];

const ACTIONS = [
  { pid: 'AP-LINE', owners: ['Purchasing'], text: 'Purchasing to focus on AP - R2343' },
  { pid: 'X2317', owners: ['Purchasing'], text: 'Purchasing to expedite the ETA for the gantry actuator' },
  { pid: 'X2294 / X2295', owners: ['Purchasing', 'Engineering'], text: 'Bring in open-item parts, two weeks delay' },
  { pid: 'X2303', owners: ['Purchasing', 'PMO'], text: 'Procurement to update part lead time & PMO to update revised delivery date.' },
  { pid: 'X2325', owners: ['Purchasing', 'Production'], text: 'Purchasing to follow up part ETA. Assembly – In Progress' },
  { pid: 'X2326', owners: ['Engineering'], text: 'Work on Structure Design' },
  { pid: 'X2335', owners: ['Purchasing'], text: 'Customer request to delivery by End Of December, Expedite & Update Parts Status' },
];

const AGENDA = [
  {
    g: 'Overdue', cls: 'late', slide: 'dec', col: 0, items: [
      { when: '24 Nov', pid: 'X2294 / X2295', k: 'missed', text: 'Target to close all open items has passed (2-week EUV delay)' },
    ]
  },
  {
    g: 'This week · 7–11 Dec', cls: 'now', slide: 'dec', col: 0, items: [
      { when: 'Today', pid: 'X2318', k: 'ship', text: 'Packing and shipment' },
      { when: 'Today', pid: 'X2320', k: 'ship', text: 'Packing and shipment' },
      { when: 'By Fri', pid: 'AP-LINE', k: 'due', text: 'QC to finish checking all R2343 / R2339 / R2357 / R2358 items' },
      { when: 'By Fri', pid: 'X2303', k: 'due', text: 'ETD to be confirmed' },
      { when: 'By Fri', pid: 'X2339', k: 'due', text: 'BOM release' },
      { when: 'By Fri', pid: 'X2340', k: 'due', text: 'Machine quotation to be issued' },
    ]
  },
  {
    g: 'Rest of December', slide: 'dec', col: 1, items: [
      { when: '18 Dec', pid: 'X2326', k: 'arrive', text: 'All parts must be received' },
      { when: 'Late Dec', pid: 'X2294 / X2295', k: 'ship', text: 'Shipment (two weeks late because of open items)' },
      { when: 'Late Dec', pid: 'X2326', k: 'ship', text: 'Shipment (2 modules pending, not critical)' },
      { when: '30 Dec', pid: 'X2332', k: 'arrive', text: '1 machine arrives' },
      { when: 'End Dec', pid: 'X2335', k: 'ship', text: 'Customer requests delivery' },
    ]
  },
  {
    g: 'January 2027', slide: 'jan', col: 0, items: [
      { wasT: '10 Dec', wasG: 1, wasPos: 2, when: '04 Jan', pid: 'X2327 / X2328 / X2329', k: 'slip', text: 'Revised ETD for all three machines (was 10 Dec)' },
      { when: '08 Jan', pid: 'X2337', k: 'due', text: 'Machine delayed to this date (motor design improvement)' },
      { when: '15 Jan', pid: 'X2332', k: 'arrive', text: 'Other 5 machines arrive at NSW' },
      { when: '3rd week', pid: 'X2342', k: 'arrive', text: 'Machine must be at NSW' },
      { when: 'End Jan', pid: 'X2317', k: 'arrive', text: 'X-Gantry actuator ETA' },
      { when: 'End Jan', pid: 'AP-LINE', k: 'ship', text: 'AP – R2343 shipment' },
    ]
  },
  {
    g: 'February 2027', slide: 'jan', col: 1, items: [
      { wasT: 'End Dec', wasG: 2, wasPos: 99, when: 'Early Feb', pid: 'X2317', k: 'slip', text: 'Shipment (was end Dec, held up by the actuator)' },
    ]
  },
  {
    g: 'On hold', slide: 'jan', col: 1, items: [
      { when: '3 months', pid: 'X2308', k: 'due', text: 'Customer has put the project on hold' },
    ]
  },
];
const KIND = { ship: 'Ship', arrive: 'Arrival', due: 'Deadline', slip: 'Slipped', missed: 'Missed' };
const STAGES = {
  design: { name: 'Design & quote', c: 'var(--design)' },
  wait: { name: 'Waiting for parts / machine', c: 'var(--wait)' },
  build: { name: 'Build & QC', c: 'var(--build)' },
  ship: { name: 'Ready to ship', c: 'var(--ship)' },
  hold: { name: 'Parked', c: 'var(--hold)' },
};
const DEPTS = [
  { name: 'Purchasing', tint: '#e8eef9', ic: '#1f5bbd', ico: '<path d="M3 4h2l2.4 10.2a1 1 0 0 0 1 .8h8.8a1 1 0 0 0 1-.8L20 7H6.2"/><circle cx="9" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/>' },
  { name: 'Engineering', tint: '#e3f4f5', ic: '#13a0a8', ico: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-.5-.5-2.5z"/>' },
  { name: 'PMO', tint: '#fef1e2', ic: '#f69320', ico: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>' },
  { name: 'Production', tint: '#eaf6ed', ic: '#008a17', ico: '<path d="M3 20V10l5 3V10l5 3V7l8 4v9z"/><path d="M3 20h18"/>' },
];

// Page 2, Projects by phase. Each project runs through the seven phases in order.
// done: how many phases are complete; pct: how much of the phase after them is complete;
// status: that phase's status (ontrack, risk or delayed); forecast: forecast delivery; slip: forecast minus planned, in days.
// A project with all seven phases done is shipped. Optional detail: name, sector, model, po (PO date), plan and fc
// (planned and forecast window of each phase), disc (design progress by discipline, [name, %]),
// sample: true when plan and fc are placeholders (placeholders to replace);
// demo: true when the whole project is made up (delete it when the real projects are in).
const PHASES = [
  { short: 'Req.', name: 'Customer Requirements' },
  { short: 'Design', name: 'Design' },
  { short: 'BOM', name: 'EBOM to MBOM' },
  { short: 'Purch.', name: 'Purchasing' },
  { short: 'Assy', name: 'Assembly' },
  { short: 'FAT', name: 'Quality & FAT' },
  { short: 'Ship', name: 'Shipping' },
];
const PIPELINE = [
  { id: 'X2605', cust: 'Customer A', pm: 'Aiman', done: 4, pct: 5, status: 'delayed', forecast: '2027-02-04', slip: 16,
    name: 'Inline Underfill Dispenser', sector: 'Semiconductor', model: 'SD1-X', po: '2026-08-28',
    // each phase's planned window and forecast window [start, end], Req. to Ship (read off the project's phase timeline chart)
    plan: [['2026-08-28', '2026-09-07'], ['2026-09-04', '2026-10-16'], ['2026-10-09', '2026-10-23'], ['2026-10-20', '2026-12-01'], ['2026-12-01', '2026-12-29'], ['2026-12-29', '2027-01-12'], ['2027-01-12', '2027-01-19']],
    fc: [['2026-08-28', '2026-09-07'], ['2026-09-04', '2026-10-16'], ['2026-10-25', '2026-11-08'], ['2026-11-05', '2026-12-16'], ['2026-12-16', '2027-01-14'], ['2027-01-14', '2027-01-28'], ['2027-01-28', '2027-02-04']],
    // design progress by discipline (Product Development)
    disc: [['Mechanical (ME team)', 100], ['Electrical (EE team)', 100], ['Software (SW team)', 100]] },
  { id: 'X2608', cust: 'Customer G', pm: 'Hafiz', done: 3, pct: 19, status: 'delayed', forecast: '2027-03-11', slip: 12,
    // SAMPLE phase dates, made up to fit this project's forecast, slip, current phase and % (replace with the real ones, then remove sample)
    sample: true,
    plan: [['2026-09-23', '2026-10-03'], ['2026-10-03', '2026-11-14'], ['2026-11-14', '2026-11-28'], ['2026-11-28', '2027-01-09'], ['2027-01-09', '2027-02-06'], ['2027-02-06', '2027-02-20'], ['2027-02-20', '2027-02-27']],
    fc: [['2026-09-23', '2026-10-07'], ['2026-10-11', '2026-11-22'], ['2026-11-25', '2026-12-09'], ['2026-12-13', '2027-01-23'], ['2027-01-23', '2027-02-19'], ['2027-02-19', '2027-03-04'], ['2027-03-04', '2027-03-11']] },
  { id: 'X2602', cust: 'Customer B', pm: 'Mei Ling', done: 5, pct: 7, status: 'delayed', forecast: '2027-01-07', slip: 10,
    // SAMPLE phase dates, made up to fit this project's forecast, slip, current phase and % (replace with the real ones, then remove sample)
    sample: true,
    plan: [['2026-07-24', '2026-08-03'], ['2026-08-03', '2026-09-14'], ['2026-09-14', '2026-09-28'], ['2026-09-28', '2026-11-09'], ['2026-11-09', '2026-12-07'], ['2026-12-07', '2026-12-21'], ['2026-12-21', '2026-12-28']],
    fc: [['2026-07-24', '2026-08-05'], ['2026-08-07', '2026-09-18'], ['2026-09-21', '2026-10-05'], ['2026-10-07', '2026-11-18'], ['2026-11-20', '2026-12-18'], ['2026-12-20', '2027-01-01'], ['2027-01-01', '2027-01-07']] },
  { id: 'X2611', cust: 'Customer C', pm: 'Ravi', done: 1, pct: 52, status: 'delayed', forecast: '2027-04-12', slip: 9,
    // SAMPLE phase dates, made up to fit this project's forecast, slip, current phase and % (replace with the real ones, then remove sample)
    sample: true,
    plan: [['2026-10-28', '2026-11-07'], ['2026-11-07', '2026-12-19'], ['2026-12-19', '2027-01-02'], ['2027-01-02', '2027-02-13'], ['2027-02-13', '2027-03-13'], ['2027-03-13', '2027-03-27'], ['2027-03-27', '2027-04-03']],
    fc: [['2026-10-28', '2026-11-19'], ['2026-12-01', '2027-01-08'], ['2027-01-08', '2027-01-21'], ['2027-01-21', '2027-02-27'], ['2027-02-27', '2027-03-24'], ['2027-03-24', '2027-04-06'], ['2027-04-06', '2027-04-12']] },
  { id: 'X2614', cust: 'Customer D', pm: 'Mei Ling', done: 2, pct: 40, status: 'ontrack', forecast: '2027-03-26', slip: 0,
    // SAMPLE PROJECT, made up so the On track / At risk / Shipped filters have something to show (delete when real ones are added)
    demo: true, sample: true,
    plan: [['2026-10-20', '2026-10-30'], ['2026-10-30', '2026-12-11'], ['2026-12-11', '2026-12-25'], ['2026-12-25', '2027-02-05'], ['2027-02-05', '2027-03-05'], ['2027-03-05', '2027-03-19'], ['2027-03-19', '2027-03-26']],
    fc: [['2026-10-20', '2026-11-01'], ['2026-11-02', '2026-12-14'], ['2026-12-16', '2026-12-29'], ['2026-12-29', '2027-02-07'], ['2027-02-07', '2027-03-06'], ['2027-03-06', '2027-03-19'], ['2027-03-19', '2027-03-26']] },
  { id: 'X2609', cust: 'Customer E', pm: 'Aiman', done: 4, pct: 35, status: 'risk', forecast: '2027-02-15', slip: 5,
    // SAMPLE PROJECT, made up so the On track / At risk / Shipped filters have something to show (delete when real ones are added)
    demo: true, sample: true,
    plan: [['2026-09-06', '2026-09-16'], ['2026-09-16', '2026-10-28'], ['2026-10-28', '2026-11-11'], ['2026-11-11', '2026-12-23'], ['2026-12-23', '2027-01-20'], ['2027-01-20', '2027-02-03'], ['2027-02-03', '2027-02-10']],
    fc: [['2026-09-06', '2026-09-13'], ['2026-09-10', '2026-10-22'], ['2026-10-18', '2026-11-01'], ['2026-10-29', '2026-12-10'], ['2026-12-07', '2027-01-16'], ['2027-01-16', '2027-02-05'], ['2027-02-05', '2027-02-15']] },
  { id: 'X2615', cust: 'Customer I', pm: 'Ravi', done: 0, pct: 60, status: 'ontrack', forecast: '2027-05-20', slip: 0,
    // SAMPLE PROJECT, made up so the On track / At risk / Shipped filters have something to show (delete when real ones are added)
    demo: true, sample: true,
    plan: [['2026-12-14', '2026-12-24'], ['2026-12-24', '2027-02-04'], ['2027-02-04', '2027-02-18'], ['2027-02-18', '2027-04-01'], ['2027-04-01', '2027-04-29'], ['2027-04-29', '2027-05-13'], ['2027-05-13', '2027-05-20']],
    fc: [['2026-12-15', '2026-12-25'], ['2026-12-25', '2027-02-05'], ['2027-02-05', '2027-02-19'], ['2027-02-19', '2027-04-01'], ['2027-04-01', '2027-04-29'], ['2027-04-29', '2027-05-13'], ['2027-05-13', '2027-05-20']] },
  { id: 'X2617', cust: 'Customer J', pm: 'Hafiz', done: 3, pct: 55, status: 'ontrack', forecast: '2027-02-26', slip: -3,
    // SAMPLE PROJECT, made up so the On track / At risk / Shipped filters have something to show (delete when real ones are added)
    demo: true, sample: true,
    plan: [['2026-09-25', '2026-10-05'], ['2026-10-05', '2026-11-16'], ['2026-11-16', '2026-11-30'], ['2026-11-30', '2027-01-11'], ['2027-01-11', '2027-02-08'], ['2027-02-08', '2027-02-22'], ['2027-02-22', '2027-03-01']],
    fc: [['2026-09-25', '2026-10-05'], ['2026-10-04', '2026-11-15'], ['2026-11-15', '2026-11-29'], ['2026-11-28', '2027-01-09'], ['2027-01-09', '2027-02-05'], ['2027-02-05', '2027-02-19'], ['2027-02-19', '2027-02-26']] },
  { id: 'X2612', cust: 'Customer K', pm: 'Mei Ling', done: 1, pct: 70, status: 'risk', forecast: '2027-04-30', slip: 4,
    // SAMPLE PROJECT, made up so the On track / At risk / Shipped filters have something to show (delete when real ones are added)
    demo: true, sample: true,
    plan: [['2026-11-20', '2026-11-30'], ['2026-11-30', '2027-01-11'], ['2027-01-11', '2027-01-25'], ['2027-01-25', '2027-03-08'], ['2027-03-08', '2027-04-05'], ['2027-04-05', '2027-04-19'], ['2027-04-19', '2027-04-26']],
    fc: [['2026-11-20', '2026-11-24'], ['2026-11-19', '2027-01-04'], ['2027-01-04', '2027-01-19'], ['2027-01-19', '2027-03-07'], ['2027-03-07', '2027-04-07'], ['2027-04-07', '2027-04-22'], ['2027-04-22', '2027-04-30']] },
  { id: 'X2606', cust: 'Customer L', pm: 'Aiman', done: 5, pct: 48, status: 'risk', forecast: '2027-01-15', slip: 6,
    // SAMPLE PROJECT, made up so the On track / At risk / Shipped filters have something to show (delete when real ones are added)
    demo: true, sample: true,
    plan: [['2026-08-05', '2026-08-15'], ['2026-08-15', '2026-09-26'], ['2026-09-26', '2026-10-10'], ['2026-10-10', '2026-11-21'], ['2026-11-21', '2026-12-19'], ['2026-12-19', '2027-01-02'], ['2027-01-02', '2027-01-09']],
    fc: [['2026-08-05', '2026-08-13'], ['2026-08-12', '2026-09-23'], ['2026-09-21', '2026-10-05'], ['2026-10-03', '2026-11-14'], ['2026-11-12', '2026-12-10'], ['2026-12-09', '2027-01-03'], ['2027-01-03', '2027-01-15']] },
  { id: 'X2598', cust: 'Customer F', pm: 'Ravi', done: 7, pct: 0, status: 'ontrack', forecast: '2026-11-20', slip: 3,
    // SAMPLE PROJECT, made up so the On track / At risk / Shipped filters have something to show (delete when real ones are added)
    demo: true, sample: true,
    plan: [['2026-06-13', '2026-06-23'], ['2026-06-23', '2026-08-04'], ['2026-08-04', '2026-08-18'], ['2026-08-18', '2026-09-29'], ['2026-09-29', '2026-10-27'], ['2026-10-27', '2026-11-10'], ['2026-11-10', '2026-11-17']],
    fc: [['2026-06-13', '2026-06-23'], ['2026-06-23', '2026-08-05'], ['2026-08-05', '2026-08-19'], ['2026-08-19', '2026-10-01'], ['2026-10-01', '2026-10-29'], ['2026-10-29', '2026-11-13'], ['2026-11-13', '2026-11-20']] },
  { id: 'X2601', cust: 'Customer H', pm: 'Hafiz', done: 7, pct: 0, status: 'ontrack', forecast: '2026-12-11', slip: 0,
    // SAMPLE PROJECT, made up so the On track / At risk / Shipped filters have something to show (delete when real ones are added)
    demo: true, sample: true,
    plan: [['2026-07-07', '2026-07-17'], ['2026-07-17', '2026-08-28'], ['2026-08-28', '2026-09-11'], ['2026-09-11', '2026-10-23'], ['2026-10-23', '2026-11-20'], ['2026-11-20', '2026-12-04'], ['2026-12-04', '2026-12-11']],
    fc: [['2026-07-07', '2026-07-17'], ['2026-07-17', '2026-08-28'], ['2026-08-28', '2026-09-11'], ['2026-09-11', '2026-10-23'], ['2026-10-23', '2026-11-20'], ['2026-11-20', '2026-12-04'], ['2026-12-04', '2026-12-11']] },
];

// Page 1, Overview: the headline numbers and the health of each phase across the active projects.
// Each phase row adds up to the total: done + ontrack + risk + delayed + todo (not started).
const OVERVIEW = {
  total: 13, note: 'Open POs not yet shipped',
  health: [
    { k: 'ontrack', name: 'On track', n: 6, note: 'Forecast delivery on plan' },
    { k: 'risk', name: 'At risk', n: 3, note: 'Delivery slip 1–7 days' },
    { k: 'delayed', name: 'Delayed', n: 4, note: 'Delivery slip over 7 days' },
  ],
  phases: [
    { name: 'Customer Requirements', done: 13, ontrack: 0, risk: 0, delayed: 0, todo: 0 },
    { name: 'Design', done: 9, ontrack: 3, risk: 0, delayed: 1, todo: 0 },
    { name: 'EBOM to MBOM', done: 9, ontrack: 1, risk: 0, delayed: 0, todo: 3 },
    { name: 'Purchasing', done: 6, ontrack: 1, risk: 1, delayed: 1, todo: 4 },
    { name: 'Assembly', done: 3, ontrack: 1, risk: 1, delayed: 1, todo: 7 },
    { name: 'Quality & FAT', done: 1, ontrack: 0, risk: 1, delayed: 1, todo: 10 },
    { name: 'Shipping', done: 0, ontrack: 1, risk: 0, delayed: 0, todo: 12 },
  ],
};

// Page 3, Team actions. SAMPLE: the weekly deck has no person in charge, priority or due date for its actions yet,
// so these tasks are made up (the page says so). Each team has a colour, its work areas (the next level down)
// and, where the chip says more than the name, a label.
const TEAMS = [
  { k: 'Sales', c: '#7a5cc7', areas: ['Customer requirement details'] },
  { k: 'Product Development', label: 'Product Development (ME/EE/SW)', c: '#13a0a8', areas: ['Mechanical', 'Electrical', 'Software', 'Manufacturing', 'EBOM'] },
  { k: 'PMO', c: '#f69320', areas: ['BOM in ERP', 'Routing in ERP'], note: 'EBOM to MBOM' },
  { k: 'Purchasing', c: '#1f5bbd', areas: ['Parts availability'] },
  { k: 'Production', c: '#008a17', areas: ['Base structure', 'Modules assembly', 'Integration & Wiring', 'Burn-run', 'Accuracy alignment'] },
  { k: 'Quality', c: '#c2417a', areas: ['Buy-off', 'FAT report'] },
  { k: 'Logistics', c: '#5a6b85', areas: ['Customs documents', 'Packing', 'Delivery', 'Arrival'] },
];
// [team, person in charge, their discipline, work area, project, phase, due (days from today, negative = past),
//  high priority, on a critical project, completed, task]
const TASKS = [
  ['Sales', 'Aiman', 'Sales', 'Customer requirement details', 'X2617', 'Customer Requirements', 1, 1, 0, 0, 'Send the quotation revision'],
  ['Sales', 'Siti', 'Sales', 'Customer requirement details', 'X2615', 'Customer Requirements', -4, 0, 0, 0, 'Collect the customer URS'],
  ['Sales', 'Siti', 'Sales', 'Customer requirement details', 'X2615', 'Customer Requirements', 2, 1, 0, 0, 'Get the customer product samples'],
  ['Sales', 'Aiman', 'Sales', 'Customer requirement details', 'X2612', 'Customer Requirements', -10, 0, 0, 1, 'Close the PO terms'],
  ['Sales', 'Aiman', 'Sales', 'Customer requirement details', 'X2617', 'Customer Requirements', -6, 0, 0, 1, 'Agree the machine spec'],
  ['Sales', 'Siti', 'Sales', 'Customer requirement details', 'X2609', 'Customer Requirements', 6, 0, 0, 0, 'Confirm the FAT spec with the customer'],
  ['Product Development', 'Priya', 'Electrical', 'Electrical', 'X2611', 'Design', -8, 1, 0, 0, 'Freeze the PLC I/O list'],
  ['Product Development', 'Hakim', 'Software', 'Software', 'X2611', 'Design', -1, 1, 1, 0, 'Sign off the motion sequence'],
  ['Product Development', 'Daniel', 'Mechanical', 'Mechanical', 'X2610', 'Design', 0, 1, 1, 0, 'Finalise the dispensing head layout'],
  ['Product Development', 'Priya', 'Electrical', 'Electrical', 'X2613', 'Design', 1, 1, 1, 0, 'Release electrical schematic rev B'],
  ['Product Development', 'Hakim', 'Software', 'Software', 'X2605', 'Design', 2, 0, 0, 0, 'Vision recipe for the new tray'],
  ['Product Development', 'Priya', 'Electrical', 'Electrical', 'X2610', 'Design', 2, 1, 1, 0, 'Release the cabinet layout'],
  ['Product Development', 'Daniel', 'Mechanical', 'Mechanical', 'X2608', 'Design', 3, 0, 0, 0, 'Check frame deflection with the new gantry'],
  ['Product Development', 'Daniel', 'Mechanical', 'EBOM', 'X2617', 'Design', 4, 1, 0, 0, 'Release the mechanical EBOM'],
  ['Product Development', 'Hakim', 'Software', 'Software', 'X2614', 'Assembly', 6, 0, 0, 0, 'HMI screens for manual mode'],
  ['Product Development', 'Priya', 'Electrical', 'EBOM', 'X2612', 'Design', -2, 0, 0, 0, 'Add the cable parts to the EBOM'],
  ['Product Development', 'Daniel', 'Mechanical', 'Mechanical', 'X2602', 'Quality & FAT', -3, 1, 1, 1, 'FAT checklist for the mechanism'],
  ['Product Development', 'Hakim', 'Software', 'Software', 'X2602', 'Quality & FAT', -2, 0, 0, 1, 'Fix the alarm reset bug'],
  ['Product Development', 'Daniel', 'Mechanical', 'Mechanical', 'X2609', 'Design', -5, 0, 0, 1, 'Issue the gripper drawings'],
  ['Product Development', 'Daniel', 'Mechanical', 'EBOM', 'X2606', 'Design', -9, 0, 0, 1, 'Release the EBOM for the guarding'],
  ['Product Development', 'Priya', 'Electrical', 'EBOM', 'X2615', 'Design', 9, 0, 0, 0, 'Release the electrical EBOM'],
  ['Product Development', 'Daniel', 'Mechanical', 'Mechanical', 'X2617', 'Design', 12, 0, 0, 0, 'Concept review'],
  ['Product Development', 'Jason', 'Manufacturing', 'Manufacturing', 'X2605', 'Assembly', 1, 1, 1, 0, 'Plan the assembly sequence'],
  ['Product Development', 'Farah', 'Manufacturing', 'Manufacturing', 'X2609', 'Assembly', 3, 0, 0, 0, 'Design the alignment jig'],
  ['Product Development', 'Jason', 'Manufacturing', 'Manufacturing', 'X2602', 'Assembly', -3, 1, 1, 0, 'Work instructions for the module fit-up'],
  ['Product Development', 'Farah', 'Manufacturing', 'Manufacturing', 'X2606', 'Assembly', -6, 0, 0, 1, 'Lifting fixture for the gantry'],
  ['Product Development', 'Jason', 'Manufacturing', 'Manufacturing', 'X2614', 'Assembly', -8, 0, 0, 1, 'Torque list for the base structure'],
  ['Product Development', 'Farah', 'Manufacturing', 'Manufacturing', 'X2612', 'EBOM to MBOM', 8, 0, 0, 0, 'Check the assembly drawings'],
  ['PMO', 'Mei Ling', 'PMO', 'BOM in ERP', 'X2605', 'EBOM to MBOM', 2, 1, 1, 0, 'Convert the EBOM to MBOM in ERP'],
  ['PMO', 'Ravi', 'PMO', 'Routing in ERP', 'X2611', 'EBOM to MBOM', -2, 1, 0, 0, 'Set up the assembly routing in ERP'],
  ['PMO', 'Ravi', 'PMO', 'Routing in ERP', 'X2609', 'EBOM to MBOM', 1, 0, 0, 0, 'Add the wiring steps to the routing'],
  ['PMO', 'Ravi', 'PMO', 'BOM in ERP', 'X2612', 'EBOM to MBOM', 3, 0, 0, 0, 'Load the MBOM for the frame'],
  ['PMO', 'Mei Ling', 'PMO', 'Routing in ERP', 'X2602', 'EBOM to MBOM', -7, 0, 0, 1, 'Routing for the FAT build'],
  ['PMO', 'Mei Ling', 'PMO', 'BOM in ERP', 'X2615', 'EBOM to MBOM', 10, 0, 0, 0, 'Check the MBOM against the spec'],
  ['Purchasing', 'Hafiz', 'Purchasing', 'Parts availability', 'X2608', 'Purchasing', -4, 1, 1, 0, 'Chase the servo motor ETA'],
  ['Purchasing', 'Hafiz', 'Purchasing', 'Parts availability', 'X2605', 'Purchasing', 1, 1, 1, 0, 'Confirm the vacuum pump delivery'],
  ['Purchasing', 'Nora', 'Purchasing', 'Parts availability', 'X2612', 'Purchasing', 0, 1, 0, 0, 'Second quote for the linear guides'],
  ['Purchasing', 'Nora', 'Purchasing', 'Parts availability', 'X2609', 'Purchasing', 3, 0, 0, 0, 'Raise the PO for sensors'],
  ['Purchasing', 'Hafiz', 'Purchasing', 'Parts availability', 'X2606', 'Purchasing', -6, 0, 0, 1, 'Order the extrusion profiles'],
  ['Purchasing', 'Hafiz', 'Purchasing', 'Parts availability', 'X2614', 'Purchasing', -2, 0, 0, 1, 'Pay the deposit for the robot'],
  ['Purchasing', 'Nora', 'Purchasing', 'Parts availability', 'X2611', 'Purchasing', 8, 0, 0, 0, 'Supplier visit for the frame'],
  ['Production', 'Kumar', 'Assembly', 'Base structure', 'X2605', 'Assembly', 1, 1, 1, 0, 'Finish the base frame assembly'],
  ['Production', 'Faizal', 'Wiring', 'Integration & Wiring', 'X2609', 'Assembly', 3, 1, 0, 0, 'Wire the main cabinet'],
  ['Production', 'Kumar', 'Assembly', 'Modules assembly', 'X2602', 'Assembly', -1, 0, 1, 0, 'Fit the pick-and-place module'],
  ['Production', 'Ahmad', 'Testing', 'Burn-run', 'X2606', 'Assembly', 4, 1, 1, 0, 'Start the 48-hour burn-run'],
  ['Production', 'Ahmad', 'Testing', 'Accuracy alignment', 'X2602', 'Assembly', -2, 1, 1, 0, 'Gantry accuracy check'],
  ['Production', 'Kumar', 'Assembly', 'Modules assembly', 'X2609', 'Assembly', 5, 0, 0, 0, 'Assemble the feeder module'],
  ['Production', 'Kumar', 'Assembly', 'Accuracy alignment', 'X2606', 'Assembly', 7, 0, 0, 0, 'Align the turntable'],
  ['Production', 'Faizal', 'Wiring', 'Integration & Wiring', 'X2614', 'Assembly', -9, 0, 0, 1, 'Connect the conveyor I/O'],
  ['Production', 'Kumar', 'Assembly', 'Base structure', 'X2614', 'Assembly', -12, 0, 0, 1, 'Level the base structure'],
  ['Production', 'Ahmad', 'Testing', 'Burn-run', 'X2602', 'Assembly', -5, 0, 0, 1, 'Burn-run of the vision station'],
  ['Quality', 'Grace', 'QC', 'Buy-off', 'X2602', 'Quality & FAT', 0, 1, 1, 0, 'Run the buy-off with the customer'],
  ['Quality', 'Imran', 'QC', 'FAT report', 'X2602', 'Quality & FAT', 2, 1, 1, 0, 'Write the FAT report'],
  ['Quality', 'Grace', 'QC', 'Buy-off', 'X2606', 'Quality & FAT', 6, 0, 0, 0, 'Customer buy-off'],
  ['Quality', 'Imran', 'QC', 'Buy-off', 'X2609', 'Quality & FAT', 9, 0, 0, 0, 'Buy-off checklist'],
  ['Quality', 'Grace', 'QC', 'Buy-off', 'X2606', 'Quality & FAT', -3, 0, 0, 1, 'Internal buy-off before FAT'],
  ['Quality', 'Imran', 'QC', 'FAT report', 'X2601', 'Quality & FAT', -11, 0, 0, 1, 'Issue the FAT report'],
  ['Logistics', 'Wei Jie', 'Logistics', 'Customs documents', 'X2602', 'Shipping', 1, 1, 1, 0, 'Prepare the export permit'],
  ['Logistics', 'Wei Jie', 'Logistics', 'Delivery', 'X2602', 'Shipping', 3, 1, 1, 0, 'Book the forwarder'],
  ['Logistics', 'Zul', 'Logistics', 'Packing', 'X2602', 'Shipping', 4, 0, 1, 0, 'Crate the machine'],
  ['Logistics', 'Wei Jie', 'Logistics', 'Customs documents', 'X2606', 'Shipping', 6, 0, 0, 0, 'Commercial invoice and packing list'],
  ['Logistics', 'Zul', 'Logistics', 'Arrival', 'X2601', 'Shipping', -2, 0, 0, 0, 'Confirm arrival at the customer site'],
  ['Logistics', 'Wei Jie', 'Logistics', 'Delivery', 'X2601', 'Shipping', -12, 0, 0, 1, 'Ship the machine'],
  ['Logistics', 'Zul', 'Logistics', 'Packing', 'X2601', 'Shipping', -14, 0, 0, 1, 'Pack the spare parts kit'],
];

// Page 2, a project's details, RACI tab: who does what for each part of each phase. SAMPLE: the real roles are not in yet.
// One row per part, in PHASES order. Its letters are for the teams in TEAMS order (Sales, Product Development, PMO,
// Purchasing, Production, Quality, Logistics): R does the work, A signs it off, AR both, C consulted, I informed, . no part.
const RACI_CHART = [
  [['Machine spec', 'R C A I I C .'], ['Customer product sample', 'R C A . . C I'], ['Material sample', 'R C A I . C .'], ['Requirement details', 'R C A I C C I'], ['FAT spec', 'C C A . . R .']],
  [['Mechanical', 'C R A I C C .'], ['Electrical', 'C R A I C C .'], ['Software', '. R A . C C .'], ['Manufacturing', '. R A I C C .']],
  [['BOM & Routing in ERP', '. C AR I C . .']],
  [['Parts availability', '. C A R I . .']],
  [['Base structure', '. C A I R C .'], ['Modules assembly', '. C A I R C .'], ['Integration & Wiring', '. C A I R C .'], ['Burn-run', '. C A . R C .'], ['Accuracy alignment', '. C A . R C .']],
  [['Buy-off', 'C C A . C R I'], ['FAT report', 'I C A . C R .']],
  [['Customs documents', 'I . A I . . R'], ['Packing', '. . A . C C R'], ['Delivery', 'C . A . . . R'], ['Arrival', 'C . A . . C R']],
];
