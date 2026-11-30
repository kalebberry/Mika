<script setup lang="ts">
import { computed } from "vue";
import { useBudget } from "../../composables/useBudget";
import { money } from "../../utils/format";
import { formatMonthYear, today } from "../../model";

const { getMonthlyPlan, page } = useBudget();

const currentMonth = today().slice(0, 7);
const plan = computed(() => getMonthlyPlan(currentMonth));
const monthTitle = computed(() => formatMonthYear(currentMonth));

const billsPaidPct = computed(() => {
  const t = plan.value.billsSummary.intendedTotal || 0;
  return t > 0
    ? Math.min(100, Math.round(((plan.value.billsSummary.spentTotal || 0) / t) * 100))
    : 0;
});

const livingSpentPct = computed(() => {
  const t = plan.value.livingSummary.intendedTotal || 0;
  return t > 0
    ? Math.min(100, Math.round(((plan.value.livingSummary.spentTotal || 0) / t) * 100))
    : 0;
});
</script>

<template>
  <section class="card monthly-allocation-card" aria-labelledby="allocation-summary-title">
    <div class="allocation-summary-header">
      <div>
        <h2 id="allocation-summary-title" class="allocation-summary-title">
          {{ monthTitle }} Commitments & Allocations
        </h2>
        <span class="allocation-summary-caption muted small">
          Where your money is allocated for this month
        </span>
      </div>
      <button
        type="button"
        class="text-link"
        @click="page = 'Plan'"
        aria-label="Open full monthly plan workspace"
      >
        Open Full Plan ›
      </button>
    </div>

    <!-- Group Commitments Breakdown -->
    <div class="allocation-groups-grid">
      <!-- Group 1: Fixed Bills -->
      <div class="allocation-group-box">
        <div class="group-box-header">
          <span class="group-badge bills-badge">Fixed Bills</span>
          <strong class="group-target">
            {{ money(plan.billsSummary.intendedTotal || 0) }}
          </strong>
        </div>
        <div class="group-metrics-row">
          <span>Paid: <strong>{{ money(plan.billsSummary.spentTotal || 0) }}</strong></span>
          <span>Remaining: <strong>{{ money(plan.billsSummary.availableTotal || 0) }}</strong></span>
        </div>
        <div class="summary-mini-track" aria-hidden="true">
          <div
            class="summary-mini-fill bills-fill"
            :style="{ width: billsPaidPct + '%' }"
          ></div>
        </div>
        <p class="group-caption muted small">
          {{ plan.bills.length }} recurring commitment{{ plan.bills.length === 1 ? '' : 's' }} ({{ billsPaidPct }}% paid)
        </p>
      </div>

      <!-- Group 2: Living Expenses -->
      <div class="allocation-group-box">
        <div class="group-box-header">
          <span class="group-badge living-badge">Living Expenses</span>
          <strong class="group-target">
            {{ money(plan.livingSummary.intendedTotal || 0) }}
          </strong>
        </div>
        <div class="group-metrics-row">
          <span>Spent: <strong>{{ money(plan.livingSummary.spentTotal || 0) }}</strong></span>
          <span>Remaining: <strong>{{ money(plan.livingSummary.availableTotal || 0) }}</strong></span>
        </div>
        <div class="summary-mini-track" aria-hidden="true">
          <div
            class="summary-mini-fill living-fill"
            :style="{ width: livingSpentPct + '%' }"
          ></div>
        </div>
        <p class="group-caption muted small">
          {{ plan.livingExpenses.length }} budget categor{{ plan.livingExpenses.length === 1 ? 'y' : 'ies' }} ({{ livingSpentPct }}% spent)
        </p>
      </div>
    </div>

    <!-- Total Committed vs Spent Bar -->
    <div class="allocation-totals-footer">
      <div class="footer-totals-row">
        <span>Total Committed: <strong>{{ money(plan.totalMonthlyIntended || 0) }}</strong></span>
        <span>Total Spent: <strong>{{ money(plan.totalMonthlySpent || 0) }}</strong></span>
        <span>Remaining Available: <strong class="highlight-available">{{ money(plan.totalMonthlyAvailable || 0) }}</strong></span>
      </div>
    </div>
  </section>
</template>

<style scoped>
.monthly-allocation-card {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  background: var(--color-surface, #ffffff);
  border: 1px solid var(--color-border, #e8e6df);
  border-radius: 0.625rem;
  padding: 1.25rem 1.5rem;
}

.allocation-summary-header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.allocation-summary-title {
  font-size: 1.125rem;
  font-weight: 600;
  letter-spacing: -0.02em;
  margin: 0;
  color: var(--color-text, #25251f);
}

.allocation-groups-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}

.allocation-group-box {
  background: var(--color-bg, #f7f6f2);
  border: 1px solid var(--color-border, #e8e6df);
  border-radius: 0.5rem;
  padding: 0.875rem 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.group-box-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.group-badge {
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  padding: 0.15rem 0.45rem;
  border-radius: 0.25rem;
}

.bills-badge {
  background: #fef3c7;
  color: #92400e;
}

.living-badge {
  background: #e0f2fe;
  color: #0369a1;
}

.group-target {
  font-size: 1.125rem;
  font-weight: 600;
  color: var(--color-text, #25251f);
  font-variant-numeric: tabular-nums;
}

.group-metrics-row {
  display: flex;
  justify-content: space-between;
  font-size: 0.8125rem;
  color: var(--color-muted, #65645c);
}

.group-metrics-row strong {
  color: var(--color-text, #25251f);
  font-variant-numeric: tabular-nums;
}

.group-caption {
  margin: 0;
}

.summary-mini-track {
  width: 100%;
  height: 0.3125rem;
  background: #edebe4;
  border-radius: 9999px;
  overflow: hidden;
  margin-top: 0.15rem;
}

.summary-mini-fill {
  height: 100%;
  border-radius: 9999px;
  transition: width 0.3s ease;
}

.bills-fill {
  background: #277c78;
}

.living-fill {
  background: #0284c7;
}

.allocation-totals-footer {
  border-top: 1px solid var(--color-border, #e8e6df);
  padding-top: 0.875rem;
}

.footer-totals-row {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.75rem;
  font-size: 0.875rem;
  color: var(--color-muted, #65645c);
}

.footer-totals-row strong {
  color: var(--color-text, #25251f);
  font-variant-numeric: tabular-nums;
}

.highlight-available {
  color: var(--color-primary, #277c78) !important;
}

@media (max-width: 37.5rem) {
  .allocation-groups-grid {
    grid-template-columns: 1fr;
  }
}
</style>
