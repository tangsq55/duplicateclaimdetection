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
