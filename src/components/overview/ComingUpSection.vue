<script setup lang="ts">
import { computed } from "vue";
import { useBudget } from "../../composables/useBudget";
import { useModal } from "../../composables/useModal";
import { money, date, frequencyLabel } from "../../utils/format";
import {
  today,
  reserveBillsBreakdown,
  getBillOccurrenceStatus,
} from "../../model";

const {
  state,
  dailyPayday,
  dailyAttentionSummary,
  sum,
  page,
} = useBudget();
const { open } = useModal();

const payday = computed(() => dailyPayday.value);
const formattedPayday = computed(() =>
  payday.value.date ? date(payday.value.date) : "Not set",
);

// Upcoming obligations from bills breakdown
const upcomingBills = computed(() => {
  const breakdown = reserveBillsBreakdown(state.value, today());
  const currentShortfall = sum.value.shortfall;
  return (breakdown.details || []).slice(0, 4).map((d) => {
    const occStatus = getBillOccurrenceStatus(state.value, d.bill, d.dueDate);
    const isPaid =
      occStatus.status === "paid" ||
      occStatus.status === "overpaid" ||
      occStatus.isSettled;
    const isOverdue = d.dueDate < today() && !isPaid;

    return {
      id: d.bill.id,
      name: d.bill.name,
      dueDate: d.dueDate,
      amount: d.amount,
      isPaid,
      isOverdue,
      status: occStatus.status,
      // Distinguish fully funded in cash from unfunded
      isCashReserved: currentShortfall === 0,
      isShortfall: currentShortfall > 0,
    };
  });
});

const upcomingTotal = computed(() =>
  upcomingBills.value.reduce((acc, b) => acc + (b.amount || 0), 0),
);

function handlePayBill(billId: string, dueDate: string) {
  open("Pay bill", billId, dueDate);
}
</script>

<template>
  <div class="coming-up-pane">
    <!-- Header -->
    <div class="coming-up-header">
      <h3 class="coming-up-title">Coming Up</h3>
      <button
        type="button"
        class="text-link small"
        @click="page = 'Plan'"
        title="View full schedule in Plan"
      >
        View Plan ›
      </button>
    </div>

    <!-- 1. Next Payday Strip -->
    <div class="payday-strip">
      <div class="payday-main">
        <span class="payday-icon" aria-hidden="true">📅</span>
        <div class="payday-info">
          <span class="payday-label">Next Payday</span>
          <strong class="payday-date">{{ formattedPayday }}</strong>
          <small class="payday-countdown muted">({{ payday.daysLabel }})</small>
        </div>
      </div>
      <button
        type="button"
        class="text-link small payday-settings-btn"
        @click="page = 'Settings'"
        title="Manage payday schedule"
      >
        Settings ↗
      </button>
    </div>

    <!-- 2. Upcoming Financial Obligations -->
    <div class="obligations-container">
      <span class="section-subcaption">Upcoming Commitments</span>

      <div v-if="upcomingBills.length === 0" class="empty-upcoming">
        <p class="muted small">No upcoming bills due before next payday.</p>
      </div>

      <ul v-else class="obligations-list">
        <li
          v-for="bill in upcomingBills"
          :key="bill.id + '-' + bill.dueDate"
          class="obligation-item"
          :class="{ 'is-paid': bill.isPaid, 'is-shortfall': bill.isShortfall }"
        >
          <div class="obligation-left">
            <span
              class="obligation-dot"
              aria-hidden="true"
            ></span>
            <div class="obligation-meta">
              <span class="obligation-name">{{ bill.name }}</span>
              <span class="obligation-due muted small">
                Due {{ date(bill.dueDate) }}
              </span>
            </div>
          </div>

          <div class="obligation-right">
            <strong class="obligation-amount">{{ money(bill.amount) }}</strong>

            <!-- Relevant funding or payment status -->
            <div class="obligation-status">
              <span v-if="bill.isPaid" class="status-badge paid">
                Paid ✓
              </span>
              <span
                v-else-if="bill.isShortfall"
                class="status-badge danger"
              >
                Unfunded
              </span>
              <span
                v-else
                class="status-badge funded"
              >
                Reserved in cash
              </span>

              <!-- Actionable pay action if unpaid -->
              <button
                v-if="!bill.isPaid"
                type="button"
                class="btn-quick-pay"
                @click="handlePayBill(bill.id, bill.dueDate)"
                aria-label="Pay bill"
              >
                Pay ›
              </button>
            </div>
          </div>
        </li>
      </ul>
    </div>

    <!-- Bottom-anchored Bento Footer -->
    <div v-if="upcomingBills.length > 0" class="coming-up-footer">
      <span class="coming-up-footer-label">
        {{ upcomingBills.length }} upcoming
        {{ upcomingBills.length === 1 ? "commitment" : "commitments" }}
      </span>
      <strong class="coming-up-footer-total">{{ money(upcomingTotal) }}</strong>
    </div>
  </div>
</template>

<style scoped>
.coming-up-pane {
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

.coming-up-header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 0.5rem;
  border-bottom: 1px solid var(--color-border, #e8e6df);
  padding-block-end: 0.625rem;
}

.coming-up-header .text-link,
.payday-settings-btn {
  white-space: nowrap;
  flex-shrink: 0;
}

.coming-up-title {
  font-weight: 700;
  margin: 0;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  font-size: 0.75rem;
  color: var(--color-muted, #65645c);
}

.payday-strip {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
  padding: 0.75rem 0.875rem;
  background: var(--color-bg, #f7f6f2);
  border-radius: var(--radius-md, 0.5rem);
}

.payday-main {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  min-inline-size: 0;
}

.payday-icon {
  font-size: 1.125rem;
}

.payday-info {
  display: flex;
  align-items: baseline;
  gap: 0.35rem;
  flex-wrap: wrap;
}

.payday-label {
  font-size: 0.75rem;
  color: var(--color-muted, #65645c);
}

.payday-date {
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--color-text, #25251f);
}

.payday-countdown {
  font-size: 0.75rem;
}

.obligations-container {
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
  flex: 1;
}

.section-subcaption {
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--color-muted, #65645c);
}

.obligations-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

/* When Coming Up spans full width on tablet with 2+ bills, flow into a 2-col bento sub-grid */
@container kos-cq (inline-size > 34rem) {
  .obligations-list:has(> :nth-child(2)) {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.625rem;
  }
}

.obligation-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5625rem 0.75rem;
  background: #fbfbfa;
  border: 1px solid #edebe4;
  border-radius: var(--radius-md, 0.5rem);
  font-size: 0.8125rem;
  transition: border-color 0.15s ease;
}

.obligation-item:hover {
  border-color: #d8d5cb;
}

.obligation-item.is-paid {
  opacity: 0.75;
}

.obligation-item.is-shortfall {
  border-color: #fecaca;
  background: #fffafa;
}

.obligation-left {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-inline-size: 0;
}

.obligation-dot {
  inline-size: 0.4375rem;
  block-size: 0.4375rem;
  border-radius: 50%;
  background: var(--color-primary, #277c78);
  flex-shrink: 0;
}

.obligation-item.is-paid .obligation-dot {
  background: #9ca3af;
}

.obligation-item.is-shortfall .obligation-dot {
  background: #dc2626;
}

.obligation-meta {
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
  min-inline-size: 0;
}

.obligation-name {
  font-weight: 600;
  color: var(--color-text, #25251f);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.obligation-due {
  font-size: 0.6875rem;
}

.obligation-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.2rem;
  flex-shrink: 0;
}

.obligation-amount {
  font-variant-numeric: tabular-nums;
  color: var(--color-text, #25251f);
}

.obligation-status {
  display: flex;
  align-items: center;
  gap: 0.35rem;
}

.status-badge {
  font-size: 0.625rem;
  font-weight: 600;
  padding: 0.1rem 0.35rem;
  border-radius: 0.25rem;
}

.status-badge.funded {
  background: #e8f5e9;
  color: #1b5e20;
}

.status-badge.paid {
  background: #f3f4f6;
  color: #4b5563;
}

.status-badge.danger {
  background: #fee2e2;
  color: #991b1b;
}

.btn-quick-pay {
  background: transparent;
  border: none;
  color: var(--color-primary, #277c78);
  font-weight: 600;
  font-size: 0.6875rem;
  cursor: pointer;
  padding: 0;
}

.btn-quick-pay:hover {
  text-decoration: underline;
}

.empty-upcoming {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0.875rem;
  background: var(--color-bg, #f7f6f2);
  border-radius: var(--radius-md, 0.5rem);
  text-align: center;
}

.empty-upcoming p {
  margin: 0;
}

.coming-up-footer {
  margin-block-start: auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
  padding-block-start: 0.625rem;
  border-top: 1px solid var(--color-border, #e8e6df);
  font-size: 0.8125rem;
}

.coming-up-footer-label {
  color: var(--color-muted, #65645c);
}

.coming-up-footer-total {
  font-variant-numeric: tabular-nums;
  color: var(--color-text, #25251f);
}
</style>
