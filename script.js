/* ============================================================
   Canada Solar Savings Calculator 2025
   script.js — all calculations, province data, UI logic
   ============================================================ */

'use strict';

// ── Province data ─────────────────────────────────────────

const PROVINCES = {
  BC: {
    name: 'British Columbia',
    rateKwh: 0.1327,               // BC Hydro Step 1 (2025)
    rateNote: 'BC Hydro Step 1 rate ($0.1327/kWh)',
    peakSunHours: 4.2,             // annual average peak sun hours/day
    netMetering: true,
    netMeteringNote: 'Net metering at retail rate; credits carry forward 12 months.',
    provincialRebate: 0,
    provincialRebateNote: 'No direct provincial cash rebate (2025). CleanBC offers EV/heat pump incentives.',
    hstRate: 0.12,                 // PST 7% + GST 5% = 12% (solar is PST-exempt in BC)
    hstNote: 'GST 5% applies. BC solar installations exempt from PST.',
    effectiveTaxRate: 0.05,
    co2Factor: 0.013,              // kgCO2/kWh — BC grid is very clean hydro
    installCostLow: 2.50,
    installCostHigh: 3.75,
  },
  ON: {
    name: 'Ontario',
    rateKwh: 0.148,                // blended TOU mid-peak (off-peak $0.087, mid $0.113, on-peak $0.179)
    rateNote: 'Blended Ontario TOU average ~$0.148/kWh (2025)',
    peakSunHours: 4.0,
    netMetering: true,
    netMeteringNote: 'Net metering at retail rate; annual settlement. Tiered and TOU both eligible.',
    provincialRebate: 0,
    provincialRebateNote: 'No provincial solar cash rebate (2025). Green Ontario Fund closed.',
    hstRate: 0.13,
    hstNote: 'HST 13% applies to solar installation. No rebate on HST for residential solar.',
    effectiveTaxRate: 0.13,
    co2Factor: 0.030,
    installCostLow: 2.70,
    installCostHigh: 4.00,
  },
  QC: {
    name: 'Quebec',
    rateKwh: 0.0699,               // Hydro-Quebec Rate D block 1 (2025)
    rateNote: 'Hydro-Québec Rate D (~$0.0699/kWh first block, 2025)',
    peakSunHours: 3.8,
    netMetering: true,
    netMeteringNote: 'Net metering (autoproduction) at retail rate, up to system size = annual consumption.',
    provincialRebate: 0,
    provincialRebateNote: 'No provincial solar cash rebate (2025). Hydro-Québec rates are very low.',
    hstRate: 0.14975,
    hstNote: 'QST 9.975% + GST 5% = 14.975% HST equivalent.',
    effectiveTaxRate: 0.14975,
    co2Factor: 0.002,              // near-zero — almost entirely hydroelectric
    installCostLow: 2.50,
    installCostHigh: 3.50,
  },
  AB: {
    name: 'Alberta',
    rateKwh: 0.18,                 // ENMAX/ATCO regulated default ~$0.18/kWh (2025 estimate)
    rateNote: 'Alberta regulated rate option ~$0.18/kWh (2025 avg)',
    peakSunHours: 4.8,             // highest in eastern Canada
    netMetering: true,
    netMeteringNote: 'Micro-generation regulation allows net metering at wholesale rate; bill credits.',
    provincialRebate: 0,
    provincialRebateNote: 'No provincial cash rebate (2025). Municipalities (e.g., Calgary) may have programs.',
    hstRate: 0.05,
    hstNote: 'GST 5% only — Alberta has no provincial sales tax.',
    effectiveTaxRate: 0.05,
    co2Factor: 0.540,              // AB grid is coal/gas heavy
    installCostLow: 2.60,
    installCostHigh: 3.80,
  },
  SK: {
    name: 'Saskatchewan',
    rateKwh: 0.1778,               // SaskPower residential rate (2025)
    rateNote: 'SaskPower residential rate ~$0.1778/kWh (2025)',
    peakSunHours: 4.7,
    netMetering: true,
    netMeteringNote: 'SaskPower net metering at retail rate; credits carry forward 12 months.',
    provincialRebate: 0,
    provincialRebateNote: 'No provincial solar cash rebate (2025).',
    hstRate: 0.11,
    hstNote: 'GST 5% + SK PST 6% = 11%.',
    effectiveTaxRate: 0.11,
    co2Factor: 0.730,
    installCostLow: 2.60,
    installCostHigh: 3.90,
  },
  MB: {
    name: 'Manitoba',
    rateKwh: 0.1036,               // Manitoba Hydro residential rate (2025)
    rateNote: 'Manitoba Hydro residential rate ~$0.1036/kWh (2025)',
    peakSunHours: 4.3,
    netMetering: true,
    netMeteringNote: 'Net metering at retail rate; annual true-up.',
    provincialRebate: 0,
    provincialRebateNote: 'No provincial solar cash rebate (2025).',
    hstRate: 0.12,
    hstNote: 'GST 5% + MB PST 7% = 12%.',
    effectiveTaxRate: 0.12,
    co2Factor: 0.003,              // near-zero — Manitoba is almost entirely hydro
    installCostLow: 2.50,
    installCostHigh: 3.70,
  },
  NS: {
    name: 'Nova Scotia',
    rateKwh: 0.1758,               // Nova Scotia Power residential (2025)
    rateNote: 'Nova Scotia Power residential rate ~$0.1758/kWh (2025)',
    peakSunHours: 3.9,
    netMetering: true,
    netMeteringNote: 'Community Solar and net metering at retail rate.',
    provincialRebate: 0,
    provincialRebateNote: 'NS has solar and efficiency incentives under Efficiency Nova Scotia — varies by program year.',
    hstRate: 0.15,
    hstNote: 'HST 15% (Atlantic). Solar energy systems may qualify for partial HST rebate.',
    effectiveTaxRate: 0.15,
    co2Factor: 0.640,
    installCostLow: 2.70,
    installCostHigh: 4.00,
  },
  NB: {
    name: 'New Brunswick',
    rateKwh: 0.1374,               // NB Power residential (2025)
    rateNote: 'NB Power residential rate ~$0.1374/kWh (2025)',
    peakSunHours: 3.8,
    netMetering: true,
    netMeteringNote: 'Net metering at retail rate under NB Power SmartGrid program.',
    provincialRebate: 0,
    provincialRebateNote: 'No provincial solar cash rebate (2025). Efficiency NB has some programs.',
    hstRate: 0.15,
    hstNote: 'HST 15% (Atlantic).',
    effectiveTaxRate: 0.15,
    co2Factor: 0.300,
    installCostLow: 2.60,
    installCostHigh: 3.80,
  },
  PE: {
    name: 'Prince Edward Island',
    rateKwh: 0.1686,               // Maritime Electric residential (2025)
    rateNote: 'Maritime Electric residential rate ~$0.1686/kWh (2025)',
    peakSunHours: 3.7,
    netMetering: true,
    netMeteringNote: 'Net metering at retail rate; annual true-up under Maritime Electric program.',
    provincialRebate: 0,
    provincialRebateNote: 'Efficiency PEI offers some incentives; check current program year.',
    hstRate: 0.15,
    hstNote: 'HST 15% (Atlantic).',
    effectiveTaxRate: 0.15,
    co2Factor: 0.180,
    installCostLow: 2.80,
    installCostHigh: 4.00,
  },
  NL: {
    name: 'Newfoundland & Labrador',
    rateKwh: 0.1422,               // Newfoundland Power residential (2025)
    rateNote: 'Newfoundland Power residential rate ~$0.1422/kWh (2025)',
    peakSunHours: 3.5,
    netMetering: true,
    netMeteringNote: 'Net metering available; contact Newfoundland Power for program details.',
    provincialRebate: 0,
    provincialRebateNote: 'Limited provincial solar incentives (2025). Federal grants still apply.',
    hstRate: 0.15,
    hstNote: 'HST 15% (Atlantic).',
    effectiveTaxRate: 0.15,
    co2Factor: 0.031,              // mostly hydro
    installCostLow: 2.80,
    installCostHigh: 4.20,
  },
};

// ── Federal Canada Greener Homes Grant ────────────────────
const FEDERAL_GRANT_MAX = 5600;    // CAD — maximum grant (2025)
const FEDERAL_GRANT_PER_KW = 1000; // CAD/kW up to 5 kW = $5,000 + up to $600 for audit

// ── Constants ─────────────────────────────────────────────
const ELECTRICITY_INFLATION = 0.025;   // 2.5% annual rate increase
const SYSTEM_DEGRADATION    = 0.005;   // 0.5% panel degradation per year
const SYSTEM_LIFETIME_YEARS = 25;
const INVERTER_REPLACEMENT_YEAR = 12;  // approx inverter replacement
const INVERTER_COST_PER_KW  = 250;     // CAD

// ── DOM refs ──────────────────────────────────────────────
const provinceSelect     = document.getElementById('province');
const systemSizeSlider   = document.getElementById('system-size');
const systemSizeDisplay  = document.getElementById('system-size-display');
const monthlyBillInput   = document.getElementById('monthly-bill');
const netMeteringToggle  = document.getElementById('net-metering');
const installCostInput   = document.getElementById('install-cost');
const federalGrantCheck  = document.getElementById('federal-grant');
const resultsSection     = document.getElementById('results-section');

// ── Init ──────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  populateProvinceSelector();
  updateProvinceInfo();
  updateSystemSizeDisplay();
  updateInstallCostEstimate();
  attachEventListeners();
});

function populateProvinceSelector() {
  Object.entries(PROVINCES).forEach(([code, data]) => {
    const opt = document.createElement('option');
    opt.value = code;
    opt.textContent = `${data.name} (${code})`;
    provinceSelect.appendChild(opt);
  });
  provinceSelect.value = 'ON'; // sensible default
}

function attachEventListeners() {
  provinceSelect.addEventListener('change', () => {
    updateProvinceInfo();
    updateInstallCostEstimate();
  });

  systemSizeSlider.addEventListener('input', () => {
    updateSystemSizeDisplay();
    updateInstallCostEstimate();
  });

  document.getElementById('calculate-btn').addEventListener('click', calculate);

  // Copy address buttons
  document.querySelectorAll('.copy-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const addr = btn.dataset.addr;
      navigator.clipboard.writeText(addr).then(() => {
        btn.textContent = 'Copied!';
        btn.classList.add('copied');
        setTimeout(() => {
          btn.textContent = 'Copy';
          btn.classList.remove('copied');
        }, 2000);
      }).catch(() => {
        // fallback for older browsers
        const el = document.createElement('textarea');
        el.value = addr;
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
        btn.textContent = 'Copied!';
        btn.classList.add('copied');
        setTimeout(() => {
          btn.textContent = 'Copy';
          btn.classList.remove('copied');
        }, 2000);
      });
    });
  });
}

function getSelectedProvince() {
  return PROVINCES[provinceSelect.value] || PROVINCES['ON'];
}

function updateSystemSizeDisplay() {
  const val = parseFloat(systemSizeSlider.value);
  systemSizeDisplay.textContent = val.toFixed(1) + ' kW';
}

function updateInstallCostEstimate() {
  const prov = getSelectedProvince();
  const kw   = parseFloat(systemSizeSlider.value);
  const low  = (prov.installCostLow * kw * 1000).toFixed(0);
  const high = (prov.installCostHigh * kw * 1000).toFixed(0);
  const el   = document.getElementById('install-cost-range');
  if (el) {
    el.textContent = `Typical range for ${kw} kW in ${provinceSelect.value}: $${fmtNum(low)} – $${fmtNum(high)} CAD`;
  }
}

function updateProvinceInfo() {
  const prov = getSelectedProvince();
  const el   = document.getElementById('province-incentive-detail');
  if (!el) return;

  let html = `
    <div class="info-box mt-2">
      <strong>Electricity Rate:</strong> ${prov.rateNote}<br>
      <strong>Peak Sun Hours:</strong> ${prov.peakSunHours} hrs/day average<br>
      <strong>Net Metering:</strong> ${prov.netMeteringNote}<br>
      <strong>Tax on Installation:</strong> ${prov.hstNote}<br>
      <strong>Provincial Incentive:</strong> ${prov.provincialRebateNote}
    </div>
  `;
  el.innerHTML = html;
}

// ── Main Calculation ──────────────────────────────────────

function calculate() {
  const prov          = getSelectedProvince();
  const systemKw      = parseFloat(systemSizeSlider.value);
  const monthlyBill   = parseFloat(monthlyBillInput.value) || 120;
  const useNetMetering= netMeteringToggle.value === 'yes';
  const installCost   = parseFloat(installCostInput.value) || estimateInstallCost(prov, systemKw);
  const applyFedGrant = federalGrantCheck.checked;

  // ── Energy production ──
  const annualKwhProduced = systemKw * prov.peakSunHours * 365;
  const annualKwhUsed     = (monthlyBill / prov.rateKwh) * 12; // usage from bill
  const selfConsumed      = Math.min(annualKwhProduced, annualKwhUsed); // used directly
  const exported          = Math.max(0, annualKwhProduced - annualKwhUsed);

  // ── Year-1 savings ──
  const selfConsumedSavings = selfConsumed * prov.rateKwh;
  const netMeteringCredit   = useNetMetering ? exported * prov.rateKwh : exported * prov.rateKwh * 0.5;
  const annualSavings       = selfConsumedSavings + netMeteringCredit;

  // ── Installation cost & rebates ──
  const taxOnInstall     = installCost * prov.effectiveTaxRate;
  const totalInstallCost = installCost + taxOnInstall;

  // Federal grant: $1,000/kW up to 5 kW ($5,000 max solar) + $600 audit
  let federalGrant = 0;
  if (applyFedGrant) {
    const solarGrant = Math.min(systemKw * FEDERAL_GRANT_PER_KW, 5000);
    const auditGrant = 600;
    federalGrant     = Math.min(solarGrant + auditGrant, FEDERAL_GRANT_MAX);
  }

  const provincialRebate = prov.provincialRebate;
  const netCost          = Math.max(0, totalInstallCost - federalGrant - provincialRebate);

  // ── Payback period ──
  const paybackYears = annualSavings > 0 ? netCost / annualSavings : 999;

  // ── 25-year projection ──
  const projection = build25YearProjection(
    netCost, annualSavings, annualKwhProduced, prov, systemKw
  );

  const totalSavings25 = projection.reduce((s, y) => s + y.savings, 0);
  const lifetimeROI    = totalSavings25 - netCost;

  // ── CO2 offset (25 years) ──
  const co2OffsetKg25 = annualKwhProduced * SYSTEM_LIFETIME_YEARS * prov.co2Factor;

  // ── Render results ──
  renderResults({
    prov, systemKw, monthlyBill,
    annualKwhProduced, annualKwhUsed, selfConsumed, exported,
    annualSavings, selfConsumedSavings, netMeteringCredit,
    installCost, taxOnInstall, totalInstallCost,
    federalGrant, provincialRebate, netCost,
    paybackYears, projection, totalSavings25, lifetimeROI,
    co2OffsetKg25, useNetMetering,
  });
}

function estimateInstallCost(prov, systemKw) {
  const midRate = (prov.installCostLow + prov.installCostHigh) / 2;
  return midRate * systemKw * 1000;
}

function build25YearProjection(netCost, year1Savings, annualKwh, prov, systemKw) {
  const rows = [];
  let cumulativeSavings = 0;
  let rateInflation     = 1.0;
  let paybackHitYear    = null;

  for (let yr = 1; yr <= SYSTEM_LIFETIME_YEARS; yr++) {
    const degradation  = Math.pow(1 - SYSTEM_DEGRADATION, yr - 1);
    const kwhProduced  = annualKwh * degradation;
    const savings      = year1Savings * rateInflation * degradation;

    // Inverter replacement in year ~12
    const inverterCost = (yr === INVERTER_REPLACEMENT_YEAR)
      ? systemKw * INVERTER_COST_PER_KW : 0;

    const netSavings      = savings - inverterCost;
    cumulativeSavings    += netSavings;

    if (paybackHitYear === null && cumulativeSavings >= netCost) {
      paybackHitYear = yr;
    }

    rows.push({
      year: yr,
      kwhProduced: Math.round(kwhProduced),
      savings: parseFloat(savings.toFixed(2)),
      netSavings: parseFloat(netSavings.toFixed(2)),
      inverterCost,
      cumulativeSavings: parseFloat(cumulativeSavings.toFixed(2)),
      isPaybackYear: paybackHitYear === yr,
      rateKwh: (prov.rateKwh * rateInflation).toFixed(4),
    });

    rateInflation *= (1 + ELECTRICITY_INFLATION);
  }
  return rows;
}

// ── Render ────────────────────────────────────────────────

function renderResults(d) {
  // KPIs
  document.getElementById('kpi-annual-savings').textContent = '$' + fmtNum(d.annualSavings.toFixed(0));
  document.getElementById('kpi-payback').textContent =
    d.paybackYears < 50 ? d.paybackYears.toFixed(1) + ' yrs' : 'N/A';
  document.getElementById('kpi-25yr-savings').textContent = '$' + fmtNum(d.totalSavings25.toFixed(0));
  document.getElementById('kpi-roi').textContent = '$' + fmtNum(Math.max(0, d.lifetimeROI).toFixed(0));
  document.getElementById('kpi-kwh').textContent = fmtNum(Math.round(d.annualKwhProduced)) + ' kWh';
  document.getElementById('kpi-co2').textContent = fmtNum(Math.round(d.co2OffsetKg25 / 1000)) + ' t';
  document.getElementById('kpi-net-cost').textContent = '$' + fmtNum(d.netCost.toFixed(0));
  document.getElementById('kpi-rate').textContent = '$' + d.prov.rateKwh.toFixed(4) + '/kWh';

  // Cost breakdown
  const breakdownEl = document.getElementById('cost-breakdown');
  breakdownEl.innerHTML = `
    <tr>
      <td class="neutral">Gross Installation Cost</td>
      <td class="neutral">$${fmtNum(d.installCost.toFixed(0))}</td>
    </tr>
    <tr>
      <td class="neutral">Tax (${(d.prov.effectiveTaxRate * 100).toFixed(2)}%)</td>
      <td class="neutral">$${fmtNum(d.taxOnInstall.toFixed(0))}</td>
    </tr>
    <tr>
      <td class="neutral">Total Before Rebates</td>
      <td class="neutral">$${fmtNum(d.totalInstallCost.toFixed(0))}</td>
    </tr>
    <tr>
      <td class="positive">Canada Greener Homes Grant</td>
      <td class="positive">− $${fmtNum(d.federalGrant.toFixed(0))}</td>
    </tr>
    <tr>
      <td class="positive">Provincial Rebate</td>
      <td class="positive">− $${fmtNum(d.provincialRebate.toFixed(0))}</td>
    </tr>
    <tr>
      <td><strong>Net Cost to You</strong></td>
      <td><strong>$${fmtNum(d.netCost.toFixed(0))}</strong></td>
    </tr>
  `;

  // Energy breakdown
  document.getElementById('energy-breakdown').innerHTML = `
    <tr>
      <td class="neutral">Annual Consumption</td>
      <td class="neutral">${fmtNum(Math.round(d.annualKwhUsed))} kWh</td>
    </tr>
    <tr>
      <td class="neutral">Annual Solar Production (Year 1)</td>
      <td class="neutral">${fmtNum(Math.round(d.annualKwhProduced))} kWh</td>
    </tr>
    <tr>
      <td class="positive">Self-Consumed Solar</td>
      <td class="positive">${fmtNum(Math.round(d.selfConsumed))} kWh</td>
    </tr>
    <tr>
      <td class="${d.useNetMetering ? 'positive' : 'neutral'}">
        Exported to Grid ${d.useNetMetering ? '(Net Metering)' : '(No Net Metering)'}
      </td>
      <td class="${d.useNetMetering ? 'positive' : 'neutral'}">${fmtNum(Math.round(d.exported))} kWh</td>
    </tr>
    <tr>
      <td class="positive">Self-Consumption Savings</td>
      <td class="positive">$${fmtNum(d.selfConsumedSavings.toFixed(0))}</td>
    </tr>
    <tr>
      <td class="positive">Net Metering / Export Credit</td>
      <td class="positive">$${fmtNum(d.netMeteringCredit.toFixed(0))}</td>
    </tr>
    <tr>
      <td><strong>Total Year 1 Savings</strong></td>
      <td><strong>$${fmtNum(d.annualSavings.toFixed(0))}</strong></td>
    </tr>
  `;

  // 25-year projection table
  const projBody = document.getElementById('projection-body');
  projBody.innerHTML = '';
  d.projection.forEach(row => {
    const tr = document.createElement('tr');
    if (row.isPaybackYear) tr.classList.add('payback-row');
    tr.innerHTML = `
      <td>${row.year}${row.isPaybackYear ? ' ★' : ''}</td>
      <td>$${row.rateKwh}</td>
      <td>${fmtNum(row.kwhProduced)}</td>
      <td>$${fmtNum(row.savings.toFixed(0))}</td>
      <td>${row.inverterCost > 0 ? '− $' + fmtNum(row.inverterCost) : '—'}</td>
      <td>$${fmtNum(row.netSavings.toFixed(0))}</td>
      <td>$${fmtNum(row.cumulativeSavings.toFixed(0))}</td>
    `;
    projBody.appendChild(tr);
  });

  // CO2 bar
  const co2Kg         = d.co2OffsetKg25;
  const co2CarKm      = Math.round(co2Kg / 0.192); // avg car: 192gCO2/km
  const co2Trees      = Math.round(co2Kg / 21);    // avg tree: 21kg/yr over 25 yrs
  document.getElementById('co2-kg').textContent    = fmtNum(Math.round(co2Kg));
  document.getElementById('co2-car-km').textContent= fmtNum(co2CarKm);
  document.getElementById('co2-trees').textContent = fmtNum(co2Trees);

  // CO2 bar fill — scale relative to a 50 kW system over 25 years
  const maxCo2 = 50 * d.prov.peakSunHours * 365 * SYSTEM_LIFETIME_YEARS * d.prov.co2Factor;
  const pct    = maxCo2 > 0 ? Math.min(100, (co2Kg / maxCo2) * 100) : 0;
  document.getElementById('co2-bar').style.width = pct + '%';

  // Province summary box
  document.getElementById('results-province-name').textContent = d.prov.name;

  // Show results
  resultsSection.classList.add('visible');
  resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ── Helpers ───────────────────────────────────────────────

function fmtNum(n) {
  return Number(n).toLocaleString('en-CA');
}
