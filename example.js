// Display groups for regional IANA zones and their aliases (tzdb 2026f).
// Named geographic zones outside these groups use grams, kilograms and kcal.
const regionalZones = {
  kilojoules: `
    Africa/Johannesburg Antarctica/Macquarie Antarctica/South_Pole Asia/Chongqing Asia/Chungking
    Asia/Harbin Asia/Kashgar Asia/Shanghai Asia/Urumqi Australia/ACT Australia/Adelaide
    Australia/Brisbane Australia/Broken_Hill Australia/Canberra Australia/Currie Australia/Darwin
    Australia/Eucla Australia/Hobart Australia/LHI Australia/Lindeman Australia/Lord_Howe
    Australia/Melbourne Australia/NSW Australia/North Australia/Perth Australia/Queensland
    Australia/South Australia/Sydney Australia/Tasmania Australia/Victoria Australia/West
    Australia/Yancowinna NZ NZ-CHAT PRC Pacific/Auckland Pacific/Chatham
  `,
  us: `
    America/Adak America/Anchorage America/Atka America/Boise America/Chicago America/Denver
    America/Detroit America/Fort_Wayne America/Indiana/Indianapolis America/Indiana/Knox
    America/Indiana/Marengo America/Indiana/Petersburg America/Indiana/Tell_City America/Indiana/Vevay
    America/Indiana/Vincennes America/Indiana/Winamac America/Indianapolis America/Juneau
    America/Kentucky/Louisville America/Kentucky/Monticello America/Knox_IN America/Los_Angeles
    America/Louisville America/Menominee America/Metlakatla America/New_York America/Nome
    America/North_Dakota/Beulah America/North_Dakota/Center America/North_Dakota/New_Salem
    America/Phoenix America/Puerto_Rico America/Shiprock America/Sitka America/St_Thomas America/Virgin
    America/Yakutat Navajo Pacific/Guam Pacific/Honolulu Pacific/Johnston Pacific/Midway
    Pacific/Pago_Pago Pacific/Saipan Pacific/Samoa Pacific/Wake US/Alaska US/Aleutian US/Arizona
    US/Central US/East-Indiana US/Eastern US/Hawaii US/Indiana-Starke US/Michigan US/Mountain US/Pacific
    US/Samoa
  `,
  canada: `
    America/Atikokan America/Blanc-Sablon America/Cambridge_Bay America/Creston America/Dawson
    America/Dawson_Creek America/Edmonton America/Fort_Nelson America/Glace_Bay America/Goose_Bay
    America/Halifax America/Inuvik America/Iqaluit America/Moncton America/Montreal America/Nipigon
    America/Pangnirtung America/Rainy_River America/Rankin_Inlet America/Regina America/Resolute
    America/St_Johns America/Swift_Current America/Thunder_Bay America/Toronto America/Vancouver
    America/Whitehorse America/Winnipeg America/Yellowknife Canada/Atlantic Canada/Central
    Canada/Eastern Canada/Mountain Canada/Newfoundland Canada/Pacific Canada/Saskatchewan Canada/Yukon
  `,
  pounds: `
    Asia/Hong_Kong Hongkong
  `,
  stones: `
    Eire Europe/Belfast Europe/Dublin Europe/Guernsey Europe/Isle_of_Man Europe/Jersey Europe/London GB
    GB-Eire
  `,
};
const zoneProfiles = new Map();
for (const [profile, names] of Object.entries(regionalZones)) {
  for (const zone of names.trim().split(/\s+/)) zoneProfiles.set(zone, profile);
}

const countryProfiles = {
  US: 'us', AS: 'us', GU: 'us', MP: 'us', PR: 'us', VI: 'us', UM: 'us',
  GB: 'stones', IE: 'stones', GG: 'stones', IM: 'stones', JE: 'stones',
  CA: 'canada', HK: 'pounds', AU: 'kilojoules', NZ: 'kilojoules', ZA: 'kilojoules', CN: 'kilojoules',
};

function regionProfile(zone, languages) {
  if (zoneProfiles.has(zone)) return zoneProfiles.get(zone);
  if (/^(Africa|America|Antarctica|Arctic|Asia|Atlantic|Australia|Europe|Indian|Pacific)\//.test(zone)) {
    return 'metric';
  }
  // UTC and fixed offsets do not identify a region. Prefer an explicit locale region.
  const locales = languages.map(language => new Intl.Locale(language));
  const region = locales.find(locale => locale.region)?.region ?? locales[0]?.maximize().region;
  return countryProfiles[region] ?? 'metric';
}

// Calculations always use the same food portions and diary, regardless of display units.
const target = 2300;
const earlierMeals = 1223;
const kcalPerGram = { chicken: 1.65, rice: 1.3, broccoli: 0.345 };
const gramsPerOunce = 28.349523125;
const kgPerPound = 0.45359237;
const kJPerKcal = 4.184;
const example = document.querySelector('#example');
const editor = example.querySelector('.edit');
const foods = Array.from(editor.querySelectorAll('select'));
const total = example.querySelector('[data-meal-total]');
const logged = example.querySelector('[data-logged]');
const remaining = example.querySelector('[data-remaining]');
const targetLabel = example.querySelector('[data-target]');
const chart = document.querySelector('.chart');
const picture = chart.querySelector('picture');
const screenshot = picture.querySelector('img');
const canvas = chart.querySelector('canvas');
const originalDescription = screenshot.alt;
const originalWeight = chart.dataset.averageKg + ' kg';
let profile;
let integer;
let decimal;

function weightLabel(kg) {
  const lb = kg / kgPerPound;
  if (profile === 'us' || profile === 'pounds') return decimal.format(lb) + ' lb';
  if (profile === 'stones') {
    const tenthsOfPound = Math.round(lb * 10);
    const stones = Math.floor(tenthsOfPound / 140);
    return integer.format(stones) + ' st ' + decimal.format((tenthsOfPound % 140) / 10) + ' lb';
  }
  return decimal.format(kg) + ' kg';
}

function showRegionalChart() {
  if (!canvas) return;
  const label = weightLabel(Number(chart.dataset.averageKg));
  const description = originalDescription.replace(originalWeight, label);
  screenshot.alt = description;
  if (!screenshot.complete || !screenshot.naturalWidth) return;
  const context = canvas.getContext('2d');
  if (label === originalWeight || !context) {
    if (!context) screenshot.alt = originalDescription;
    canvas.hidden = true;
    picture.removeAttribute('aria-hidden');
    return;
  }

  // Keep the actual app screenshot and trend. Copy a blank strip of the same
  // screenshot over its numeric readout, then typeset the local equivalent.
  context.drawImage(screenshot, 0, 0, canvas.width, canvas.height);
  context.drawImage(screenshot, 420, 155, 3, 102, 25, 155, 685, 102);
  const dark = screenshot.currentSrc.endsWith('weight-dark.webp');
  context.fillStyle = dark ? '#f1f7ec' : '#183e2c';
  context.font = dark ? 'bold 64px system-ui, sans-serif' : 'bold 68px Georgia, serif';
  context.fillText(label, 37, 230);
  canvas.setAttribute('aria-label', description);
  picture.setAttribute('aria-hidden', 'true');
  canvas.hidden = false;
}

function updateEstimate() {
  const meal = foods.reduce((sum, field) => sum + Math.round(Number(field.value) * kcalPerGram[field.dataset.food]), 0);
  const day = earlierMeals + meal;
  const factor = profile === 'kilojoules' ? kJPerKcal : 1;
  total.textContent = integer.format(Math.round(meal * factor));
  logged.textContent = integer.format(Math.round(day * factor));
  if (targetLabel) targetLabel.textContent = integer.format(Math.round(target * factor));
  remaining.textContent = integer.format(10 * Math.round((target - day) * factor / 10));
}

function useRegionalUnits() {
  const languages = navigator.languages?.length ? navigator.languages : [navigator.language || 'en'];
  // A cached copy of the previous page has only fixed metric labels.
  profile = targetLabel ? regionProfile(Intl.DateTimeFormat().resolvedOptions().timeZone, languages) : 'metric';
  integer = new Intl.NumberFormat(languages, { maximumFractionDigits: 0 });
  decimal = new Intl.NumberFormat(languages, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const energyUnit = { us: 'Cal', canada: 'Cal', kilojoules: 'kJ' }[profile] ?? 'kcal';
  for (const label of example.querySelectorAll('[data-energy-unit]')) label.textContent = energyUnit;
  for (const field of foods) {
    for (const option of field.options) {
      const grams = Number(option.value);
      option.textContent = profile === 'us'
        ? decimal.format(grams / gramsPerOunce) + ' oz'
        : integer.format(grams) + ' g';
    }
  }
  updateEstimate();
  showRegionalChart();
  editor.hidden = false;
}

screenshot.addEventListener('load', showRegionalChart);
editor.addEventListener('change', updateEstimate);
window.addEventListener('pageshow', useRegionalUnits);
window.addEventListener('languagechange', useRegionalUnits);
useRegionalUnits();
