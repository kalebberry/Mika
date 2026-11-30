<script setup lang="ts">
import { computed } from "vue";
import { useBudget } from "../../composables/useBudget";
import { money, pct } from "../../utils/format";

const { state, page } = useBudget();

const pots = computed(() => state.value.pots || []);

const totalSaved = computed(() =>
  pots.value.reduce((sum, p) => sum + Math.max(0, p.saved || 0), 0),
);

const totalTarget = computed(() =>
  pots.value.reduce((sum, p) => sum + (p.target && p.target > 0 ? p.target : 0), 0),
);
</script>

<template>
  <section class="card savings-progress-card" aria-labelledby="savings-summary-title">
    <div class="savings-card-header">
      <div>
        <h2 id="savings-summary-title" class="savings-card-title">Cumulative Savings Progress</h2>
        <span class="savings-card-caption muted small">
          Protected savings reserves across {{ pots.length }} goal{{ pots.length === 1 ? '' : 's' }}
        </span>
      </div>
      <button
        type="button"
        class="text-link"
        @click="page = 'Plan'"
        aria-label="View savings goals in monthly plan"
      >
        View in Plan ›
      </button>
    </div>

    <!-- Savings Hero Numbers -->
    <div class="savings-stats-row">
      <div>
        <span class="caption">Total Saved in Pots</span>
        <strong class="savings-hero-number">{{ money(totalSaved) }}</strong>
      </div>
      <div v-if="totalTarget > 0" class="text-right">
        <span class="caption">Overall Target Goal</span>
        <strong class="savings-target-number">{{ money(totalTarget) }}</strong>
      </div>
    </div>

    <!-- Active Pots Mini Grid -->
    <div v-if="pots.length > 0" class="pots-mini-list">
      <div v-for="pot in pots" :key="pot.id" class="pot-mini-item">
        <div class="pot-mini-header">
          <span class="pot-name">
            <span class="pot-dot" :style="{ background: pot.color }"></span>
            {{ pot.name }}
          </span>
          <span class="pot-amount">
            <strong>{{ money(pot.saved || 0) }}</strong>
            <template v-if="pot.target"> / {{ money(pot.target) }}</template>
          </span>
        </div>
        <div v-if="pot.target" class="pot-progress-track">
          <div
            class="pot-progress-fill"
            :style="{
              width: Math.min(100, pct(pot.saved || 0, pot.target)) + '%',
              background: pot.color,
            }"
          ></div>
        </div>
      </div>
    </div>

    <p v-else class="muted small empty-pots-note">
      No savings pots set up yet. Create a pot in your Plan to earmark savings without moving money out of your accounts.
    </p>
  </section>
</template>

<style scoped>
.savings-progress-card {
  display: flex;
  flex-direction: column;
  gap: 1.125rem;
  background: var(--color-surface, #ffffff);
  border: 1px solid var(--color-border, #e8e6df);
  border-radius: 0.625rem;
  padding: 1.25rem 1.5rem;
}

.savings-card-header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.savings-card-title {
  font-size: 1.125rem;
  font-weight: 600;
  letter-spacing: -0.02em;
  margin: 0;
  color: var(--color-text, #25251f);
}

.savings-stats-row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  padding: 0.75rem 1rem;
  background: var(--color-bg, #f7f6f2);
  border: 1px solid var(--color-border, #e8e6df);
  border-radius: 0.5rem;
}

.savings-stats-row .caption {
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--color-muted, #65645c);
  display: block;
  margin-bottom: 0.15rem;
}

.savings-hero-number {
  font-size: 1.5rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--color-text, #25251f);
  font-variant-numeric: tabular-nums;
}

.savings-target-number {
  font-size: 1.125rem;
  font-weight: 600;
  color: var(--color-muted, #65645c);
  font-variant-numeric: tabular-nums;
}

.pots-mini-list {
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
}

.pot-mini-item {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.pot-mini-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.875rem;
}

.pot-name {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-weight: 500;
  color: var(--color-text, #25251f);
}

.pot-dot {
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 50%;
}

.pot-amount {
  font-variant-numeric: tabular-nums;
  color: var(--color-muted, #65645c);
  font-size: 0.8125rem;
}

.pot-amount strong {
  color: var(--color-text, #25251f);
}

.pot-progress-track {
  width: 100%;
  height: 0.35rem;
  background: #edebe4;
  border-radius: 9999px;
  overflow: hidden;
}

.pot-progress-fill {
  height: 100%;
  border-radius: 9999px;
}

.empty-pots-note {
  margin: 0;
  padding: 0.5rem 0;
}
</style>
