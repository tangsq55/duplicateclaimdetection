/*
  Project status data
  ------------------------------------------------------------------
  This is the only file to change each week. The dashboard
  (project-dashboard.html) reads everything from window.PROJECT_DATA.
  Later, the system's database/API can return this same shape.

  Source: Communication Meeting – Project Updates, 07/12/2026, Rev R00, released by WK
*/
window.PROJECT_DATA = {
  update: { date: '2026-12-07', label: 'Mon 07 Dec 2026', week: 50, rev: 'R00', releasedBy: 'WK',
            source: 'Communication Meeting – Project Updates' },

  // stage = where the project is now: design | wait | build | ship | hold
  projects: [
    {id:'AP-LINE', cust:'IN', stage:'build', crit:true, status:'Critical', remarks:'Priority list: R2343, R2339, R2357, R2358. QC to focus on the highest priority for the items under R2343. Please make sure to finish checking all of the items under these projects by the end of the week.'},
    {id:'X2318', cust:'G', stage:'ship', today:true, status:'Pending Shipment', remarks:'Packing and Shipment on 07/12/2026 (Today)'},
    {id:'X2320', cust:'G', stage:'ship', today:true, status:'Pending Shipment', remarks:'Packing and Shipment on 07/12/2026 (Today)'},
    {id:'X2294 / X2295', cust:'UCD', stage:'build', crit:true, status:'Critical + Delay', remarks:'Attention from engineer is needed for closing open item. Should close all the open item by 24/11 - (Delay 2 weeks for EUV)'},
    {id:'X2332', cust:'AT&S', stage:'wait', crit:true, status:'Critical', remarks:'1 machine will arrive on 30-Dec. The other 5 machines will arrive at NSW on 15-Jan. Will be shipped by sets. Pending ETA (Purchasing)'},
    {id:'X2317', cust:'PTI', stage:'wait', crit:true, status:'Pulled in', remarks:'Tentative shipment on end of Dec. Due to long lead item (actuator for the X-Gantry. ETA would arrive on end of Jan. This would delay the timeline from end of Dec to early Feb)'},
    {id:'X2282', cust:'K', stage:'design', crit:true, status:'Critical', remarks:'Pending customer direction on machine model and specs'},
    {id:'X2303', cust:'CEL', stage:'wait', crit:true, status:'Critical', remarks:'In-Progress, Closing the open item from supplier site. ETD to be confirmed by this week.'},
    {id:'X2327 / X2328 / X2329', cust:'HN', stage:'wait', status:'Waiting machine', remarks:'Pending machine and parts arrival. ETD: 10/12. New revised ETD all for three machines are 04/01/2027.'},
    {id:'X2308', cust:'Zpl', stage:'hold', status:'On Hold', remarks:'Customer to on-hold the project for 3 Month'},
    {id:'X2312', cust:'Nuk', stage:'wait', status:'Waiting parts', remarks:'Pending green light to deliver the machine after buyoff dispensing'},
    {id:'X2087', sub:'SO204080', cust:'Sy', stage:'ship', status:'Pending Shipment', remarks:'FAT complete. Pending Shipment (Customer Arrange)'},
    {id:'X2325', cust:'TIEM', stage:'wait', status:'Waiting parts', remarks:'Granite arrived, production to start assemble. Purchasing to expedite the part included B2288.'},
    {id:'X2326', cust:'ADI', stage:'wait', status:'Waiting parts', remarks:'Purchasing to expedite the parts before 18/12. All parts need to received before that'},
    {id:'X2330', cust:'ETS', stage:'wait', status:'Waiting parts', remarks:'Production assemble - In progress, missing parts'},
    {id:'X2335', cust:'TICL', stage:'wait', status:'Waiting parts', remarks:'In progress part received.'},
    {id:'X2336', cust:'Osr', stage:'wait', status:'Waiting parts', remarks:'Pending parts arrival.'},
    {id:'X2337', cust:'Med', stage:'design', status:'Pending design', remarks:'Machine delays to 8 of January. Design improvement on the motor.'},
    {id:'X2322', cust:'NSWAPP', stage:'build', status:'Production assembly', remarks:'Module arrived. Production to proceed with the machine assembly.'},
    {id:'X2315', cust:'NSW', stage:'hold', status:'Low priority', remarks:'PO issued. Pending module arrival.'},
    {id:'R2387', cust:'R&D', stage:'design', status:'Design phase', remarks:'SD2X in design phase.'},
    {id:'X2338', cust:'Lyten', stage:'wait', status:'Waiting parts', remarks:'Pending parts arrival'},
    {id:'X2339', cust:'Magic Leap', stage:'design', status:'Design phase', remarks:'BOM release this week. Purchasing to provide ETA for the parts already purchased'},
    {id:'X2340', cust:'NSWAPP', stage:'design', status:'Pending Quotation', remarks:'Pending machine quotation, need to be issued out by this week'},
    {id:'X2341', cust:'Phn', stage:'wait', crit:true, status:'Pending parts', remarks:'Purchasing to expedite all the part include B2290, BOM masterlist for LUL need to PR on Monday'},
    {id:'X2342', cust:'NSWAPP', stage:'design', status:'Design phase & Testing phase', remarks:'Machine need to be at NSW by the third week of January 2027. In the meanwhile, testing for plasma and AOI need to be done concurrently by using R&D in house machine. Pending AOI final candidate and mounting design.'},
  ],

  // The deck's slide is titled "6 actions needed this week" but lists these 7.
  actions: [
    {pid:'AP-LINE', owners:['Purchasing'], text:'Purchasing to focus on AP - R2343'},
    {pid:'X2317', owners:['Purchasing'], text:'Purchasing to expedite the ETA for the gantry actuator'},
    {pid:'X2294 / X2295', owners:['Purchasing','Engineering'], text:'Bring in open-item parts, two weeks delay'},
    {pid:'X2303', owners:['Purchasing','PMO'], text:'Procurement to update part lead time & PMO to update revised delivery date.'},
    {pid:'X2325', owners:['Purchasing','Production'], text:'Purchasing to follow up part ETA. Assembly – In Progress'},
    {pid:'X2326', owners:['Engineering'], text:'Work on Structure Design'},
    {pid:'X2335', owners:['Purchasing'], text:'Customer request to delivery by End Of December, Expedite & Update Parts Status'},
  ],

  // kind: ship | arrive | due | slip | missed      group cls: late | now | (blank)
  schedule: [
    {group:'Overdue', cls:'late', items:[
      {when:'24 Nov', pid:'X2294 / X2295', kind:'missed', text:'Target to close all open items has passed (2-week EUV delay)'},
    ]},
    {group:'Today', cls:'now', items:[
      {when:'07 Dec', pid:'X2318', kind:'ship', text:'Packing and shipment'},
      {when:'07 Dec', pid:'X2320', kind:'ship', text:'Packing and shipment'},
    ]},
    {group:'By Friday 11 Dec', cls:'now', items:[
      {when:'By Fri', pid:'AP-LINE', kind:'due', text:'QC to finish checking all R2343 / R2339 / R2357 / R2358 items'},
      {when:'By Fri', pid:'X2303', kind:'due', text:'ETD to be confirmed'},
      {when:'By Fri', pid:'X2339', kind:'due', text:'BOM release'},
      {when:'By Fri', pid:'X2340', kind:'due', text:'Machine quotation to be issued'},
    ]},
    {group:'Rest of December', items:[
      {when:'18 Dec', pid:'X2326', kind:'arrive', text:'All parts must be received'},
      {when:'Late Dec', pid:'X2294 / X2295', kind:'ship', text:'Shipment (two weeks late because of open items)'},
      {when:'Late Dec', pid:'X2326', kind:'ship', text:'Shipment (2 modules pending, not critical)'},
      {when:'30 Dec', pid:'X2332', kind:'arrive', text:'1 machine arrives'},
      {when:'End Dec', pid:'X2335', kind:'ship', text:'Customer requests delivery'},
    ]},
    {group:'January 2027', items:[
      {when:'04 Jan', pid:'X2327 / X2328 / X2329', kind:'slip', text:'Revised ETD for all three machines (was 10 Dec)'},
      {when:'08 Jan', pid:'X2337', kind:'due', text:'Machine delayed to this date (motor design improvement)'},
      {when:'15 Jan', pid:'X2332', kind:'arrive', text:'Other 5 machines arrive at NSW'},
      {when:'3rd week', pid:'X2342', kind:'arrive', text:'Machine must be at NSW'},
      {when:'End Jan', pid:'X2317', kind:'arrive', text:'X-Gantry actuator ETA'},
      {when:'End Jan', pid:'AP-LINE', kind:'ship', text:'AP – R2343 shipment'},
    ]},
    {group:'February 2027', items:[
      {when:'Early Feb', pid:'X2317', kind:'slip', text:'Shipment (was end Dec, held up by the actuator)'},
    ]},
  ],
};
