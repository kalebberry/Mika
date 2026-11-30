<script setup lang="ts">
import { ref, computed } from "vue";
import { useBudget } from "../../composables/useBudget";
import { useModal } from "../../composables/useModal";
import { money, pct, date } from "../../utils/format";
import { formatMonthYear, today, type AllocationItem } from "../../model";

const {
  state,
  getMonthlyPlan,
  toggleProtectBill,
  categoryRecent,
  navigateToTransaction,
} = useBudget();
const { open } = useModal();

const selectedMonth = ref<string>(today().slice(0, 7));
const expandedRowId = ref<string | null>(null);

const plan = computed(() => getMonthlyPlan(selectedMonth.value));

const formattedCurrentMonth = computed(() =>
  formatMonthYear(selectedMonth.value),
);

function prevMonth() {
  const [y, m] = selectedMonth.value.split("-").map(Number);
  const prevDate = new Date(y!, m! - 2, 1);
  selectedMonth.value = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, "0")}`;
  expandedRowId.value = null;
}

function nextMonth() {
  const [y, m] = selectedMonth.value.split("-").map(Number);
  const nextDate = new Date(y!, m!, 1);
  selectedMonth.value = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, "0")}`;
  expandedRowId.value = null;
}

function goToCurrentMonth() {
  selectedMonth.value = today().slice(0, 7);
  expandedRowId.value = null;
}

function toggleExpand(id: string) {
  expandedRowId.value = expandedRowId.value === id ? null : id;
}

function getBillTransactions(billId: string) {
  const rawId = billId.replace(/^plan-bill-/, "");
  return (state.value.transactions || [])
    .filter(
      (t) =>
        t.billId === rawId &&
        t.date.startsWith(selectedMonth.value) &&
        t.status !== "scheduled",
    )
    .slice(0, 5);
}

function getBudgetTransactions(category: string) {
  return (state.value.transactions || [])
    .filter(
      (t) =>
        t.category.toLowerCase() === category.toLowerCase() &&
        t.date.startsWith(selectedMonth.value) &&
        t.status !== "scheduled" &&
        !t.billId,
    )
    .slice(0, 5);
}

function getBudgetRemainingPct(item: AllocationItem): number {
  const intended = item.intendedAmount || 0;
  if (intended <= 0) return 0;
  const rem =
    item.remainingMonthlyBudget !== undefined
      ? item.remainingMonthlyBudget
      : Math.max(0, intended - (item.spentAmount || 0));
  return Math.min(100, Math.max(0, Math.round((rem / intended) * 100)));
}
</script>

<template>
  <div class="plan-workspace" role="region" aria-label="Monthly Plan Workspace">
    <!-- 1. Month Navigation Header -->
    <header class="plan-header">
      <div class="month-navigator">
        <button
          type="button"
          class="month-nav-btn"
          @click="prevMonth"
          aria-label="Previous month"
          title="Previous month"
        >
          ‹
        </button>
        <div class="month-display">
          <h2 class="month-title">{{ formattedCurrentMonth }}</h2>
          <span
            v-if="plan.isCurrentMonth"
            class="month-pill current-pill"
          >
            Current Month
          </span>
          <span
            v-else-if="plan.isFutureMonth"
            class="month-pill future-pill"
          >
            Planning Ahead
          </span>
          <span
            v-else
            class="month-pill historical-pill"
          >
            Historical Record
          </span>
        </div>
        <button
          type="button"
          class="month-nav-btn"
          @click="nextMonth"
          aria-label="Next month"
          title="Next month"
        >
          ›
        </button>
      </div>

      <div class="plan-header-controls">
        <button
          v-if="!plan.isCurrentMonth"
          type="button"
          class="secondary text-link reset-month-btn"
          @click="goToCurrentMonth"
        >
          Return to Current Month
        </button>
        <button
          type="button"
          class="primary small btn-plan-primary-add"
          @click="open('Add bill')"
        >
          ＋ Add bill
        </button>
      </div>
    </header>

    <!-- Future Month Planning Context Banner -->
    <div
      v-if="plan.isFutureMonth"
      class="plan-notice-banner future-notice"
      role="note"
    >
      <span class="notice-icon" aria-hidden="true">💡</span>
      <div class="notice-content">
        <strong>Pre-funding Next Month:</strong>
        Allocating money toward upcoming obligations in {{ formattedCurrentMonth }} reserves cash directly from your current Safe to Spend cushion ({{ money(plan.currentSafeToSpend) }}).
      </div>
    </div>

    <!-- Historical Month Notice Banner -->
    <div
      v-if="plan.isHistoricalMonth"
      class="plan-notice-banner historical-notice"
      role="note"
    >
      <span class="notice-icon" aria-hidden="true">📜</span>
      <div class="notice-content">
        <strong>Historical Record:</strong>
        Displaying actual recorded spending for {{ formattedCurrentMonth }}. Historical allocation snapshots and budget limits are not stored in the v5 schema.
      </div>
    </div>

    <!-- Shortfall Warning Banner -->
    <div
      v-if="plan.currentShortfall > 0"
      class="plan-notice-banner shortfall-notice"
      role="alert"
    >
      <span class="notice-icon" aria-hidden="true">⚠️</span>
      <div class="notice-content">
        <strong>Cash Shortfall Detected:</strong>
        Planned commitments exceed available cash by {{ money(plan.currentShortfall) }}. Safe to Spend is currently $0.00.
      </div>
    </div>

    <!-- 2. Surplus Cushion & Allocation Summary -->
    <section class="plan-summary-bar" aria-label="Monthly Financial Summary">
      <div class="summary-metric hero-metric">
        <span class="metric-caption">Safe to Spend Cushion</span>
        <strong class="metric-value safe-value">
          {{ money(plan.currentSafeToSpend) }}
        </strong>
        <small class="metric-hint">Available spendable surplus</small>
      </div>

      <div class="summary-divider" aria-hidden="true"></div>

      <div class="summary-metric">
        <span class="metric-caption">Total Committed</span>
        <strong class="metric-value">
          {{
            plan.totalMonthlyIntended !== undefined
              ? money(plan.totalMonthlyIntended)
              : "—"
          }}
        </strong>
        <small class="metric-hint">Bills & Living Targets</small>
      </div>

      <div class="summary-metric">
        <span class="metric-caption">Total Spent</span>
        <strong class="metric-value">
          {{ money(plan.totalMonthlySpent) }}
        </strong>
        <small class="metric-hint">Net Monthly Outflows</small>
      </div>

      <div class="summary-metric">
        <span class="metric-caption">Remaining Available</span>
        <strong class="metric-value">
          {{
            plan.totalMonthlyAvailable !== undefined
              ? money(plan.totalMonthlyAvailable)
              : "—"
          }}
        </strong>
        <small class="metric-hint">Unspent Allocated Cash</small>
      </div>
    </section>

    <!-- 3. Section: Fixed Bills & Commitments -->
    <section class="allocation-section" aria-labelledby="heading-bills">
      <div class="section-title-row">
        <div class="title-with-badge">
          <h3 id="heading-bills">Fixed Bills & Commitments</h3>
          <span class="count-tag">{{ plan.bills.length }}</span>
        </div>
        <div class="section-header-actions">
          <div class="group-totals">
            <span v-if="plan.billsSummary.intendedTotal !== undefined">
              Target: <strong>{{ money(plan.billsSummary.intendedTotal) }}</strong>
            </span>
            <span v-if="plan.billsSummary.spentTotal !== undefined">
              Paid: <strong>{{ money(plan.billsSummary.spentTotal) }}</strong>
            </span>
          </div>
          <button
            type="button"
            class="btn-section-add"
            @click="open('Add bill')"
            aria-label="Add recurring bill"
          >
            ＋ Add bill
          </button>
        </div>
      </div>

      <div v-if="plan.bills.length === 0" class="empty-group">
        <p class="muted">No recurring bills due in {{ formattedCurrentMonth }}.</p>
        <button
          type="button"
          class="secondary small"
          @click="open('Add bill')"
        >
          ＋ Add recurring bill
        </button>
      </div>

      <div v-else class="allocation-rows-list">
        <div
          v-for="item in plan.bills"
          :key="item.id"
          class="allocation-row-item"
          :class="{ 'is-expanded': expandedRowId === item.id }"
        >
          <div
            class="row-main-bar"
            role="button"
            tabindex="0"
            :aria-expanded="expandedRowId === item.id"
            :aria-controls="'drawer-' + item.id"
            @click="toggleExpand(item.id)"
            @keydown.enter="toggleExpand(item.id)"
            @keydown.space.prevent="toggleExpand(item.id)"
          >
            <div class="row-left">
              <span class="row-indicator-dot" :style="{ background: item.color }"></span>
              <div class="row-identity">
                <span class="row-name">{{ item.name }}</span>
                <span v-if="item.dueDate" class="row-due-date muted small">
                  Due {{ date(item.dueDate) }}
                </span>
              </div>
            </div>

            <div class="row-right">
              <div class="row-amount-col">
                <strong class="row-primary-amount">
                  {{ money(item.intendedAmount || 0) }}
                </strong>
                <span v-if="item.isPaid" class="row-status-text paid-text">
                  Paid in full
                </span>
                <span v-else-if="item.isPartiallyPaid" class="row-status-text warning-text">
                  {{ money(item.spentAmount || 0) }} paid
                </span>
                <span v-else-if="item.isPreFunded" class="row-status-text prefunded-text">
                  Pre-funded in cash
                </span>
                <span v-else-if="item.fundingStatus === 'funded'" class="row-status-text funded-text">
                  Reserved in cash
                </span>
                <span v-else class="row-status-text unfunded-text">
                  Unfunded
                </span>
              </div>

              <span
                class="row-status-pill"
                :class="item.fundingStatus"
              >
                <template v-if="item.isPaid">Paid ✓</template>
                <template v-else-if="item.isPartiallyPaid">Partial</template>
                <template v-else-if="item.isPreFunded">Pre-funded</template>
                <template v-else-if="item.fundingStatus === 'funded'">Funded</template>
                <template v-else>Unfunded</template>
              </span>

              <button
                type="button"
                class="row-expand-toggle"
                :aria-label="expandedRowId === item.id ? 'Collapse details' : 'Expand details'"
              >
                <span aria-hidden="true">{{ expandedRowId === item.id ? '▲' : '▼' }}</span>
              </button>
            </div>
          </div>

          <!-- Inline Drawer Details -->
          <div
            v-if="expandedRowId === item.id"
            :id="'drawer-' + item.id"
            class="row-drawer"
          >
            <div class="drawer-content">
              <div class="drawer-stats-grid">
                <div>
                  <span class="caption">Obligation Amount</span>
                  <strong>{{ money(item.intendedAmount || 0) }}</strong>
                </div>
                <div>
                  <span class="caption">Amount Paid</span>
                  <strong>{{ money(item.spentAmount || 0) }}</strong>
                </div>
                <div>
                  <span class="caption">Still to Pay</span>
                  <strong>{{ money(Math.max(0, (item.intendedAmount || 0) - (item.spentAmount || 0))) }}</strong>
                </div>
                <div>
                  <span class="caption">Cash Protected</span>
                  <strong>{{ money(item.allocatedAmount || 0) }}</strong>
                </div>
              </div>

              <!-- Future Month Pre-Funding Toggle -->
              <div v-if="plan.isFutureMonth" class="prefund-toggle-box">
                <div>
                  <strong>Pre-fund from Current Cash</strong>
                  <p class="muted small">
                    Reserve {{ money(item.intendedAmount || 0) }} from your current Safe to Spend buffer so this bill is secured before next month begins.
                  </p>
                </div>
                <button
                  type="button"
                  class="secondary small"
                  @click.stop="toggleProtectBill(item.id.replace(/^plan-bill-/, ''))"
                >
                  {{ item.isPreFunded ? 'Release Pre-funding' : 'Pre-fund Bill Now' }}
                </button>
              </div>

              <!-- Recent Bill Payments -->
              <div class="drawer-transactions">
                <span class="caption">Recent Payments for this Bill</span>
                <ul v-if="getBillTransactions(item.id).length > 0" class="drawer-tx-list">
                  <li
                    v-for="tx in getBillTransactions(item.id)"
                    :key="tx.id"
                    class="drawer-tx-item"
                    @click="navigateToTransaction(tx.id)"
                  >
                    <span>{{ date(tx.date) }} · {{ tx.name }}</span>
                    <strong>{{ money(Math.abs(tx.amount)) }}</strong>
                  </li>
                </ul>
                <p v-else class="muted small">No payment recorded yet for this occurrence.</p>
              </div>

              <!-- Quick Actions -->
              <div class="drawer-actions-bar">
                <div class="drawer-actions-left">
                  <button
                    v-if="!item.isPaid && !plan.isFutureMonth"
                    type="button"
                    class="primary small"
                    @click="open('Pay bill', item.id.replace(/^plan-bill-/, ''))"
                  >
                    Record Bill Payment ›
                  </button>
                  <button
                    type="button"
                    class="secondary small"
                    @click="open('Edit bill', item.id.replace(/^plan-bill-/, ''))"
                  >
                    Edit Bill
                  </button>
                </div>
                <button
                  type="button"
                  class="text-link danger small btn-drawer-delete"
                  @click="open('Delete bill', item.id.replace(/^plan-bill-/, ''))"
                >
                  Delete Bill
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 4. Section: Living Expenses -->
    <section class="allocation-section" aria-labelledby="heading-living">
      <div class="section-title-row">
        <div class="title-with-badge">
          <h3 id="heading-living">Living Expenses</h3>
          <span class="count-tag">{{ plan.livingExpenses.length }}</span>
        </div>
        <div class="section-header-actions">
          <div class="group-totals">
            <span v-if="plan.livingSummary.intendedTotal !== undefined">
              Target: <strong>{{ money(plan.livingSummary.intendedTotal) }}</strong>
            </span>
            <span v-if="plan.livingSummary.spentTotal !== undefined">
              Spent: <strong>{{ money(plan.livingSummary.spentTotal) }}</strong>
            </span>
          </div>
          <button
            type="button"
            class="btn-section-add"
            @click="open('Add budget')"
            aria-label="Add category budget"
          >
            ＋ Add category
          </button>
        </div>
      </div>

      <div v-if="plan.livingExpenses.length === 0" class="empty-group">
        <p class="muted">No category budgets created yet.</p>
        <button
          type="button"
          class="secondary small"
          @click="open('Add budget')"
        >
          ＋ Add budget category
        </button>
      </div>

      <div v-else class="allocation-rows-list">
        <div
          v-for="item in plan.livingExpenses"
          :key="item.id"
          class="allocation-row-item"
          :class="{ 'is-expanded': expandedRowId === item.id }"
        >
          <div
            class="row-main-bar"
            role="button"
            tabindex="0"
            :aria-expanded="expandedRowId === item.id"
            :aria-controls="'drawer-' + item.id"
            @click="toggleExpand(item.id)"
            @keydown.enter="toggleExpand(item.id)"
            @keydown.space.prevent="toggleExpand(item.id)"
          >
            <div class="row-left">
              <span class="row-indicator-dot" :style="{ background: item.color }"></span>
              <div class="row-identity">
                <span class="row-name">{{ item.name }}</span>
                <span class="row-remaining-caption muted small">
                  <template v-if="item.intendedAmount">
                    Limit: {{ money(item.intendedAmount) }} · Spent: {{ money(item.spentAmount || 0) }}
                  </template>
                  <template v-else>
                    {{ money(item.spentAmount || 0) }} spent
                  </template>
                </span>
              </div>
            </div>

            <div class="row-right">
              <!-- Depletion Gauge: Full bar represents 100% available budget; green is removed as funds are spent -->
              <div class="spending-gauge-container">
                <div
                  class="spending-gauge-track"
                  role="progressbar"
                  :aria-label="item.name + ' available budget'"
                  :aria-valuenow="getBudgetRemainingPct(item)"
                  aria-valuemin="0"
                  aria-valuemax="100"
                >
                  <div
                    class="spending-gauge-fill"
                    :class="{
                      overspent: item.isOverspent,
                      low: !item.isOverspent && getBudgetRemainingPct(item) <= 20 && getBudgetRemainingPct(item) > 0,
                      depleted: !item.isOverspent && getBudgetRemainingPct(item) === 0,
                    }"
                    :style="{
                      width: (item.isOverspent ? 100 : getBudgetRemainingPct(item)) + '%',
                      background: item.isOverspent
                        ? 'var(--color-danger, #c94736)'
                        : getBudgetRemainingPct(item) <= 20
                          ? '#f59e0b'
                          : item.color,
                    }"
                  ></div>
                </div>
                <span class="spending-gauge-text small tabular-nums">
                  <template v-if="item.isOverspent">
                    Over budget
                  </template>
                  <template v-else-if="item.intendedAmount">
                    {{ getBudgetRemainingPct(item) }}% left
                  </template>
                  <template v-else>
                    Uncapped
                  </template>
                </span>
              </div>

              <div class="row-amount-col">
                <strong
                  class="row-primary-amount"
                  :class="{ 'text-danger': item.isOverspent }"
                >
                  <template v-if="item.isOverspent">
                    -{{ money(item.overspentAmount || 0) }}
                  </template>
                  <template v-else-if="item.remainingMonthlyBudget !== undefined">
                    {{ money(item.remainingMonthlyBudget) }}
                  </template>
                  <template v-else>
                    {{ money(item.spentAmount || 0) }}
                  </template>
                </strong>
                <span class="row-status-text" :class="item.isOverspent ? 'warning-text' : 'funded-text'">
                  {{ item.isOverspent ? 'Over budget' : 'Remaining' }}
                </span>
              </div>

              <span
                class="row-status-pill"
                :class="{
                  overspent: item.isOverspent,
                  low: !item.isOverspent && getBudgetRemainingPct(item) <= 20 && getBudgetRemainingPct(item) > 0,
                  depleted: !item.isOverspent && getBudgetRemainingPct(item) === 0,
                  funded: !item.isOverspent && getBudgetRemainingPct(item) > 20,
                }"
              >
                <template v-if="item.isOverspent">Overspent</template>
                <template v-else-if="getBudgetRemainingPct(item) === 0">Depleted</template>
                <template v-else-if="getBudgetRemainingPct(item) <= 20">Low</template>
                <template v-else>Available</template>
              </span>

              <button
                type="button"
                class="row-expand-toggle"
                :aria-label="expandedRowId === item.id ? 'Collapse details' : 'Expand details'"
              >
                <span aria-hidden="true">{{ expandedRowId === item.id ? '▲' : '▼' }}</span>
              </button>
            </div>
          </div>

          <!-- Inline Drawer Details -->
          <div
            v-if="expandedRowId === item.id"
            :id="'drawer-' + item.id"
            class="row-drawer"
          >
            <div class="drawer-content">
              <div class="drawer-stats-grid">
                <div>
                  <span class="caption">Monthly Target Limit</span>
                  <strong>{{ money(item.intendedAmount || 0) }}</strong>
                </div>
                <div>
                  <span class="caption">Net Spent This Month</span>
                  <strong>{{ money(item.spentAmount || 0) }}</strong>
                </div>
                <div>
                  <span class="caption">Available to Spend</span>
                  <strong :class="{ negative: item.isOverspent }">
                    {{ money(item.remainingMonthlyBudget || 0) }}
                  </strong>
                </div>
                <div>
                  <span class="caption">Cash Reserved</span>
                  <strong>{{ money(item.allocatedAmount || 0) }}</strong>
                </div>
              </div>

              <!-- Recent Category Transactions -->
              <div class="drawer-transactions">
                <span class="caption">Recent Expenses in {{ item.name }}</span>
                <ul
                  v-if="getBudgetTransactions(item.category || item.name).length > 0"
                  class="drawer-tx-list"
                >
                  <li
                    v-for="tx in getBudgetTransactions(item.category || item.name)"
                    :key="tx.id"
                    class="drawer-tx-item"
                    @click="navigateToTransaction(tx.id)"
                  >
                    <span>{{ date(tx.date) }} · {{ tx.name }}</span>
                    <strong>{{ money(Math.abs(tx.amount)) }}</strong>
                  </li>
                </ul>
                <p v-else class="muted small">No spending recorded in {{ item.name }} this month.</p>
              </div>

              <!-- Quick Actions -->
              <div class="drawer-actions-bar">
                <div class="drawer-actions-left">
                  <button
                    type="button"
                    class="primary small"
                    @click="open('Add transaction', '', item.category || item.name)"
                  >
                    ＋ Log Expense ›
                  </button>
                  <button
                    type="button"
                    class="secondary small"
                    @click="open('Edit budget', item.id.replace(/^plan-budget-/, ''))"
                  >
                    Edit Target Limit
                  </button>
                </div>
                <button
                  type="button"
                  class="text-link danger small btn-drawer-delete"
                  @click="open('Delete budget', item.id.replace(/^plan-budget-/, ''))"
                >
                  Delete Category
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 5. Section: Savings Goals -->
    <section class="allocation-section" aria-labelledby="heading-savings">
      <div class="section-title-row">
        <div class="title-with-badge">
          <h3 id="heading-savings">Savings Goals</h3>
          <span class="count-tag">{{ plan.savings.length }}</span>
        </div>
        <div class="section-header-actions">
          <div class="group-totals">
            <span>
              Total Saved: <strong>{{ money(plan.totalCumulativeSaved) }}</strong>
            </span>
            <span v-if="plan.totalSavingsTarget > 0">
              Target: <strong>{{ money(plan.totalSavingsTarget) }}</strong>
            </span>
          </div>
          <button
            type="button"
            class="btn-section-add"
            @click="open('Add pot')"
            aria-label="Create a savings goal"
          >
            ＋ Add goal
          </button>
        </div>
      </div>

      <div v-if="plan.savings.length === 0" class="empty-group">
        <p class="muted">No savings pots created yet.</p>
        <button
          type="button"
          class="secondary small"
          @click="open('Add pot')"
        >
          ＋ Create a savings pot
        </button>
      </div>

      <div v-else class="allocation-rows-list">
        <div
          v-for="item in plan.savings"
          :key="item.id"
          class="allocation-row-item"
          :class="{ 'is-expanded': expandedRowId === item.id }"
        >
          <div
            class="row-main-bar"
            role="button"
            tabindex="0"
            :aria-expanded="expandedRowId === item.id"
            :aria-controls="'drawer-' + item.id"
            @click="toggleExpand(item.id)"
            @keydown.enter="toggleExpand(item.id)"
            @keydown.space.prevent="toggleExpand(item.id)"
          >
            <div class="row-left">
              <span class="row-indicator-dot" :style="{ background: item.color }"></span>
              <div class="row-identity">
                <span class="row-name">{{ item.name }}</span>
                <span class="row-remaining-caption muted small">
                  {{ money(item.cumulativeSaved || 0) }} total saved
                </span>
              </div>
            </div>

            <div class="row-right">
              <!-- Cumulative Goal Progress Bar -->
              <div v-if="item.cumulativeTarget" class="spending-gauge-container">
                <div
                  class="spending-gauge-track"
                  role="progressbar"
                  :aria-label="item.name + ' goal progress'"
                  :aria-valuenow="Math.round(pct(item.cumulativeSaved || 0, item.cumulativeTarget))"
                  aria-valuemin="0"
                  aria-valuemax="100"
                >
                  <div
                    class="spending-gauge-fill"
                    :style="{
                      width: Math.min(100, pct(item.cumulativeSaved || 0, item.cumulativeTarget)) + '%',
                      background: item.color,
                    }"
                  ></div>
                </div>
                <span class="spending-gauge-text small tabular-nums">
                  {{ money(item.cumulativeSaved || 0) }} of {{ money(item.cumulativeTarget) }}
                </span>
              </div>

              <span
                class="row-status-pill"
                :class="item.fundingStatus"
              >
                <template v-if="item.fundingStatus === 'funded'">Target Met ✓</template>
                <template v-else>Active</template>
              </span>

              <button
                type="button"
                class="row-expand-toggle"
                :aria-label="expandedRowId === item.id ? 'Collapse details' : 'Expand details'"
              >
                <span aria-hidden="true">{{ expandedRowId === item.id ? '▲' : '▼' }}</span>
              </button>
            </div>
          </div>

          <!-- Inline Drawer Details -->
          <div
            v-if="expandedRowId === item.id"
            :id="'drawer-' + item.id"
            class="row-drawer"
          >
            <div class="drawer-content">
              <div class="drawer-stats-grid">
                <div>
                  <span class="caption">Total Saved Balance</span>
                  <strong>{{ money(item.cumulativeSaved || 0) }}</strong>
                </div>
                <div>
                  <span class="caption">Target Goal</span>
                  <strong>{{ item.cumulativeTarget ? money(item.cumulativeTarget) : 'No target set' }}</strong>
                </div>
                <div>
                  <span class="caption">Target Progress</span>
                  <strong>
                    {{
                      item.cumulativeTarget
                        ? ((item.cumulativeSaved || 0) / item.cumulativeTarget * 100).toFixed(1) + '%'
                        : '—'
                    }}
                  </strong>
                </div>
                <div>
                  <span class="caption">Cash Buffer Status</span>
                  <strong>100% Reserved in Cash</strong>
                </div>
              </div>

              <p class="muted small" style="margin-top: 0.75rem;">
                Money set aside in pots is protected from your Safe to Spend cushion without moving funds between external bank accounts.
              </p>

              <!-- Quick Actions -->
              <div class="drawer-actions-bar">
                <div class="drawer-actions-left">
                  <button
                    type="button"
                    class="primary small"
                    @click="open('Add money', item.id.replace(/^plan-pot-/, ''))"
                  >
                    ＋ Add Money ›
                  </button>
                  <button
                    type="button"
                    class="secondary small"
                    @click="open('Withdraw', item.id.replace(/^plan-pot-/, ''))"
                    :disabled="!(item.cumulativeSaved && item.cumulativeSaved > 0)"
                  >
                    Withdraw
                  </button>
                  <button
                    type="button"
                    class="secondary small"
                    @click="open('Edit pot', item.id.replace(/^plan-pot-/, ''))"
                  >
                    Edit Goal
                  </button>
                </div>
                <button
                  type="button"
                  class="text-link danger small btn-drawer-delete"
                  @click="open('Delete pot', item.id.replace(/^plan-pot-/, ''))"
                >
                  Delete Goal
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
