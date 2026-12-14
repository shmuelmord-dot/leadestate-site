/* "03 · ככה זה נראה מבפנים": the leads dashboard, the tenant's billing and the US map, drawn in code so they stay
   sharp at any size. Every number comes from the real dashboard screenshots of one live asset (Gutter Cleaning,
   Knoxville TN: assets/dashboard-leads.jpg and assets/dashboard-tenant.jpg). The 20 pins are the 20 real properties
   of the main site's map (same order and positions). Do not add or round numbers here: they are not samples.
   The old images stay inside each [data-inside] mount as the fallback, and this script replaces them. */
(function () {
  const mounts = document.querySelectorAll('[data-inside]');
  if (!mounts.length) return;

  // ---- the asset (dashboard-leads.jpg) ----
  const K = {
    site: 'Gutter Cleaning · Knoxville, TN',
    months: ["Feb '26", 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'],
    leads: [0, 0, 0, 2, 4, 6, 8, 13, 14],
    clicks: [12, 34, 79, 161, 314, 497, 613, 1104, 1062],
    calls: [null, null, null, 1, 2, 4, 5, 8, 8],
    forms: [null, null, null, 1, 2, 2, 3, 5, 6],
    conv: [null, null, null, '1.2%', '1.3%', '1.2%', '1.3%', '1.2%', '1.3%'],
    latest: [
      ['call', 'Roof debris removal', 'Halls', '3:47 min'],
      ['form', 'Gutter cleaning', 'Karns', 'Quote request'],
      ['call', 'Gutter repair', 'Bearden', '4:46 min'],
      ['call', 'Roof debris removal', 'Halls', '2:30 min'],
      ['form', 'Gutter cleaning', 'Powell', 'Quote request'],
      ['form', 'Gutter repair', 'Karns', 'Quote request'],
    ],
    keywords: [
      [2, 'gutter cleaning knoxville', '480/mo'],
      [3, 'gutter guard install knoxville', '90/mo'],
      [6, 'gutter cleaning near me', '480/mo'],
      [5, 'gutter cleaning knoxville tn', '210/mo'],
      [3, 'best gutter cleaning knoxville', '110/mo'],
      [3, 'downspout repair knoxville', '480/mo'],
    ],
  };

  // ---- the 20 properties: [trade, city, rent $/mo, since, leads/mo] and pin position in % of the map ----
  const SITES = [
    ["ניקוי מרזבים","Knoxville, TN",1000,"ספט׳ 2026",14],
    ["שטיפה בלחץ","Charleston, SC",1075,"אוג׳ 2026",16],
    ["התקנת גדרות","Boise, ID",1150,"יולי 2026",14],
    ["כריתת עצים","Chattanooga, TN",1200,"אוק׳ 2026",14],
    ["בטון ושבילי גישה","Fort Worth, TX",1250,"יוני 2026",20],
    ["הדברה","Jacksonville, FL",1325,"מאי 2026",20],
    ["תיקון דלתות מוסך","Henderson, NV",1400,"אוג׳ 2026",19],
    ["גינון","Greenville, SC",1475,"אפר׳ 2026",22],
    ["חשמלאי","Colorado Springs, CO",1550,"ספט׳ 2026",19],
    ["טיפול בעובש","Baton Rouge, LA",1625,"יוני 2026",20],
    ["צביעת בתים","Nashville, TN",1700,"יולי 2026",22],
    ["איטום מרתפים","Pittsburgh, PA",1800,"מאי 2026",27],
    ["החלפת חלונות","Columbus, GA",1875,"אוג׳ 2026",21],
    ["מיזוג אוויר","Phoenix, AZ",1950,"אפר׳ 2026",26],
    ["אינסטלציה","Charlotte, NC",2050,"יוני 2026",26],
    ["שיפוץ מטבחים","Austin, TX",2150,"מרץ 2026",28],
    ["גגות","Oklahoma City, OK",2200,"יולי 2026",26],
    ["נזקי מים","Orlando, FL",2300,"מאי 2026",27],
    ["תיקון יסודות","Houston, TX",2425,"אפר׳ 2026",30],
    ["מערכות סולאריות","Las Vegas, NV",2500,"מרץ 2026",38],
  ];
  const PINS = [[73.2,57.19],[81.69,67.13],[17.9,25.19],[70.89,61.05],[48.49,71.36],[79.26,76.97],[16.39,53.56],[76.33,60.68],[35.45,47.57],[60.6,79.58],[67.92,57.39],[78.59,38.98],[72.18,70.53],[20.64,64.67],[79.07,58.57],[47.6,80.59],[48.22,61.25],[80.44,83.38],[52.29,82.52],[16.17,52.99]];
  const FEATURED = 0; // Knoxville, the asset above
  const DOTS = 'M64.1 15.4h0M72.6 15.4h0M81.1 15.4h0M47.1 23.9h0M64.1 23.9h0M72.6 23.9h0M81.1 23.9h0M89.6 23.9h0M98.1 23.9h0M106.6 23.9h0M115.1 23.9h0M47.1 32.4h0M55.6 32.4h0M64.1 32.4h0M72.6 32.4h0M81.1 32.4h0M89.6 32.4h0M98.1 32.4h0M106.6 32.4h0M115.1 32.4h0M123.7 32.4h0M132.2 32.4h0M140.7 32.4h0M149.2 32.4h0M157.7 32.4h0M166.2 32.4h0M489.5 32.4h0M498.0 32.4h0M38.6 40.9h0M47.1 40.9h0M55.6 40.9h0M64.1 40.9h0M72.6 40.9h0M81.1 40.9h0M89.6 40.9h0M98.1 40.9h0M106.6 40.9h0M115.1 40.9h0M123.7 40.9h0M132.2 40.9h0M140.7 40.9h0M149.2 40.9h0M157.7 40.9h0M166.2 40.9h0M174.7 40.9h0M183.2 40.9h0M191.7 40.9h0M200.2 40.9h0M208.7 40.9h0M217.2 40.9h0M225.8 40.9h0M234.3 40.9h0M242.8 40.9h0M251.3 40.9h0M259.8 40.9h0M268.3 40.9h0M276.8 40.9h0M489.5 40.9h0M498.0 40.9h0M506.5 40.9h0M38.6 49.4h0M47.1 49.4h0M55.6 49.4h0M64.1 49.4h0M72.6 49.4h0M81.1 49.4h0M89.6 49.4h0M98.1 49.4h0M106.6 49.4h0M115.1 49.4h0M123.7 49.4h0M132.2 49.4h0M140.7 49.4h0M149.2 49.4h0M157.7 49.4h0M166.2 49.4h0M174.7 49.4h0M183.2 49.4h0M191.7 49.4h0M200.2 49.4h0M208.7 49.4h0M217.2 49.4h0M225.8 49.4h0M234.3 49.4h0M242.8 49.4h0M251.3 49.4h0M259.8 49.4h0M268.3 49.4h0M276.8 49.4h0M285.3 49.4h0M293.8 49.4h0M302.3 49.4h0M310.8 49.4h0M319.3 49.4h0M489.5 49.4h0M498.0 49.4h0M506.5 49.4h0M38.6 57.9h0M47.1 57.9h0M55.6 57.9h0M64.1 57.9h0M72.6 57.9h0M81.1 57.9h0M89.6 57.9h0M98.1 57.9h0M106.6 57.9h0M115.1 57.9h0M123.7 57.9h0M132.2 57.9h0M140.7 57.9h0M149.2 57.9h0M157.7 57.9h0M166.2 57.9h0M174.7 57.9h0M183.2 57.9h0M191.7 57.9h0M200.2 57.9h0M208.7 57.9h0M217.2 57.9h0M225.8 57.9h0M234.3 57.9h0M242.8 57.9h0M251.3 57.9h0M259.8 57.9h0M268.3 57.9h0M276.8 57.9h0M285.3 57.9h0M293.8 57.9h0M302.3 57.9h0M310.8 57.9h0M336.4 57.9h0M481.0 57.9h0M489.5 57.9h0M498.0 57.9h0M506.5 57.9h0M30.1 66.4h0M38.6 66.4h0M47.1 66.4h0M55.6 66.4h0M64.1 66.4h0M72.6 66.4h0M81.1 66.4h0M89.6 66.4h0M98.1 66.4h0M106.6 66.4h0M115.1 66.4h0M123.7 66.4h0M132.2 66.4h0M140.7 66.4h0M149.2 66.4h0M157.7 66.4h0M166.2 66.4h0M174.7 66.4h0M183.2 66.4h0M191.7 66.4h0M200.2 66.4h0M208.7 66.4h0M217.2 66.4h0M225.8 66.4h0M234.3 66.4h0M242.8 66.4h0M251.3 66.4h0M259.8 66.4h0M268.3 66.4h0M276.8 66.4h0M285.3 66.4h0M293.8 66.4h0M302.3 66.4h0M310.8 66.4h0M327.9 66.4h0M336.4 66.4h0M344.9 66.4h0M353.4 66.4h0M361.9 66.4h0M370.4 66.4h0M464.0 66.4h0M472.5 66.4h0M481.0 66.4h0M489.5 66.4h0M498.0 66.4h0M30.1 74.9h0M38.6 74.9h0M47.1 74.9h0M55.6 74.9h0M64.1 74.9h0M72.6 74.9h0M81.1 74.9h0M89.6 74.9h0M98.1 74.9h0M106.6 74.9h0M115.1 74.9h0M123.7 74.9h0M132.2 74.9h0M140.7 74.9h0M149.2 74.9h0M157.7 74.9h0M166.2 74.9h0M174.7 74.9h0M183.2 74.9h0M191.7 74.9h0M200.2 74.9h0M208.7 74.9h0M217.2 74.9h0M225.8 74.9h0M234.3 74.9h0M242.8 74.9h0M251.3 74.9h0M259.8 74.9h0M268.3 74.9h0M276.8 74.9h0M285.3 74.9h0M293.8 74.9h0M302.3 74.9h0M310.8 74.9h0M319.3 74.9h0M327.9 74.9h0M336.4 74.9h0M344.9 74.9h0M370.4 74.9h0M447.0 74.9h0M455.5 74.9h0M464.0 74.9h0M472.5 74.9h0M481.0 74.9h0M489.5 74.9h0M21.5 83.4h0M30.1 83.4h0M38.6 83.4h0M47.1 83.4h0M55.6 83.4h0M64.1 83.4h0M72.6 83.4h0M81.1 83.4h0M89.6 83.4h0M98.1 83.4h0M106.6 83.4h0M115.1 83.4h0M123.7 83.4h0M132.2 83.4h0M140.7 83.4h0M149.2 83.4h0M157.7 83.4h0M166.2 83.4h0M174.7 83.4h0M183.2 83.4h0M191.7 83.4h0M200.2 83.4h0M208.7 83.4h0M217.2 83.4h0M225.8 83.4h0M234.3 83.4h0M242.8 83.4h0M251.3 83.4h0M259.8 83.4h0M268.3 83.4h0M276.8 83.4h0M285.3 83.4h0M293.8 83.4h0M302.3 83.4h0M310.8 83.4h0M319.3 83.4h0M327.9 83.4h0M336.4 83.4h0M361.9 83.4h0M370.4 83.4h0M378.9 83.4h0M447.0 83.4h0M455.5 83.4h0M464.0 83.4h0M472.5 83.4h0M481.0 83.4h0M489.5 83.4h0M21.5 92.0h0M30.1 92.0h0M38.6 92.0h0M47.1 92.0h0M55.6 92.0h0M64.1 92.0h0M72.6 92.0h0M81.1 92.0h0M89.6 92.0h0M98.1 92.0h0M106.6 92.0h0M115.1 92.0h0M123.7 92.0h0M132.2 92.0h0M140.7 92.0h0M149.2 92.0h0M157.7 92.0h0M166.2 92.0h0M174.7 92.0h0M183.2 92.0h0M191.7 92.0h0M200.2 92.0h0M208.7 92.0h0M217.2 92.0h0M225.8 92.0h0M234.3 92.0h0M242.8 92.0h0M251.3 92.0h0M259.8 92.0h0M268.3 92.0h0M276.8 92.0h0M285.3 92.0h0M293.8 92.0h0M302.3 92.0h0M310.8 92.0h0M319.3 92.0h0M327.9 92.0h0M336.4 92.0h0M344.9 92.0h0M361.9 92.0h0M370.4 92.0h0M378.9 92.0h0M447.0 92.0h0M455.5 92.0h0M464.0 92.0h0M472.5 92.0h0M481.0 92.0h0M489.5 92.0h0M21.5 100.5h0M30.1 100.5h0M38.6 100.5h0M47.1 100.5h0M55.6 100.5h0M64.1 100.5h0M72.6 100.5h0M81.1 100.5h0M89.6 100.5h0M98.1 100.5h0M106.6 100.5h0M115.1 100.5h0M123.7 100.5h0M132.2 100.5h0M140.7 100.5h0M149.2 100.5h0M157.7 100.5h0M166.2 100.5h0M174.7 100.5h0M183.2 100.5h0M191.7 100.5h0M200.2 100.5h0M208.7 100.5h0M217.2 100.5h0M225.8 100.5h0M234.3 100.5h0M242.8 100.5h0M251.3 100.5h0M259.8 100.5h0M268.3 100.5h0M276.8 100.5h0M285.3 100.5h0M293.8 100.5h0M302.3 100.5h0M310.8 100.5h0M319.3 100.5h0M327.9 100.5h0M336.4 100.5h0M361.9 100.5h0M370.4 100.5h0M378.9 100.5h0M387.4 100.5h0M430.0 100.5h0M438.5 100.5h0M447.0 100.5h0M455.5 100.5h0M464.0 100.5h0M472.5 100.5h0M481.0 100.5h0M489.5 100.5h0M21.5 109.0h0M30.1 109.0h0M38.6 109.0h0M47.1 109.0h0M55.6 109.0h0M64.1 109.0h0M72.6 109.0h0M81.1 109.0h0M89.6 109.0h0M98.1 109.0h0M106.6 109.0h0M115.1 109.0h0M123.7 109.0h0M132.2 109.0h0M140.7 109.0h0M149.2 109.0h0M157.7 109.0h0M166.2 109.0h0M174.7 109.0h0M183.2 109.0h0M191.7 109.0h0M200.2 109.0h0M208.7 109.0h0M217.2 109.0h0M225.8 109.0h0M234.3 109.0h0M242.8 109.0h0M251.3 109.0h0M259.8 109.0h0M268.3 109.0h0M276.8 109.0h0M285.3 109.0h0M293.8 109.0h0M302.3 109.0h0M310.8 109.0h0M319.3 109.0h0M327.9 109.0h0M336.4 109.0h0M361.9 109.0h0M370.4 109.0h0M378.9 109.0h0M387.4 109.0h0M421.4 109.0h0M430.0 109.0h0M438.5 109.0h0M447.0 109.0h0M455.5 109.0h0M464.0 109.0h0M472.5 109.0h0M21.5 117.5h0M30.1 117.5h0M38.6 117.5h0M47.1 117.5h0M55.6 117.5h0M64.1 117.5h0M72.6 117.5h0M81.1 117.5h0M89.6 117.5h0M98.1 117.5h0M106.6 117.5h0M115.1 117.5h0M123.7 117.5h0M132.2 117.5h0M140.7 117.5h0M149.2 117.5h0M157.7 117.5h0M166.2 117.5h0M174.7 117.5h0M183.2 117.5h0M191.7 117.5h0M200.2 117.5h0M208.7 117.5h0M217.2 117.5h0M225.8 117.5h0M234.3 117.5h0M242.8 117.5h0M251.3 117.5h0M259.8 117.5h0M268.3 117.5h0M276.8 117.5h0M285.3 117.5h0M293.8 117.5h0M302.3 117.5h0M310.8 117.5h0M319.3 117.5h0M327.9 117.5h0M336.4 117.5h0M361.9 117.5h0M370.4 117.5h0M378.9 117.5h0M404.4 117.5h0M412.9 117.5h0M421.4 117.5h0M430.0 117.5h0M438.5 117.5h0M447.0 117.5h0M455.5 117.5h0M464.0 117.5h0M472.5 117.5h0M21.5 126.0h0M30.1 126.0h0M38.6 126.0h0M47.1 126.0h0M55.6 126.0h0M64.1 126.0h0M72.6 126.0h0M81.1 126.0h0M89.6 126.0h0M98.1 126.0h0M106.6 126.0h0M115.1 126.0h0M123.7 126.0h0M132.2 126.0h0M140.7 126.0h0M149.2 126.0h0M157.7 126.0h0M166.2 126.0h0M174.7 126.0h0M183.2 126.0h0M191.7 126.0h0M200.2 126.0h0M208.7 126.0h0M217.2 126.0h0M225.8 126.0h0M234.3 126.0h0M242.8 126.0h0M251.3 126.0h0M259.8 126.0h0M268.3 126.0h0M276.8 126.0h0M285.3 126.0h0M293.8 126.0h0M302.3 126.0h0M310.8 126.0h0M319.3 126.0h0M327.9 126.0h0M336.4 126.0h0M344.9 126.0h0M353.4 126.0h0M361.9 126.0h0M370.4 126.0h0M378.9 126.0h0M387.4 126.0h0M395.9 126.0h0M404.4 126.0h0M412.9 126.0h0M421.4 126.0h0M430.0 126.0h0M438.5 126.0h0M447.0 126.0h0M455.5 126.0h0M464.0 126.0h0M472.5 126.0h0M21.5 134.5h0M30.1 134.5h0M38.6 134.5h0M47.1 134.5h0M55.6 134.5h0M64.1 134.5h0M72.6 134.5h0M81.1 134.5h0M89.6 134.5h0M98.1 134.5h0M106.6 134.5h0M115.1 134.5h0M123.7 134.5h0M132.2 134.5h0M140.7 134.5h0M149.2 134.5h0M157.7 134.5h0M166.2 134.5h0M174.7 134.5h0M183.2 134.5h0M191.7 134.5h0M200.2 134.5h0M208.7 134.5h0M217.2 134.5h0M225.8 134.5h0M234.3 134.5h0M242.8 134.5h0M251.3 134.5h0M259.8 134.5h0M268.3 134.5h0M276.8 134.5h0M285.3 134.5h0M293.8 134.5h0M302.3 134.5h0M310.8 134.5h0M319.3 134.5h0M327.9 134.5h0M336.4 134.5h0M344.9 134.5h0M353.4 134.5h0M361.9 134.5h0M370.4 134.5h0M378.9 134.5h0M387.4 134.5h0M395.9 134.5h0M404.4 134.5h0M412.9 134.5h0M421.4 134.5h0M430.0 134.5h0M438.5 134.5h0M447.0 134.5h0M455.5 134.5h0M464.0 134.5h0M21.5 143.0h0M30.1 143.0h0M38.6 143.0h0M47.1 143.0h0M55.6 143.0h0M64.1 143.0h0M72.6 143.0h0M81.1 143.0h0M89.6 143.0h0M98.1 143.0h0M106.6 143.0h0M115.1 143.0h0M123.7 143.0h0M132.2 143.0h0M140.7 143.0h0M149.2 143.0h0M157.7 143.0h0M166.2 143.0h0M174.7 143.0h0M183.2 143.0h0M191.7 143.0h0M200.2 143.0h0M208.7 143.0h0M217.2 143.0h0M225.8 143.0h0M234.3 143.0h0M242.8 143.0h0M251.3 143.0h0M259.8 143.0h0M268.3 143.0h0M276.8 143.0h0M285.3 143.0h0M293.8 143.0h0M302.3 143.0h0M310.8 143.0h0M319.3 143.0h0M327.9 143.0h0M336.4 143.0h0M344.9 143.0h0M353.4 143.0h0M361.9 143.0h0M370.4 143.0h0M378.9 143.0h0M387.4 143.0h0M395.9 143.0h0M404.4 143.0h0M412.9 143.0h0M421.4 143.0h0M430.0 143.0h0M438.5 143.0h0M447.0 143.0h0M455.5 143.0h0M464.0 143.0h0M30.1 151.5h0M38.6 151.5h0M47.1 151.5h0M55.6 151.5h0M64.1 151.5h0M72.6 151.5h0M81.1 151.5h0M89.6 151.5h0M98.1 151.5h0M106.6 151.5h0M115.1 151.5h0M123.7 151.5h0M132.2 151.5h0M140.7 151.5h0M149.2 151.5h0M157.7 151.5h0M166.2 151.5h0M174.7 151.5h0M183.2 151.5h0M191.7 151.5h0M200.2 151.5h0M208.7 151.5h0M217.2 151.5h0M225.8 151.5h0M234.3 151.5h0M242.8 151.5h0M251.3 151.5h0M259.8 151.5h0M268.3 151.5h0M276.8 151.5h0M285.3 151.5h0M293.8 151.5h0M302.3 151.5h0M310.8 151.5h0M319.3 151.5h0M327.9 151.5h0M336.4 151.5h0M344.9 151.5h0M353.4 151.5h0M361.9 151.5h0M370.4 151.5h0M378.9 151.5h0M387.4 151.5h0M395.9 151.5h0M404.4 151.5h0M412.9 151.5h0M421.4 151.5h0M430.0 151.5h0M438.5 151.5h0M447.0 151.5h0M455.5 151.5h0M464.0 151.5h0M30.1 160.0h0M38.6 160.0h0M47.1 160.0h0M55.6 160.0h0M64.1 160.0h0M72.6 160.0h0M81.1 160.0h0M89.6 160.0h0M98.1 160.0h0M106.6 160.0h0M115.1 160.0h0M123.7 160.0h0M132.2 160.0h0M140.7 160.0h0M149.2 160.0h0M157.7 160.0h0M166.2 160.0h0M174.7 160.0h0M183.2 160.0h0M191.7 160.0h0M200.2 160.0h0M208.7 160.0h0M217.2 160.0h0M225.8 160.0h0M234.3 160.0h0M242.8 160.0h0M251.3 160.0h0M259.8 160.0h0M268.3 160.0h0M276.8 160.0h0M285.3 160.0h0M293.8 160.0h0M302.3 160.0h0M310.8 160.0h0M319.3 160.0h0M327.9 160.0h0M336.4 160.0h0M344.9 160.0h0M353.4 160.0h0M361.9 160.0h0M370.4 160.0h0M378.9 160.0h0M387.4 160.0h0M395.9 160.0h0M404.4 160.0h0M412.9 160.0h0M421.4 160.0h0M430.0 160.0h0M438.5 160.0h0M447.0 160.0h0M455.5 160.0h0M464.0 160.0h0M30.1 168.5h0M38.6 168.5h0M47.1 168.5h0M55.6 168.5h0M64.1 168.5h0M72.6 168.5h0M81.1 168.5h0M89.6 168.5h0M98.1 168.5h0M106.6 168.5h0M115.1 168.5h0M123.7 168.5h0M132.2 168.5h0M140.7 168.5h0M149.2 168.5h0M157.7 168.5h0M166.2 168.5h0M174.7 168.5h0M183.2 168.5h0M191.7 168.5h0M200.2 168.5h0M208.7 168.5h0M217.2 168.5h0M225.8 168.5h0M234.3 168.5h0M242.8 168.5h0M251.3 168.5h0M259.8 168.5h0M268.3 168.5h0M276.8 168.5h0M285.3 168.5h0M293.8 168.5h0M302.3 168.5h0M310.8 168.5h0M319.3 168.5h0M327.9 168.5h0M336.4 168.5h0M344.9 168.5h0M353.4 168.5h0M361.9 168.5h0M370.4 168.5h0M378.9 168.5h0M387.4 168.5h0M395.9 168.5h0M404.4 168.5h0M412.9 168.5h0M421.4 168.5h0M430.0 168.5h0M438.5 168.5h0M447.0 168.5h0M455.5 168.5h0M464.0 168.5h0M38.6 177.0h0M47.1 177.0h0M55.6 177.0h0M64.1 177.0h0M72.6 177.0h0M81.1 177.0h0M89.6 177.0h0M98.1 177.0h0M106.6 177.0h0M115.1 177.0h0M123.7 177.0h0M132.2 177.0h0M140.7 177.0h0M149.2 177.0h0M157.7 177.0h0M166.2 177.0h0M174.7 177.0h0M183.2 177.0h0M191.7 177.0h0M200.2 177.0h0M208.7 177.0h0M217.2 177.0h0M225.8 177.0h0M234.3 177.0h0M242.8 177.0h0M251.3 177.0h0M259.8 177.0h0M268.3 177.0h0M276.8 177.0h0M285.3 177.0h0M293.8 177.0h0M302.3 177.0h0M310.8 177.0h0M319.3 177.0h0M327.9 177.0h0M336.4 177.0h0M344.9 177.0h0M353.4 177.0h0M361.9 177.0h0M370.4 177.0h0M378.9 177.0h0M387.4 177.0h0M395.9 177.0h0M404.4 177.0h0M412.9 177.0h0M421.4 177.0h0M430.0 177.0h0M438.5 177.0h0M447.0 177.0h0M455.5 177.0h0M38.6 185.5h0M47.1 185.5h0M55.6 185.5h0M64.1 185.5h0M72.6 185.5h0M81.1 185.5h0M89.6 185.5h0M98.1 185.5h0M106.6 185.5h0M115.1 185.5h0M123.7 185.5h0M132.2 185.5h0M140.7 185.5h0M149.2 185.5h0M157.7 185.5h0M166.2 185.5h0M174.7 185.5h0M183.2 185.5h0M191.7 185.5h0M200.2 185.5h0M208.7 185.5h0M217.2 185.5h0M225.8 185.5h0M234.3 185.5h0M242.8 185.5h0M251.3 185.5h0M259.8 185.5h0M268.3 185.5h0M276.8 185.5h0M285.3 185.5h0M293.8 185.5h0M302.3 185.5h0M310.8 185.5h0M319.3 185.5h0M327.9 185.5h0M336.4 185.5h0M344.9 185.5h0M353.4 185.5h0M361.9 185.5h0M370.4 185.5h0M378.9 185.5h0M387.4 185.5h0M395.9 185.5h0M404.4 185.5h0M412.9 185.5h0M421.4 185.5h0M430.0 185.5h0M438.5 185.5h0M447.0 185.5h0M455.5 185.5h0M464.0 185.5h0M47.1 194.0h0M55.6 194.0h0M64.1 194.0h0M72.6 194.0h0M81.1 194.0h0M89.6 194.0h0M98.1 194.0h0M106.6 194.0h0M115.1 194.0h0M123.7 194.0h0M132.2 194.0h0M140.7 194.0h0M149.2 194.0h0M157.7 194.0h0M166.2 194.0h0M174.7 194.0h0M183.2 194.0h0M191.7 194.0h0M200.2 194.0h0M208.7 194.0h0M217.2 194.0h0M225.8 194.0h0M234.3 194.0h0M242.8 194.0h0M251.3 194.0h0M259.8 194.0h0M268.3 194.0h0M276.8 194.0h0M285.3 194.0h0M293.8 194.0h0M302.3 194.0h0M310.8 194.0h0M319.3 194.0h0M327.9 194.0h0M336.4 194.0h0M344.9 194.0h0M353.4 194.0h0M361.9 194.0h0M370.4 194.0h0M378.9 194.0h0M387.4 194.0h0M395.9 194.0h0M404.4 194.0h0M412.9 194.0h0M421.4 194.0h0M430.0 194.0h0M438.5 194.0h0M447.0 194.0h0M455.5 194.0h0M464.0 194.0h0M55.6 202.5h0M64.1 202.5h0M72.6 202.5h0M81.1 202.5h0M89.6 202.5h0M98.1 202.5h0M106.6 202.5h0M115.1 202.5h0M123.7 202.5h0M132.2 202.5h0M140.7 202.5h0M149.2 202.5h0M157.7 202.5h0M166.2 202.5h0M174.7 202.5h0M183.2 202.5h0M191.7 202.5h0M200.2 202.5h0M208.7 202.5h0M217.2 202.5h0M225.8 202.5h0M234.3 202.5h0M242.8 202.5h0M251.3 202.5h0M259.8 202.5h0M268.3 202.5h0M276.8 202.5h0M285.3 202.5h0M293.8 202.5h0M302.3 202.5h0M310.8 202.5h0M319.3 202.5h0M327.9 202.5h0M336.4 202.5h0M344.9 202.5h0M353.4 202.5h0M361.9 202.5h0M370.4 202.5h0M378.9 202.5h0M387.4 202.5h0M395.9 202.5h0M404.4 202.5h0M412.9 202.5h0M421.4 202.5h0M430.0 202.5h0M438.5 202.5h0M447.0 202.5h0M64.1 211.0h0M72.6 211.0h0M81.1 211.0h0M89.6 211.0h0M98.1 211.0h0M106.6 211.0h0M115.1 211.0h0M123.7 211.0h0M132.2 211.0h0M140.7 211.0h0M149.2 211.0h0M157.7 211.0h0M166.2 211.0h0M174.7 211.0h0M183.2 211.0h0M191.7 211.0h0M200.2 211.0h0M208.7 211.0h0M217.2 211.0h0M225.8 211.0h0M234.3 211.0h0M242.8 211.0h0M251.3 211.0h0M259.8 211.0h0M268.3 211.0h0M276.8 211.0h0M285.3 211.0h0M293.8 211.0h0M302.3 211.0h0M310.8 211.0h0M319.3 211.0h0M327.9 211.0h0M336.4 211.0h0M344.9 211.0h0M353.4 211.0h0M361.9 211.0h0M370.4 211.0h0M378.9 211.0h0M387.4 211.0h0M395.9 211.0h0M404.4 211.0h0M412.9 211.0h0M421.4 211.0h0M430.0 211.0h0M438.5 211.0h0M81.1 219.5h0M89.6 219.5h0M98.1 219.5h0M106.6 219.5h0M115.1 219.5h0M123.7 219.5h0M132.2 219.5h0M140.7 219.5h0M149.2 219.5h0M157.7 219.5h0M166.2 219.5h0M174.7 219.5h0M183.2 219.5h0M191.7 219.5h0M200.2 219.5h0M208.7 219.5h0M217.2 219.5h0M225.8 219.5h0M234.3 219.5h0M242.8 219.5h0M251.3 219.5h0M259.8 219.5h0M268.3 219.5h0M276.8 219.5h0M285.3 219.5h0M293.8 219.5h0M302.3 219.5h0M310.8 219.5h0M319.3 219.5h0M327.9 219.5h0M336.4 219.5h0M344.9 219.5h0M353.4 219.5h0M361.9 219.5h0M370.4 219.5h0M378.9 219.5h0M387.4 219.5h0M395.9 219.5h0M404.4 219.5h0M412.9 219.5h0M421.4 219.5h0M430.0 219.5h0M98.1 228.0h0M106.6 228.0h0M115.1 228.0h0M123.7 228.0h0M132.2 228.0h0M140.7 228.0h0M149.2 228.0h0M157.7 228.0h0M166.2 228.0h0M174.7 228.0h0M183.2 228.0h0M191.7 228.0h0M200.2 228.0h0M208.7 228.0h0M217.2 228.0h0M225.8 228.0h0M234.3 228.0h0M242.8 228.0h0M251.3 228.0h0M259.8 228.0h0M268.3 228.0h0M276.8 228.0h0M285.3 228.0h0M293.8 228.0h0M302.3 228.0h0M310.8 228.0h0M319.3 228.0h0M327.9 228.0h0M336.4 228.0h0M344.9 228.0h0M353.4 228.0h0M361.9 228.0h0M370.4 228.0h0M378.9 228.0h0M387.4 228.0h0M395.9 228.0h0M404.4 228.0h0M412.9 228.0h0M421.4 228.0h0M430.0 228.0h0M106.6 236.5h0M115.1 236.5h0M123.7 236.5h0M132.2 236.5h0M140.7 236.5h0M149.2 236.5h0M157.7 236.5h0M166.2 236.5h0M174.7 236.5h0M183.2 236.5h0M191.7 236.5h0M200.2 236.5h0M208.7 236.5h0M217.2 236.5h0M225.8 236.5h0M234.3 236.5h0M242.8 236.5h0M251.3 236.5h0M259.8 236.5h0M268.3 236.5h0M276.8 236.5h0M285.3 236.5h0M293.8 236.5h0M302.3 236.5h0M310.8 236.5h0M319.3 236.5h0M327.9 236.5h0M336.4 236.5h0M344.9 236.5h0M353.4 236.5h0M361.9 236.5h0M370.4 236.5h0M378.9 236.5h0M387.4 236.5h0M395.9 236.5h0M404.4 236.5h0M412.9 236.5h0M421.4 236.5h0M132.2 245.0h0M140.7 245.0h0M166.2 245.0h0M174.7 245.0h0M183.2 245.0h0M191.7 245.0h0M200.2 245.0h0M208.7 245.0h0M217.2 245.0h0M225.8 245.0h0M234.3 245.0h0M242.8 245.0h0M251.3 245.0h0M259.8 245.0h0M268.3 245.0h0M276.8 245.0h0M285.3 245.0h0M293.8 245.0h0M302.3 245.0h0M310.8 245.0h0M319.3 245.0h0M327.9 245.0h0M336.4 245.0h0M344.9 245.0h0M353.4 245.0h0M361.9 245.0h0M370.4 245.0h0M378.9 245.0h0M387.4 245.0h0M395.9 245.0h0M404.4 245.0h0M412.9 245.0h0M421.4 245.0h0M174.7 253.5h0M183.2 253.5h0M191.7 253.5h0M200.2 253.5h0M208.7 253.5h0M217.2 253.5h0M225.8 253.5h0M234.3 253.5h0M242.8 253.5h0M251.3 253.5h0M259.8 253.5h0M268.3 253.5h0M276.8 253.5h0M285.3 253.5h0M293.8 253.5h0M302.3 253.5h0M310.8 253.5h0M319.3 253.5h0M327.9 253.5h0M336.4 253.5h0M344.9 253.5h0M353.4 253.5h0M361.9 253.5h0M370.4 253.5h0M378.9 253.5h0M387.4 253.5h0M395.9 253.5h0M404.4 253.5h0M412.9 253.5h0M183.2 262.0h0M191.7 262.0h0M200.2 262.0h0M208.7 262.0h0M217.2 262.0h0M225.8 262.0h0M234.3 262.0h0M242.8 262.0h0M251.3 262.0h0M259.8 262.0h0M268.3 262.0h0M276.8 262.0h0M285.3 262.0h0M293.8 262.0h0M302.3 262.0h0M310.8 262.0h0M319.3 262.0h0M327.9 262.0h0M336.4 262.0h0M344.9 262.0h0M353.4 262.0h0M361.9 262.0h0M378.9 262.0h0M387.4 262.0h0M395.9 262.0h0M404.4 262.0h0M412.9 262.0h0M183.2 270.5h0M191.7 270.5h0M200.2 270.5h0M208.7 270.5h0M217.2 270.5h0M225.8 270.5h0M234.3 270.5h0M242.8 270.5h0M251.3 270.5h0M259.8 270.5h0M268.3 270.5h0M285.3 270.5h0M293.8 270.5h0M302.3 270.5h0M310.8 270.5h0M319.3 270.5h0M327.9 270.5h0M336.4 270.5h0M412.9 270.5h0M421.4 270.5h0M430.0 270.5h0M191.7 279.0h0M225.8 279.0h0M234.3 279.0h0M242.8 279.0h0M251.3 279.0h0M259.8 279.0h0M268.3 279.0h0M285.3 279.0h0M327.9 279.0h0M344.9 279.0h0M421.4 279.0h0M225.8 287.5h0M234.3 287.5h0M242.8 287.5h0M251.3 287.5h0M259.8 287.5h0M268.3 287.5h0M421.4 287.5h0M430.0 287.5h0M438.5 287.5h0M234.3 296.0h0M242.8 296.0h0M251.3 296.0h0M259.8 296.0h0M421.4 296.0h0M430.0 296.0h0M438.5 296.0h0M234.3 304.5h0M242.8 304.5h0M251.3 304.5h0M430.0 304.5h0M438.5 304.5h0M242.8 313.0h0M251.3 313.0h0M438.5 313.0h0';

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const money = (n) => '$' + n.toLocaleString('en-US');
  const num = (to, opt) => {
    const o = opt || {};
    const dec = o.dec || 0;
    const shown = (o.pre || '') + to.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + (o.suf || '');
    return '<span class="ins-n" data-to="' + to + '" data-from="' + (o.from || 0) + '" data-dec="' + dec + '" data-pre="' + esc(o.pre || '') + '" data-suf="' + esc(o.suf || '') + '">' + shown + '</span>';
  };
  const PHONE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.46.57 3.6a1 1 0 0 1-.25 1z"/></svg>';
  const FORM = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h9l5 5v13H6zM14 3v6h6M9 13h8M9 17h6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';

  // ---- 1 · the leads dashboard ----
  function dashboard() {
    const max = 20; // the chart's scale tops at the 15–20 target
    const cmax = 1200;
    const n = K.months.length;
    const pts = K.clicks.map((c, i) => ((i + 0.5) / n * 100).toFixed(2) + ',' + (100 - c / cmax * 100).toFixed(2)).join(' ');
    const bars = K.leads.map((v, i) => {
      const h = v / max * 100;
      const tag = i === 3 ? '<span class="ins-tag">First lead · May 12</span><span class="ins-guide"></span>' : i === 7 ? '<span class="ins-tag ok">Rented · $1,000/mo</span><span class="ins-guide ok"></span>' : '';
      return '<div class="ins-col" style="--i:' + i + ';--h:' + h + '%">' + tag + '<b>' + v + '</b><i style="height:' + h + '%"' + (v ? '' : ' class="z"') + '></i><span class="ins-m">' + K.months[i] + '</span></div>';
    }).join('');
    const dots = '<s style="left:' + ((n - 0.5) / n * 100) + '%;bottom:' + (K.clicks[n - 1] / cmax * 100) + '%"></s>';
    const rows = K.months.map((m, i) => '<tr><td>' + (i === 0 ? 'Feb 2026' : m + ' 2026') + '</td><td>' + K.clicks[i].toLocaleString('en-US') + '</td><td>' + (K.calls[i] == null ? '–' : K.calls[i]) + '</td><td>' + (K.forms[i] == null ? '–' : K.forms[i]) + '</td><td class="' + (K.leads[i] ? 'g' : '') + '">' + K.leads[i] + '</td><td>' + (K.conv[i] || '–') + '</td></tr>').join('');
    const latest = K.latest.map((l, i) => '<li style="--i:' + i + '"' + (i === 0 ? ' class="new"' : '') + '><span class="ins-ic ' + l[0] + '">' + (l[0] === 'call' ? PHONE : FORM) + '</span><span class="ins-lt"><b>' + l[1] + '</b><small>' + l[2] + ' · (865) •••-••••</small></span><span class="ins-lr">' + (l[0] === 'call' ? 'Call · ' + l[3] : l[3]) + '</span></li>').join('');
    const kws = K.keywords.map((k, i) => '<li style="--i:' + i + '"><span class="ins-pos' + (k[0] <= 3 ? ' top' : '') + '">' + k[0] + '</span><span class="ins-kw">' + k[1] + '</span><span class="ins-vol">' + k[2] + '</span></li>').join('');
    return '' +
      '<div class="ins-win" dir="ltr">' +
        '<div class="ins-bar"><span class="ins-dots"><i></i><i></i><i></i></span>' +
          '<span class="ins-title"><b>Organic Lead Performance</b><small>' + K.site + '<span class="ins-wide"> · Google organic search only · no paid ads</span></small></span>' +
          '<span class="ins-live"><i></i>Site live · 9 months</span></div>' +
        '<div class="ins-body">' +
          '<div class="ins-kpis">' +
            '<div class="ins-kpi rent"><span>Site rented</span><strong>' + num(1000, { pre: '$' }) + '<em>/mo</em></strong><small>Local business · since Sep 14, 2026</small></div>' +
            '<div class="ins-kpi"><span>Leads · October</span><strong>' + num(14) + '</strong><small class="up">▲ 8% vs September</small></div>' +
            '<div class="ins-kpi"><span>Total leads since launch</span><strong>' + num(47) + '</strong><small>First lead on day 98</small></div>' +
            '<div class="ins-kpi"><span>Organic clicks · October</span><strong>' + num(1062) + '</strong><small class="dn">▼ 4% vs September</small></div>' +
            '<div class="ins-kpi"><span>Avg. Google position</span><strong>' + num(5.6, { from: 58, dec: 1 }) + '</strong><small class="up">▲ from 58 at launch</small></div>' +
          '</div>' +
          '<div class="ins-row">' +
            '<div class="ins-card ins-chart"><div class="ins-h"><b>Leads by month</b><span class="ins-legend"><i class="lb"></i>Leads (calls + forms)<i class="lc"></i>Organic clicks</span></div>' +
              '<div class="ins-plot" role="img" aria-label="Leads by month, February to October 2026: 0, 0, 0, 2, 4, 6, 8, 13, 14. Organic clicks: 12 to 1,062.">' +
                '<div class="ins-target"><span>Target 15–20</span></div>' +
                '<div class="ins-line"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="' + pts + '" vector-effect="non-scaling-stroke"/></svg>' + dots + '<em style="bottom:' + (1062 / cmax * 100) + '%">1,062 clicks</em></div>' +
                '<div class="ins-cols">' + bars + '</div>' +
              '</div></div>' +
            '<div class="ins-card ins-leads"><div class="ins-h"><b>Latest leads</b><span class="ins-live sm"><i></i>Live</span></div><ul>' + latest + '</ul></div>' +
          '</div>' +
          '<div class="ins-row">' +
            '<div class="ins-card ins-table"><div class="ins-h"><b>Monthly breakdown · last 9 months</b></div><table><thead><tr><th>Month</th><th>Clicks</th><th>Calls</th><th>Forms</th><th>Leads</th><th>Conv.</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
            '<div class="ins-card ins-kws"><div class="ins-h"><b>Top keywords</b><span class="ins-mut">Google position</span></div><ul>' + kws + '</ul></div>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  // ---- 2 · the tenant's billing (dashboard-tenant.jpg) ----
  function billing() {
    // Dec '25 .. Nov '26 = 11 steps; the rent starts on Sep 14 (step 9.45)
    const x = (m) => (m / 11 * 100).toFixed(2);
    const on = x(9.45);
    const line = '0,98 ' + on + ',98 ' + on + ',33 100,33';
    const pays = ['Nov 14', 'Oct 14', 'Sep 14'].map((d, i) => '<li style="--i:' + i + '"><b>$1,000.00</b><span class="ins-ok">Succeeded</span><span class="ins-card4"><i>VISA</i>•••• 8602 · ' + d + '</span></li>').join('');
    return '' +
      '<div class="ins-card ins-bill" dir="ltr">' +
        '<div class="ins-h"><b>Billing overview</b><span class="ins-mut">Last 12 months</span></div>' +
        '<div class="ins-mrr"><span>MRR</span><strong>' + num(1000, { pre: '$', dec: 2 }) + '</strong><small><em>+$1,000.00</em> vs $0.00 previous period</small></div>' +
        '<div class="ins-step"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon points="' + on + ',100 ' + on + ',33 100,33 100,100"/><polyline points="' + line + '" vector-effect="non-scaling-stroke"/></svg><s></s>' +
          '<div class="ins-ax"><span>Dec \'25</span><span>Feb</span><span>Apr</span><span>Jun</span><span>Aug</span><span>Oct</span><span>Nov</span></div></div>' +
        '<div class="ins-sub"><span><b>Lead website · Gutter Cleaning, Knoxville TN</b><small>Created Sep 14, 2026 · next invoice Dec 14, 2026</small></span><span class="ins-act">Active</span><b class="ins-amt">$1,000.00 / mo</b></div>' +
        '<div class="ins-stats"><div><span>Active subscribers</span><b>1</b><small>Since Sep 14, 2026</small></div><div><span>Churn rate</span><b>0.00%</b><small>No cancellations</small></div><div><span>Net volume</span><b>$3,000.00</b><small>3 payments · 0 failed</small></div></div>' +
        '<div class="ins-h sm"><b>Recent payments</b></div><ul class="ins-pays">' + pays + '</ul>' +
      '</div>';
  }

  // ---- 3 · the US map with the 20 properties ----
  function map() {
    const pins = SITES.map((s, i) => {
      const p = PINS[i];
      const label = s[0] + ' · ' + s[1] + ' · ' + money(s[2]) + ' לחודש';
      return '<button type="button" class="ins-pin' + (i === FEATURED ? ' on' : '') + '" style="left:' + p[0] + '%;top:' + (p[1] + 1.2) + '%;--d:' + ((i * 0.37) % 3).toFixed(2) + 's" data-i="' + i + '" aria-label="' + esc(label) + '"></button>';
    }).join('');
    const f = SITES[FEATURED], fp = PINS[FEATURED];
    return '' +
      '<div class="ins-card ins-map">' +
        '<div class="ins-us"><svg viewBox="0 0 536 326" aria-hidden="true"><path d="' + DOTS + '"/></svg>' + pins +
          '<span class="ins-flag" style="left:' + fp[0] + '%;top:' + (fp[1] + 1.2) + '%" dir="rtl"><b dir="ltr">' + money(f[2]) + '/mo</b> · ' + esc(f[0]) + '</span>' +
          '<span class="ins-tip" hidden></span></div>' +
        '<div class="ins-mst"><div><b class="mono">20</b><span>שווקים</span></div><div><b class="mono">20</b><span>תחומים</span></div><div><b class="mono ok">$1,000–$2,500</b><span>שכירות חודשית</span></div></div>' +
      '</div>';
  }

  const html = '' +
    '<figure class="ins-fig ins-fig-dash">' + dashboard() + '<figcaption>דשבורד לידים מהאתר החי</figcaption></figure>' +
    '<div class="ins-pair">' +
      '<figure class="ins-fig">' + billing() + '<figcaption>חיובי שוכר</figcaption></figure>' +
      '<figure class="ins-fig">' + map() + '<figcaption>מפת ארה״ב. הנכס המסומן בירוק.</figcaption></figure>' +
    '</div>';

  const still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  function count(el) {
    const to = parseFloat(el.dataset.to), from = parseFloat(el.dataset.from), dec = +el.dataset.dec;
    const fmt = (v) => el.dataset.pre + v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + el.dataset.suf;
    const t0 = performance.now(), dur = 1400;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur);
      el.textContent = fmt(from + (to - from) * ease(k));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function wire(root) {
    // reveal each block when it scrolls in: bars grow, lines draw, numbers count
    const blocks = root.querySelectorAll('.ins-win, .ins-bill, .ins-map');
    if (still || !('IntersectionObserver' in window)) {
      blocks.forEach((b) => b.classList.add('in'));
    } else {
      root.querySelectorAll('.ins-n').forEach((el) => {
        const dec = +el.dataset.dec;
        el.textContent = el.dataset.pre + parseFloat(el.dataset.from).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + el.dataset.suf;
      });
      const io = new IntersectionObserver((es) => es.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        e.target.classList.add('in');
        e.target.querySelectorAll('.ins-n').forEach(count);
      }), { rootMargin: '0px 0px -18% 0px' });
      blocks.forEach((b) => io.observe(b));
    }

    // map: tap or hover a pin to see that property
    const us = root.querySelector('.ins-us');
    const tip = root.querySelector('.ins-tip');
    let tipFor = -1;
    const show = (pin) => {
      const i = +pin.dataset.i;
      if (i === FEATURED) { tip.hidden = true; tipFor = -1; return; }
      const s = SITES[i];
      tip.innerHTML = '<b>' + esc(s[0]) + '</b><span dir="ltr">' + esc(s[1]) + '</span><em dir="ltr">' + money(s[2]) + '/mo</em>';
      tip.style.left = pin.style.left;
      tip.style.top = pin.style.top;
      tip.classList.toggle('flip', parseFloat(pin.style.top) < 30);
      tip.hidden = false;
      tipFor = i;
      root.querySelectorAll('.ins-pin.hot').forEach((p) => p.classList.remove('hot'));
      pin.classList.add('hot');
    };
    const hide = () => { tip.hidden = true; tipFor = -1; root.querySelectorAll('.ins-pin.hot').forEach((p) => p.classList.remove('hot')); };
    us.addEventListener('click', (e) => {
      const pin = e.target.closest('.ins-pin');
      if (!pin) return hide();
      if (+pin.dataset.i === tipFor) hide(); else show(pin);
    });
    us.addEventListener('pointerover', (e) => { const pin = e.target.closest('.ins-pin'); if (pin && e.pointerType === 'mouse') show(pin); });
    us.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hide(); });
  }

  mounts.forEach((m) => { m.innerHTML = html; m.classList.add('ins-on'); wire(m); });
})();
