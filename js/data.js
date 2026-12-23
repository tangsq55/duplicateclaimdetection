/* Project data from the weekly meeting deck: projects, actions, dates, stages, departments. */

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

// Page 1, Overview: its numbers are counted from PIPELINE (the projects not yet shipped), so pages 1 and 2 always agree.
// Here only the words: what the total is, and what each health state means.
const OVERVIEW = {
  note: 'Open POs not yet shipped',
  health: [
    { k: 'ontrack', name: 'On track', note: 'Forecast delivery on plan' },
    { k: 'risk', name: 'At risk', note: 'Delivery slip 1–7 days' },
    { k: 'delayed', name: 'Delayed', note: 'Delivery slip over 7 days' },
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
// [team, person in charge, their discipline, work area, project (an id in PIPELINE), phase, due date,
//  high priority, completed, task]. An open task is in its project's current phase or the next one; PMO tasks are the project's PM.
// A task is on a critical project when its project is Delayed on page 2 (worked out, not typed here).
const TASKS = [
  ['Sales', 'Aiman', 'Sales', 'Customer requirement details', 'X2615', 'Customer Requirements', '2026-12-24', 1, 0, 'Send the quotation revision'],
  ['Sales', 'Siti', 'Sales', 'Customer requirement details', 'X2615', 'Customer Requirements', '2026-12-19', 0, 0, 'Collect the customer URS'],
  ['Sales', 'Siti', 'Sales', 'Customer requirement details', 'X2615', 'Customer Requirements', '2026-12-25', 1, 0, 'Get the customer product samples'],
  ['Sales', 'Aiman', 'Sales', 'Customer requirement details', 'X2612', 'Customer Requirements', '2026-12-13', 0, 1, 'Close the PO terms'],
  ['Sales', 'Aiman', 'Sales', 'Customer requirement details', 'X2617', 'Customer Requirements', '2026-12-17', 0, 1, 'Agree the machine spec'],
  ['Sales', 'Siti', 'Sales', 'Customer requirement details', 'X2615', 'Customer Requirements', '2026-12-29', 0, 0, 'Confirm the FAT spec with the customer'],
  ['Product Development', 'Priya', 'Electrical', 'Electrical', 'X2611', 'Design', '2026-12-15', 1, 0, 'Freeze the PLC I/O list'],
  ['Product Development', 'Hakim', 'Software', 'Software', 'X2611', 'Design', '2026-12-22', 1, 0, 'Sign off the motion sequence'],
  ['Product Development', 'Daniel', 'Mechanical', 'Mechanical', 'X2611', 'Design', '2026-12-23', 1, 0, 'Finalise the dispensing head layout'],
  ['Product Development', 'Priya', 'Electrical', 'Electrical', 'X2612', 'Design', '2026-12-24', 1, 0, 'Release electrical schematic rev B'],
  ['Product Development', 'Hakim', 'Software', 'Software', 'X2612', 'Design', '2026-12-25', 0, 0, 'Vision recipe for the new tray'],
  ['Product Development', 'Priya', 'Electrical', 'Electrical', 'X2611', 'Design', '2026-12-25', 1, 0, 'Release the cabinet layout'],
  ['Product Development', 'Daniel', 'Mechanical', 'Mechanical', 'X2611', 'Design', '2026-12-26', 0, 0, 'Check frame deflection with the new gantry'],
  ['Product Development', 'Daniel', 'Mechanical', 'EBOM', 'X2612', 'Design', '2026-12-27', 1, 0, 'Release the mechanical EBOM'],
  ['Product Development', 'Hakim', 'Software', 'Software', 'X2609', 'Assembly', '2026-12-29', 0, 0, 'HMI screens for manual mode'],
  ['Product Development', 'Priya', 'Electrical', 'EBOM', 'X2612', 'Design', '2026-12-21', 0, 0, 'Add the cable parts to the EBOM'],
  ['Product Development', 'Daniel', 'Mechanical', 'Mechanical', 'X2602', 'Quality & FAT', '2026-12-20', 1, 1, 'FAT checklist for the mechanism'],
  ['Product Development', 'Hakim', 'Software', 'Software', 'X2602', 'Quality & FAT', '2026-12-21', 0, 1, 'Fix the alarm reset bug'],
  ['Product Development', 'Daniel', 'Mechanical', 'Mechanical', 'X2609', 'Design', '2026-12-18', 0, 1, 'Issue the gripper drawings'],
  ['Product Development', 'Daniel', 'Mechanical', 'EBOM', 'X2606', 'Design', '2026-12-14', 0, 1, 'Release the EBOM for the guarding'],
  ['Product Development', 'Priya', 'Electrical', 'EBOM', 'X2615', 'Design', '2027-01-01', 0, 0, 'Release the electrical EBOM'],
  ['Product Development', 'Daniel', 'Mechanical', 'Mechanical', 'X2615', 'Design', '2027-01-04', 0, 0, 'Concept review'],
  ['Product Development', 'Jason', 'Manufacturing', 'Manufacturing', 'X2605', 'Assembly', '2026-12-24', 1, 0, 'Plan the assembly sequence'],
  ['Product Development', 'Farah', 'Manufacturing', 'Manufacturing', 'X2609', 'Assembly', '2026-12-26', 0, 0, 'Design the alignment jig'],
  ['Product Development', 'Jason', 'Manufacturing', 'Manufacturing', 'X2605', 'Assembly', '2026-12-20', 1, 0, 'Work instructions for the module fit-up'],
  ['Product Development', 'Farah', 'Manufacturing', 'Manufacturing', 'X2606', 'Assembly', '2026-12-17', 0, 1, 'Lifting fixture for the gantry'],
  ['Product Development', 'Jason', 'Manufacturing', 'Manufacturing', 'X2606', 'Assembly', '2026-12-15', 0, 1, 'Torque list for the base structure'],
  ['Product Development', 'Farah', 'Manufacturing', 'Manufacturing', 'X2612', 'EBOM to MBOM', '2026-12-31', 0, 0, 'Check the assembly drawings'],
  ['PMO', 'Mei Ling', 'PMO', 'BOM in ERP', 'X2614', 'EBOM to MBOM', '2026-12-25', 1, 0, 'Convert the EBOM to MBOM in ERP'],
  ['PMO', 'Ravi', 'PMO', 'Routing in ERP', 'X2611', 'EBOM to MBOM', '2026-12-21', 1, 0, 'Set up the assembly routing in ERP'],
  ['PMO', 'Ravi', 'PMO', 'Routing in ERP', 'X2611', 'EBOM to MBOM', '2026-12-24', 0, 0, 'Add the wiring steps to the routing'],
  ['PMO', 'Mei Ling', 'PMO', 'BOM in ERP', 'X2612', 'EBOM to MBOM', '2026-12-26', 0, 0, 'Load the MBOM for the frame'],
  ['PMO', 'Mei Ling', 'PMO', 'Routing in ERP', 'X2602', 'EBOM to MBOM', '2026-12-16', 0, 1, 'Routing for the FAT build'],
  ['PMO', 'Mei Ling', 'PMO', 'BOM in ERP', 'X2614', 'EBOM to MBOM', '2027-01-02', 0, 0, 'Check the MBOM against the spec'],
  ['Purchasing', 'Hafiz', 'Purchasing', 'Parts availability', 'X2608', 'Purchasing', '2026-12-19', 1, 0, 'Chase the servo motor ETA'],
  ['Purchasing', 'Hafiz', 'Purchasing', 'Parts availability', 'X2608', 'Purchasing', '2026-12-24', 1, 0, 'Confirm the vacuum pump delivery'],
  ['Purchasing', 'Nora', 'Purchasing', 'Parts availability', 'X2608', 'Purchasing', '2026-12-23', 1, 0, 'Second quote for the linear guides'],
  ['Purchasing', 'Nora', 'Purchasing', 'Parts availability', 'X2617', 'Purchasing', '2026-12-26', 0, 0, 'Raise the PO for sensors'],
  ['Purchasing', 'Hafiz', 'Purchasing', 'Parts availability', 'X2606', 'Purchasing', '2026-12-17', 0, 1, 'Order the extrusion profiles'],
  ['Purchasing', 'Hafiz', 'Purchasing', 'Parts availability', 'X2617', 'Purchasing', '2026-12-21', 0, 1, 'Pay the deposit for the robot'],
  ['Purchasing', 'Nora', 'Purchasing', 'Parts availability', 'X2617', 'Purchasing', '2026-12-31', 0, 0, 'Supplier visit for the frame'],
  ['Production', 'Kumar', 'Assembly', 'Base structure', 'X2605', 'Assembly', '2026-12-24', 1, 0, 'Finish the base frame assembly'],
  ['Production', 'Faizal', 'Wiring', 'Integration & Wiring', 'X2609', 'Assembly', '2026-12-26', 1, 0, 'Wire the main cabinet'],
  ['Production', 'Kumar', 'Assembly', 'Modules assembly', 'X2605', 'Assembly', '2026-12-22', 0, 0, 'Fit the pick-and-place module'],
  ['Production', 'Ahmad', 'Testing', 'Burn-run', 'X2605', 'Assembly', '2026-12-27', 1, 0, 'Start the 48-hour burn-run'],
  ['Production', 'Ahmad', 'Testing', 'Accuracy alignment', 'X2609', 'Assembly', '2026-12-21', 1, 0, 'Gantry accuracy check'],
  ['Production', 'Kumar', 'Assembly', 'Modules assembly', 'X2609', 'Assembly', '2026-12-28', 0, 0, 'Assemble the feeder module'],
  ['Production', 'Kumar', 'Assembly', 'Accuracy alignment', 'X2609', 'Assembly', '2026-12-30', 0, 0, 'Align the turntable'],
  ['Production', 'Faizal', 'Wiring', 'Integration & Wiring', 'X2606', 'Assembly', '2026-12-14', 0, 1, 'Connect the conveyor I/O'],
  ['Production', 'Kumar', 'Assembly', 'Base structure', 'X2602', 'Assembly', '2026-12-11', 0, 1, 'Level the base structure'],
  ['Production', 'Ahmad', 'Testing', 'Burn-run', 'X2602', 'Assembly', '2026-12-18', 0, 1, 'Burn-run of the vision station'],
  ['Quality', 'Grace', 'QC', 'Buy-off', 'X2602', 'Quality & FAT', '2026-12-23', 1, 0, 'Run the buy-off with the customer'],
  ['Quality', 'Imran', 'QC', 'FAT report', 'X2602', 'Quality & FAT', '2026-12-25', 1, 0, 'Write the FAT report'],
  ['Quality', 'Grace', 'QC', 'Buy-off', 'X2606', 'Quality & FAT', '2026-12-29', 0, 0, 'Customer buy-off'],
  ['Quality', 'Imran', 'QC', 'Buy-off', 'X2609', 'Quality & FAT', '2027-01-01', 0, 0, 'Buy-off checklist'],
  ['Quality', 'Grace', 'QC', 'Buy-off', 'X2606', 'Quality & FAT', '2026-12-20', 0, 1, 'Internal buy-off before FAT'],
  ['Quality', 'Imran', 'QC', 'FAT report', 'X2601', 'Quality & FAT', '2026-12-12', 0, 1, 'Issue the FAT report'],
  ['Logistics', 'Wei Jie', 'Logistics', 'Customs documents', 'X2602', 'Shipping', '2026-12-24', 1, 0, 'Prepare the export permit'],
  ['Logistics', 'Wei Jie', 'Logistics', 'Delivery', 'X2602', 'Shipping', '2026-12-26', 1, 0, 'Book the forwarder'],
  ['Logistics', 'Zul', 'Logistics', 'Packing', 'X2602', 'Shipping', '2026-12-27', 0, 0, 'Crate the machine'],
  ['Logistics', 'Wei Jie', 'Logistics', 'Customs documents', 'X2606', 'Shipping', '2026-12-29', 0, 0, 'Commercial invoice and packing list'],
  ['Logistics', 'Zul', 'Logistics', 'Arrival', 'X2601', 'Shipping', '2026-12-21', 0, 1, 'Confirm arrival at the customer site'],
  ['Logistics', 'Wei Jie', 'Logistics', 'Delivery', 'X2601', 'Shipping', '2026-12-11', 0, 1, 'Ship the machine'],
  ['Logistics', 'Zul', 'Logistics', 'Packing', 'X2601', 'Shipping', '2026-12-09', 0, 1, 'Pack the spare parts kit'],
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
