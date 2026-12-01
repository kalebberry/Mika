<script setup lang="ts">
import { computed } from "vue";
import { useBudget } from "../../composables/useBudget";
import { money } from "../../utils/format";
import { formatMonthYear, today } from "../../model";

const { getMonthlyPlan, sum, page } = useBudget();

const currentMonth = today().slice(0, 7);
const plan = computed(() => getMonthlyPlan(currentMonth));
const monthTitle = computed(() => formatMonthYear(currentMonth));

// Target shares for segmented allocation bar
const totalTarget = computed(() => {
  const b = plan.value.billsSummary.intendedTotal || 0;
  const l = plan.value.livingSummary.intendedTotal || 0;
  return b + l;
});

const billsSharePct = computed(() => {
  if (totalTarget.value <= 0) return 50;
  const b = plan.value.billsSummary.intendedTotal || 0;
  return Math.round((b / totalTarget.value) * 100);
});

const livingSharePct = computed(() => {
  return 100 - billsSharePct.value;
});

// Distinguish planned amounts from genuinely funded cash
const isFullyCashFunded = computed(() => sum.value.shortfall === 0);
const cashBackedAmount = computed(() => {
  return Math.max(0, totalTarget.value - sum.value.shortfall);
});
</script>

<template>
  <div class="monthly-plan-pane">
    <!-- Header -->
    <div class="plan-pane-header">
      <div class="plan-pane-title-group">
        <span class="plan-pane-eyebrow">Monthly Allocation</span>
        <h3 class="plan-pane-month">{{ monthTitle }} Plan</h3>
      </div>
      <button
        type="button"
        class="text-link small"
        @click="page = 'Plan'"
        aria-label="Open full monthly plan workspace"
      >
        Open Full Plan ›
      </button>
    </div>

    <!-- 1. Compact Segmented Allocation Bar -->
    <div class="segmented-allocation-container">
      <div class="segmented-bar-track" role="img" :aria-label="'Monthly target distribution: ' + billsSharePct + '% fixed bills, ' + livingSharePct + '% living expenses'">
        <div
          class="segment-fill segment-bills"
          :style="{ width: billsSharePct + '%' }"
          :title="'Fixed Bills: ' + billsSharePct + '%'"
        ></div>
        <div
          class="segment-fill segment-living"
          :style="{ width: livingSharePct + '%' }"
          :title="'Living Expenses: ' + livingSharePct + '%'"
        ></div>
      </div>
      <div class="segmented-legend">
        <span class="legend-item">
          <span class="legend-dot bills-dot" aria-hidden="true"></span>
          Fixed Bills ({{ billsSharePct }}%)
        </span>
        <span class="legend-item">
          <span class="legend-dot living-dot" aria-hidden="true"></span>
          Living Expenses ({{ livingSharePct }}%)
        </span>
      </div>
    </div>

    <!-- 2. Clear Group Summaries -->
    <div class="allocation-groups-row">
      <!-- Fixed Bills Group -->
      <div class="allocation-group-col">
        <div class="group-col-header">
          <span class="group-label">Fixed Bills</span>
          <strong class="group-target">{{ money(plan.billsSummary.intendedTotal || 0) }}</strong>
        </div>
        <div class="group-stat-line">
          <span>Paid: <strong>{{ money(plan.billsSummary.spentTotal || 0) }}</strong></span>
          <span>Reserved: <strong>{{ money(plan.billsSummary.availableTotal || 0) }}</strong></span>
        </div>
        <small class="group-footnote muted">
          {{ plan.bills.length }} recurring commitments
        </small>
      </div>

      <div class="group-divider" aria-hidden="true"></div>

      <!-- Living Expenses Group -->
      <div class="allocation-group-col">
        <div class="group-col-header">
          <span class="group-label">Living Expenses</span>
          <strong class="group-target">{{ money(plan.livingSummary.intendedTotal || 0) }}</strong>
        </div>
        <div class="group-stat-line">
          <span>Spent: <strong>{{ money(plan.livingSummary.spentTotal || 0) }}</strong></span>
          <span>Remaining: <strong>{{ money(plan.livingSummary.availableTotal || 0) }}</strong></span>
        </div>
        <small class="group-footnote muted">
          {{ plan.livingExpenses.length }} budget categories
        </small>
      </div>
    </div>

    <!-- 3. Funding Verification: Planned vs Genuinely Funded Cash -->
    <div class="funding-status-footer">
      <div class="funding-status-line">
        <span class="funding-status-label">Total Monthly Target:</span>
        <strong class="tabular-nums">{{ money(totalTarget) }}</strong>
      </div>
      <div class="funding-status-line">
        <span class="funding-status-label">Cash-Backed Status:</span>
        <span
          class="funding-status-pill"
          :class="isFullyCashFunded ? 'funded' : 'shortfall'"
        >
          <template v-if="isFullyCashFunded">
            100% Cash-Backed ({{ money(totalTarget) }})
          </template>
          <template v-else>
            {{ money(cashBackedAmount) }} backed · {{ money(sum.shortfall) }} Shortfall
          </template>
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.monthly-plan-pane {
  display: flex;
  flex-direction: column;
  flex: 1;
  block-size: 100%;
  gap: 1rem;
  padding: 1.375rem 1.5rem;
  background: var(--color-surface, #ffffff);
  border: 1px solid var(--color-border, #e8e6df);
  border-radius: var(--radius-xl, 1rem);
  box-shadow: var(--shadow-card, 0 0.3125rem 1rem rgba(39, 124, 120, 0.04));
}

.plan-pane-header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 0.5rem;
  border-bottom: 1px solid var(--color-border, #e8e6df);
  padding-block-end: 0.625rem;
}

.plan-pane-header .text-link {
  white-space: nowrap;
  flex-shrink: 0;
}

.plan-pane-eyebrow {
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-muted, #65645c);
  display: block;
}

.plan-pane-month {
  font-size: 1.125rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--color-text, #25251f);
  margin: 0.15rem 0 0 0;
}

.segmented-allocation-container {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.segmented-bar-track {
  display: flex;
  block-size: 0.5rem;
  inline-size: 100%;
  border-radius: 9999px;
  overflow: hidden;
  background: #edebe4;
}

.segment-fill {
  block-size: 100%;
  transition: width 0.3s ease;
}

.segment-bills {
  background: var(--color-primary, #277c78);
}

.segment-living {
  background: #0284c7;
}

.segmented-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 1.25rem;
  font-size: 0.75rem;
  color: var(--color-muted, #65645c);
}

.segmented-legend .legend-item {
  display: inline-flex;
  flex-direction: row;
  align-items: center;
  gap: 0.375rem;
  border-left: none;
  padding-left: 0;
}

.legend-dot {
  inline-size: 0.5rem;
  block-size: 0.5rem;
  border-radius: 50%;
}

.bills-dot {
  background: var(--color-primary, #277c78);
}

.living-dot {
  background: #0284c7;
}

.allocation-groups-row {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 1.25rem;
  padding: 0.875rem 1rem;
  background: var(--color-bg, #f7f6f2);
  border-radius: var(--radius-md, 0.5rem);
}

.group-divider {
  inline-size: 1px;
  block-size: 2.5rem;
  background: var(--color-border, #e8e6df);
}

.allocation-group-col {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  min-inline-size: 0;
}

.group-col-header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 0.5rem;
}

.group-label {
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--color-text, #25251f);
}

.group-target {
  font-size: 0.9375rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--color-text, #25251f);
}

.group-stat-line {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
  flex-wrap: wrap;
  font-size: 0.75rem;
  color: var(--color-muted, #65645c);
}

.group-stat-line strong {
  font-variant-numeric: tabular-nums;
  color: var(--color-text, #25251f);
}

.group-footnote {
  font-size: 0.6875rem;
}

.funding-status-footer {
  margin-block-start: auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-block-start: 0.625rem;
  border-top: 1px solid var(--color-border, #e8e6df);
  font-size: 0.8125rem;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.funding-status-line {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
}

.funding-status-label {
  color: var(--color-muted, #65645c);
}

.funding-status-pill {
  font-size: 0.6875rem;
  font-weight: 600;
  padding: 0.15rem 0.45rem;
  border-radius: 0.25rem;
}

.funding-status-pill.funded {
  background: #e8f5e9;
  color: #1b5e20;
}

.funding-status-pill.shortfall {
  background: #fee2e2;
  color: #991b1b;
}

@container kos-cq (max-width: 30rem) {
  .allocation-groups-row {
    grid-template-columns: 1fr;
    gap: 0.75rem;
  }
  .group-divider {
    display: none;
  }
}
</style>
