<script setup lang="ts">
import { ref, computed } from "vue";
import { today } from "../../model";
import { money } from "../../utils/format";
import { useBudget } from "../../composables/useBudget";

const { sum, days, currentPayday } = useBudget();
const showBreakdown = ref(false);

const dailyRate = computed(() => {
  const d = days.value > 0 ? days.value : 1;
  return Math.floor(sum.value.safe / d);
});

const totalReserved = computed(() =>
  Math.max(0, sum.value.balance - sum.value.rawSafe),
);
</script>

<template>
  <div class="safe-hero" :class="{ 'has-shortfall': sum.shortfall > 0 }">
    <!-- Editorial Eyebrow -->
    <div class="safe-hero-header">
      <span class="safe-hero-eyebrow">
        <span class="spark" aria-hidden="true">✦</span> Safe to Spend Cushion
      </span>
      <span
        v-if="sum.shortfall > 0"
        class="badge-shortfall"
      >
        Shortfall Warning
      </span>
    </div>

    <!-- Dominant Typographic Figure -->
    <div
      class="safe-hero-amount"
      :class="{ 'is-negative': sum.shortfall > 0 }"
      aria-live="polite"
    >
      {{ money(sum.safe) }}
    </div>

    <!-- Concise Contextual Narrative -->
    <div class="safe-hero-context">
      <p v-if="currentPayday < today()" class="context-notice">
        Your scheduled payday has passed. Update it in settings to refresh your cycle.
      </p>
      <p v-else-if="sum.shortfall > 0" class="context-shortfall">
        Planned reservations exceed available cash by
        <strong>{{ money(sum.shortfall) }}</strong>. Adjust commitments before spending.
      </p>
      <p v-else class="context-normal">
        Average <strong>{{ money(dailyRate) }} / day</strong> available across your {{ days }}-day pay cycle.
      </p>
    </div>

    <!-- Compact Cushion Summary Strip (Balances bento tile density when ledger is collapsed) -->
    <div v-if="!showBreakdown" class="safe-hero-metrics">
      <div class="safe-metric-item">
        <span class="safe-metric-label">Checking cash</span>
        <strong class="safe-metric-val">{{ money(sum.balance) }}</strong>
      </div>
      <div class="safe-metric-divider" aria-hidden="true"></div>
      <div class="safe-metric-item">
        <span class="safe-metric-label">Protected</span>
        <strong class="safe-metric-val">{{ money(totalReserved) }}</strong>
      </div>
    </div>

    <!-- Progressive Disclosure Calculation Breakdown -->
    <div class="safe-hero-disclosure">
      <button
        type="button"
        id="safe-hero-toggle"
        class="disclosure-toggle-btn"
        :aria-expanded="showBreakdown"
        aria-controls="safe-hero-breakdown"
        @click="showBreakdown = !showBreakdown"
      >
        <span>How this is calculated</span>
        <span class="disclosure-arrow" aria-hidden="true">{{ showBreakdown ? '▲' : '▼' }}</span>
      </button>

      <div
        v-show="showBreakdown"
        id="safe-hero-breakdown"
        class="calculation-ledger"
        role="region"
        aria-label="Safe to Spend calculation breakdown"
      >
        <div class="ledger-row">
          <span class="ledger-label">Available checking cash</span>
          <strong class="ledger-val positive">{{ money(sum.balance) }}</strong>
        </div>
        <div class="ledger-row">
          <span class="ledger-label">− Reserved for recurring bills</span>
          <strong class="ledger-val negative">{{ money(sum.bills) }}</strong>
        </div>
        <div class="ledger-row" v-if="sum.budgets > 0">
          <span class="ledger-label">− Remaining budget allocations</span>
          <strong class="ledger-val negative">{{ money(sum.budgets) }}</strong>
        </div>
        <div class="ledger-row" v-if="sum.pots > 0">
          <span class="ledger-label">− Protected in savings pots</span>
          <strong class="ledger-val negative">{{ money(sum.pots) }}</strong>
        </div>
        <div class="ledger-row" v-if="sum.totalReadyToPay > 0">
          <span class="ledger-label">− Credit card payment reserves</span>
          <strong class="ledger-val negative">{{ money(sum.totalReadyToPay) }}</strong>
        </div>
        <div class="ledger-row total-row">
          <span class="ledger-label">= Safe to Spend Cushion</span>
          <strong class="ledger-val" :class="sum.shortfall > 0 ? 'negative' : 'final'">
            {{ money(sum.safe) }}
          </strong>
        </div>
        <p v-if="sum.shortfall > 0" class="ledger-note shortfall-note">
          Shortfall of {{ money(sum.shortfall) }} detected. Safe to Spend is guarded at $0.00.
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.safe-hero {
  display: flex;
  flex-direction: column;
  flex: 1;
  block-size: 100%;
  padding: 1.375rem 1.5rem;
  background-color: var(--color-surface, #ffffff);
  background-image: linear-gradient(
    160deg,
    color-mix(in srgb, var(--color-teal, #277c78) 6%, var(--color-surface, #ffffff)) 0%,
    var(--color-surface, #ffffff) 64%
  );
  border: 1px solid var(--color-teal-border, #dce8e2);
  border-radius: var(--radius-xl, 1rem);
  box-shadow: var(--shadow-card, 0 0.3125rem 1rem rgba(39, 124, 120, 0.04));
  transition: border-color 0.15s ease;
}

.safe-hero.has-shortfall {
  border-color: #fecaca;
  background-color: #fffdfd;
  background-image: linear-gradient(160deg, #fff5f5 0%, #fffdfd 64%);
}

.safe-hero-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
  margin-block-end: 0.625rem;
}

.safe-hero-eyebrow {
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-muted, #65645c);
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}

.spark {
  color: var(--color-primary, #277c78);
  font-size: 0.875rem;
}

.badge-shortfall {
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  padding: 0.15rem 0.5rem;
  border-radius: 0.25rem;
  background: #fee2e2;
  color: #991b1b;
}

.safe-hero-amount {
  font-size: clamp(2rem, 1rem + 6.5cqi, 3.25rem);
  font-weight: 700;
  letter-spacing: -0.035em;
  line-height: 1.08;
  color: var(--color-primary, #277c78);
  font-variant-numeric: tabular-nums;
  margin-block-end: 0.5rem;
}

.safe-hero-amount.is-negative {
  color: var(--color-danger, #c94736);
}

.safe-hero-context {
  font-size: 0.9rem;
  color: var(--color-text, #25251f);
  line-height: 1.45;
  margin-block-end: 1rem;
}

.safe-hero-context p {
  margin: 0;
}

.context-shortfall {
  color: #b91c1c;
}

.safe-hero-metrics {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 0.75rem;
  padding: 0.625rem 0.875rem;
  margin-block-end: 1rem;
  background: color-mix(in srgb, var(--color-teal, #277c78) 5%, var(--color-bg, #f7f6f2));
  border-radius: var(--radius-md, 0.5rem);
}

.safe-metric-item {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  min-inline-size: 0;
}

.safe-metric-label {
  font-size: 0.6875rem;
  font-weight: 600;
  color: var(--color-muted, #65645c);
}

.safe-metric-val {
  font-size: 0.875rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--color-text, #25251f);
}

.safe-metric-divider {
  inline-size: 1px;
  block-size: 1.75rem;
  background: var(--color-border, #e8e6df);
}

.safe-hero-disclosure {
  margin-block-start: auto;
  border-top: 1px solid var(--color-border, #e8e6df);
  padding-block-start: 0.75rem;
}

.disclosure-toggle-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--color-muted, #65645c);
  background: transparent;
  border: none;
  padding: 0;
  cursor: pointer;
  transition: color 0.15s ease;
}

.disclosure-toggle-btn:hover {
  color: var(--color-primary, #277c78);
}

.disclosure-arrow {
  font-size: 0.625rem;
}

.calculation-ledger {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-top: 0.875rem;
  padding: 0.875rem 1rem;
  background: var(--color-bg, #f7f6f2);
  border-radius: 0.375rem;
  font-size: 0.8125rem;
}

.ledger-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: var(--color-muted, #65645c);
}

.ledger-val {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  color: var(--color-text, #25251f);
}

.ledger-val.negative {
  color: #b91c1c;
}

.total-row {
  border-top: 1px solid #e2e0d8;
  padding-top: 0.5rem;
  margin-top: 0.25rem;
}

.total-row .ledger-label {
  font-weight: 600;
  color: var(--color-text, #25251f);
}

.total-row .ledger-val.final {
  color: var(--color-primary, #277c78);
  font-size: 0.9375rem;
}

.shortfall-note {
  margin: 0.25rem 0 0 0;
  font-size: 0.75rem;
  color: #b91c1c;
}
</style>
