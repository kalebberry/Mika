<script setup lang="ts">
import { computed } from "vue";
import { useBudget } from "../../composables/useBudget";
import { money } from "../../utils/format";

const { state, page } = useBudget();

const pots = computed(() => state.value.pots || []);

const totalSaved = computed(() =>
  pots.value.reduce((acc, p) => acc + (p.saved || 0), 0),
);

const totalTarget = computed(() =>
  pots.value.reduce((acc, p) => acc + (p.target || 0), 0),
);

const overallProgressPct = computed(() => {
  if (totalTarget.value <= 0) return 100;
  return Math.min(100, Math.round((totalSaved.value / totalTarget.value) * 100));
});

function getPotPct(saved: number, target: number): number {
  if (!target || target <= 0) return 100;
  return Math.min(100, Math.round((saved / target) * 100));
}
</script>

<template>
  <div class="savings-pane">
    <!-- Header -->
    <div class="savings-pane-header">
      <div class="savings-pane-title-group">
        <span class="savings-pane-eyebrow">Cumulative Reserves</span>
        <h3 class="savings-pane-title">Savings Goals</h3>
      </div>
      <button
        type="button"
        class="text-link small"
        @click="page = 'Plan'"
        aria-label="View savings goals in monthly plan"
      >
        View in Plan ›
      </button>
    </div>

    <!-- 1. Cumulative Total Metric -->
    <div class="savings-hero-metric">
      <div class="savings-amount-line">
        <strong class="savings-amount-value">{{ money(totalSaved) }}</strong>
        <span class="savings-amount-caption muted">saved across {{ pots.length }} goals</span>
      </div>
      <div class="savings-track" role="progressbar" :aria-label="'Total savings progress: ' + overallProgressPct + '%'" :aria-valuenow="overallProgressPct" aria-valuemin="0" aria-valuemax="100">
        <div class="savings-track-fill" :style="{ width: overallProgressPct + '%' }"></div>
      </div>
      <div class="savings-track-meta">
        <small class="muted">{{ overallProgressPct }}% of {{ money(totalTarget) }} target</small>
      </div>
    </div>

    <!-- 2. Individual Goals List (Airy, Borderless List with Subtle Dividers) -->
    <div class="savings-goals-container">
      <div v-if="pots.length === 0" class="empty-savings">
        <p class="muted small">No savings goals created yet.</p>
      </div>

      <ul v-else class="savings-goals-list">
        <li
          v-for="pot in pots.slice(0, 3)"
          :key="pot.id"
          class="goal-item"
        >
          <div class="goal-item-top">
            <div class="goal-identity">
              <span
                class="goal-color-dot"
                :style="{ background: pot.color || 'var(--color-primary, #277c78)' }"
                aria-hidden="true"
              ></span>
              <span class="goal-name">{{ pot.name }}</span>
            </div>
            <strong class="goal-saved-val">{{ money(pot.saved) }}</strong>
          </div>

          <div class="goal-progress-row">
            <div
              class="goal-bar-track"
              role="progressbar"
              :aria-label="pot.name + ' progress'"
              :aria-valuenow="getPotPct(pot.saved, pot.target)"
              aria-valuemin="0"
              aria-valuemax="100"
            >
              <div
                class="goal-bar-fill"
                :style="{
                  width: getPotPct(pot.saved, pot.target) + '%',
                  background: pot.color || 'var(--color-primary, #277c78)',
                }"
              ></div>
            </div>
            <small class="goal-target-text muted tabular-nums">
              <template v-if="pot.target > 0">
                {{ getPotPct(pot.saved, pot.target) }}% of {{ money(pot.target) }}
              </template>
              <template v-else>
                No target limit
              </template>
            </small>
          </div>
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.savings-pane {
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

.savings-pane-header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 0.5rem;
  border-bottom: 1px solid var(--color-border, #e8e6df);
  padding-block-end: 0.625rem;
}

.savings-pane-header .text-link {
  white-space: nowrap;
  flex-shrink: 0;
}

.savings-pane-eyebrow {
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--color-muted, #65645c);
  display: block;
}

.savings-pane-title {
  font-size: 1.125rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--color-text, #25251f);
  margin: 0.15rem 0 0 0;
}

.savings-hero-metric {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  padding: 0.75rem 0.875rem;
  background: var(--color-bg, #f7f6f2);
  border-radius: var(--radius-md, 0.5rem);
}

.savings-amount-line {
  display: flex;
  align-items: baseline;
  gap: 0.45rem;
  flex-wrap: wrap;
}

.savings-amount-value {
  font-size: 1.25rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  color: var(--color-text, #25251f);
}

.savings-amount-caption {
  font-size: 0.75rem;
}

.savings-track {
  inline-size: 100%;
  block-size: 0.375rem;
  background: #edebe4;
  border-radius: 9999px;
  overflow: hidden;
}

.savings-track-fill {
  block-size: 100%;
  background: var(--color-primary, #277c78);
  border-radius: 9999px;
  transition: width 0.3s ease;
}

.savings-track-meta {
  display: flex;
  justify-content: flex-end;
  font-size: 0.6875rem;
}

.savings-goals-container {
  display: flex;
  flex-direction: column;
  flex: 1;
}

.savings-goals-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
}

.goal-item {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  padding: 0.5625rem 0;
  border-bottom: 1px solid #f0eee6;
}

.goal-item:last-child {
  border-bottom: none;
  padding-block-end: 0;
}

.goal-item-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
}

.goal-identity {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-inline-size: 0;
}

.goal-color-dot {
  inline-size: 0.5rem;
  block-size: 0.5rem;
  border-radius: 50%;
  flex-shrink: 0;
}

.goal-name {
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--color-text, #25251f);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.goal-saved-val {
  font-size: 0.875rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--color-text, #25251f);
  flex-shrink: 0;
}

.goal-progress-row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.goal-bar-track {
  flex: 1;
  block-size: 0.25rem;
  background: #edebe4;
  border-radius: 9999px;
  overflow: hidden;
}

.goal-bar-fill {
  block-size: 100%;
  border-radius: 9999px;
  transition: width 0.3s ease;
}

.goal-target-text {
  font-size: 0.6875rem;
  white-space: nowrap;
}

.empty-savings {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0.75rem 0.5rem;
  text-align: center;
}

.empty-savings p {
  margin: 0;
}
</style>
