<script setup lang="ts">
import { ref } from "vue";
import { useBudget } from "../../composables/useBudget";
import { money } from "../../utils/format";
import BackupReminderBanner from "../overview/BackupReminderBanner.vue";
import SetupChecklistCard from "../overview/SetupChecklistCard.vue";
import SafeToSpendHero from "../overview/SafeToSpendHero.vue";
import ComingUpSection from "../overview/ComingUpSection.vue";
import MonthlyPlanSection from "../overview/MonthlyPlanSection.vue";
import SavingsSection from "../overview/SavingsSection.vue";
import StatGrid from "../overview/StatGrid.vue";
import MiniTransactionsCard from "../overview/MiniTransactionsCard.vue";

const { sum, page } = useBudget();
const showFinancialDetails = ref(false);
</script>

<template>
  <div class="editorial-overview">
    <!-- Proactive backup reminder -->
    <BackupReminderBanner />

    <!-- Setup checklist with progress & dismiss/reopen -->
    <SetupChecklistCard />

    <!-- Conditional Critical Shortfall Alert (Rendered ONLY during a genuine financial risk) -->
    <div
      v-if="sum.shortfall > 0"
      class="critical-shortfall-banner"
      role="alert"
      aria-live="assertive"
    >
      <div class="banner-content">
        <span class="banner-icon" aria-hidden="true">⚠️</span>
        <div class="banner-text">
          <strong class="banner-title">Critical Shortfall Detected</strong>
          <p class="banner-desc">
            Planned bill reservations exceed current cash by
            <strong>{{ money(sum.shortfall) }}</strong>. Adjust your commitments or update your payday schedule to protect essential bills.
          </p>
        </div>
      </div>
      <button
        type="button"
        class="banner-action-btn"
        @click="page = 'Plan'"
      >
        Review Monthly Plan ›
      </button>
    </div>

    <!-- Koshi Responsive Bento Composition (12-Column Grid) -->
    <section
      class="kos-composition overview-koshi-composition"
      kos-collapse="sm"
    >
      <div class="kos-grid kos-gap-4 overview-bento-grid" kos-cols="12">
        <!-- 1. Safe to Spend: top-left focal bento tile (4 cols on desktop) -->
        <div kos-col-span="4" class="koshi-cell kos-cq cell-safe">
          <SafeToSpendHero />
        </div>

        <!-- 2. Savings Goals: top-center bento tile (4 cols on desktop) -->
        <div kos-col-span="4" class="koshi-cell kos-cq cell-savings">
          <SavingsSection />
        </div>

        <!-- 3. Coming Up: tall right bento column spanning 2 rows (4 cols x 2 rows) -->
        <aside
          kos-col-span="4"
          kos-row-span="2"
          class="koshi-cell kos-cq cell-upcoming"
        >
          <ComingUpSection />
        </aside>

        <!-- 4. Monthly Plan: wide bottom-left bento showcase (8 cols on desktop) -->
        <div kos-col-span="8" class="koshi-cell kos-cq cell-plan">
          <MonthlyPlanSection />
        </div>
      </div>
    </section>

    <!-- Optional Supporting Financial Details (collapsed by default for calm ADHD-friendly view) -->
    <section
      class="supporting-financial-details"
      aria-labelledby="supporting-details-title"
    >
      <div class="supporting-details-header">
        <button
          type="button"
          id="supporting-details-toggle"
          class="supporting-details-toggle-btn"
          :aria-expanded="showFinancialDetails"
          aria-controls="supporting-details-content"
          @click="showFinancialDetails = !showFinancialDetails"
        >
          <div class="supporting-toggle-text">
            <h2 id="supporting-details-title" class="supporting-details-heading">
              Supporting Financial Details
            </h2>
            <span class="supporting-details-caption">
              Accounts and recent transaction ledger
            </span>
          </div>
          <span class="supporting-toggle-badge" aria-hidden="true">
            {{ showFinancialDetails ? "Hide details ▲" : "Show details ▼" }}
          </span>
        </button>
      </div>

      <div
        v-show="showFinancialDetails"
        id="supporting-details-content"
        class="supporting-details-body"
      >
        <StatGrid />
        <MiniTransactionsCard />
      </div>
    </section>
  </div>
</template>

<style scoped>
.editorial-overview {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

/* Conditional Critical Shortfall Alert */
.critical-shortfall-banner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1.25rem;
  padding: 1.125rem 1.5rem;
  background: #fff5f5;
  border: 1px solid #fca5a5;
  border-left: 5px solid #dc2626;
  border-radius: 0.5rem;
  box-shadow: 0 1px 3px rgba(220, 38, 38, 0.08);
}

.banner-content {
  display: flex;
  align-items: flex-start;
  gap: 0.875rem;
}

.banner-icon {
  font-size: 1.35rem;
  line-height: 1.2;
}

.banner-text {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}

.banner-title {
  font-size: 0.9375rem;
  color: #991b1b;
}

.banner-desc {
  font-size: 0.875rem;
  color: #7f1d1d;
  line-height: 1.45;
  margin: 0;
}

.banner-action-btn {
  background: #dc2626;
  color: #ffffff;
  border: none;
  font-size: 0.8125rem;
  font-weight: 600;
  padding: 0.5rem 0.875rem;
  border-radius: 0.375rem;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 0.15s ease;
}

.banner-action-btn:hover {
  background: #b91c1c;
}

/* Koshi Bento Composition */
.overview-koshi-composition {
  inline-size: 100%;
}

.overview-bento-grid {
  align-items: stretch;
}

.koshi-cell {
  display: flex;
  flex-direction: column;
  min-inline-size: 0;
  block-size: 100%;
}

/* Intermediate tablet bento tier (above Koshi's 32rem sm collapse, below wide 3-col bento) */
@container (32rem < inline-size <= 54rem) {
  .overview-bento-grid > .cell-safe,
  .overview-bento-grid > .cell-savings {
    grid-column: span 6;
    grid-row: auto;
  }

  .overview-bento-grid > .cell-upcoming,
  .overview-bento-grid > .cell-plan {
    grid-column: 1 / -1;
    grid-row: auto;
  }
}

.supporting-financial-details {
  margin-block-start: 0;
}

.supporting-details-header {
  padding-block-start: 0;
}

.supporting-details-toggle-btn {
  border-radius: var(--radius-xl, 1rem);
  padding: 1rem 1.375rem;
}

@media (max-width: 48rem) {
  .critical-shortfall-banner {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
