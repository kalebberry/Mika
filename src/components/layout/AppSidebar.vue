<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick } from "vue";
import {
  useBudget,
  navItems,
  type PageName,
} from "../../composables/useBudget";

const { page, collapsed, isMobileMenuOpen } = useBudget();

const isMoreOpen = ref(false);
const moreBtnRef = ref<HTMLButtonElement | null>(null);
const sheetRef = ref<HTMLElement | null>(null);

const primaryPages: { label: PageName; displayLabel: string; icon: string }[] = [
  { label: "Overview", displayLabel: "Overview", icon: "⌂" },
  { label: "Plan", displayLabel: "Plan", icon: "▤" },
  { label: "Accounts", displayLabel: "Accounts", icon: "💳" },
  { label: "Transactions", displayLabel: "Activity", icon: "↕" },
];

const secondaryPages: PageName[] = [
  "Insights",
  "Settings",
  "Budgets",
  "Recurring Bills",
  "Pots",
];

const isSecondaryActive = computed(() => secondaryPages.includes(page.value));

const activeSecondaryItem = computed(() => {
  return navItems.find(([label]) => label === page.value);
});

// Primary items to show in the mobile bottom navigation bar (4 primary items)
const mobilePrimaryItems: PageName[] = [
  "Overview",
  "Plan",
  "Accounts",
  "Transactions",
];

function isMobilePrimary(label: PageName): boolean {
  return mobilePrimaryItems.includes(label);
}

function selectPage(label: PageName) {
  const wasMoreOpen = isMoreOpen.value;
  page.value = label;
  isMoreOpen.value = false;
  isMobileMenuOpen.value = false;
  if (wasMoreOpen) {
    nextTick(() => {
      moreBtnRef.value?.focus();
    });
  }
}

function toggleMore() {
  isMoreOpen.value = !isMoreOpen.value;
  isMobileMenuOpen.value = isMoreOpen.value;
  if (isMoreOpen.value) {
    nextTick(() => {
      const firstBtn = sheetRef.value?.querySelector<HTMLElement>(
        "button.mobile-more-item",
      );
      firstBtn?.focus();
    });
  }
}

function closeMore() {
  if (isMoreOpen.value) {
    isMoreOpen.value = false;
    isMobileMenuOpen.value = false;
    moreBtnRef.value?.focus();
  }
}

function onKeydown(e: KeyboardEvent) {
  if (!isMoreOpen.value) return;
  if (e.key === "Escape") {
    e.preventDefault();
    closeMore();
    return;
  }
  if (e.key === "Tab" && sheetRef.value) {
    const focusables = Array.from(
      sheetRef.value.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    );
    if (focusables.length === 0) return;
    const first = focusables[0]!;
    const last = focusables[focusables.length - 1]!;
    const active = document.activeElement as HTMLElement | null;
    if (e.shiftKey) {
      if (active === first || !sheetRef.value.contains(active)) {
        e.preventDefault();
        last.focus();
      }
    } else {
      if (active === last || !sheetRef.value.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    }
  }
}

onMounted(() => {
  window.addEventListener("keydown", onKeydown);
});

onUnmounted(() => {
  window.removeEventListener("keydown", onKeydown);
});
</script>

<template>
  <aside class="sidebar">
    <a
      class="brand"
      href="#"
      @click.prevent="page = 'Overview'"
      aria-label="Budget - Go to Overview"
    >
      <span class="brand-mark">m.</span>
      <span class="brand-name">mika<span class="brand-dot">.</span></span>
    </a>
    <nav aria-label="Main navigation">
      <button
        v-for="item in primaryPages"
        :key="item.label"
        :class="{
          active: page === item.label || (item.label === 'Transactions' && page === 'Transactions'),
        }"
        @click="selectPage(item.label)"
        :aria-current="page === item.label ? 'page' : undefined"
        :title="item.displayLabel"
      >
        <span
          class="nav-icon"
          :class="{
            'has-svg': item.label === 'Accounts' || item.label === 'Plan' || item.label === 'Transactions',
          }"
        >
          <svg
            v-if="item.label === 'Accounts'"
            class="sidebar-icon-svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <rect x="2" y="5" width="20" height="14" rx="2" />
            <line x1="2" y1="10" x2="22" y2="10" />
          </svg>
          <svg
            v-else-if="item.label === 'Plan'"
            class="sidebar-icon-svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <line x1="9" y1="9" x2="15" y2="9" />
            <line x1="9" y1="13" x2="15" y2="13" />
            <line x1="9" y1="17" x2="13" y2="17" />
          </svg>
          <svg
            v-else-if="item.label === 'Transactions'"
            class="sidebar-icon-svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <polyline points="17 11 12 6 7 11" />
            <polyline points="17 18 12 13 7 18" />
          </svg>
          <template v-else>{{ item.icon }}</template>
        </span>
        <span class="nav-label">{{ item.displayLabel }}</span>
      </button>

      <!-- Mobile More (Overflow) Trigger -->
      <button
        ref="moreBtnRef"
        type="button"
        class="mobile-more-btn"
        :class="{ active: isSecondaryActive }"
        @click="toggleMore"
        :aria-expanded="isMoreOpen"
        aria-haspopup="dialog"
        :aria-current="isSecondaryActive ? 'page' : undefined"
        title="More destinations"
      >
        <span class="nav-icon">⋯</span>
        <span class="nav-label">More</span>
      </button>
    </nav>

    <!-- Mobile Secondary Overflow Drawer / Sheet -->
    <div v-if="isMoreOpen" class="mobile-more-overlay" @click.self="closeMore">
      <div
        ref="sheetRef"
        class="mobile-more-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="More destinations"
      >
        <div class="mobile-more-header">
          <span class="mobile-more-title">More Destinations</span>
          <button
            type="button"
            class="mobile-more-close"
            @click="closeMore"
            aria-label="Close menu"
          >
            ✕
          </button>
        </div>
        <div class="mobile-more-list">
          <button
            type="button"
            class="mobile-more-item"
            :class="{ active: page === 'Insights' }"
            @click="selectPage('Insights')"
          >
            <span class="more-item-icon">
              <svg
                class="sidebar-icon-svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2.2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <line x1="18" y1="20" x2="18" y2="10" />
                <line x1="12" y1="20" x2="12" y2="4" />
                <line x1="6" y1="20" x2="6" y2="14" />
              </svg>
            </span>
            <div class="more-item-text">
              <strong>Your Insights</strong>
              <small>Spending trends and commitments timeline</small>
            </div>
            <span
              v-if="page === 'Insights'"
              class="more-item-check"
              aria-hidden="true"
              >✓</span
            >
          </button>

          <button
            type="button"
            class="mobile-more-item"
            :class="{ active: page === 'Settings' }"
            @click="selectPage('Settings')"
          >
            <span class="more-item-icon">⚙</span>
            <div class="more-item-text">
              <strong>Settings</strong>
              <small>Manage workspace, payday & preferences</small>
            </div>
            <span
              v-if="page === 'Settings'"
              class="more-item-check"
              aria-hidden="true"
              >✓</span
            >
          </button>

          <div class="more-divider" style="margin: 0.5rem 0; border-top: 1px solid #e8e6df;"></div>

          <button
            type="button"
            class="mobile-more-item"
            :class="{ active: page === 'Budgets' }"
            @click="selectPage('Budgets')"
          >
            <span class="more-item-icon">◔</span>
            <div class="more-item-text">
              <strong>Legacy Budgets</strong>
              <small>Previous standalone budgets view</small>
            </div>
          </button>

          <button
            type="button"
            class="mobile-more-item"
            :class="{ active: page === 'Recurring Bills' }"
            @click="selectPage('Recurring Bills')"
          >
            <span class="more-item-icon">▤</span>
            <div class="more-item-text">
              <strong>Legacy Bills</strong>
              <small>Previous standalone bills view</small>
            </div>
          </button>

          <button
            type="button"
            class="mobile-more-item"
            :class="{ active: page === 'Pots' }"
            @click="selectPage('Pots')"
          >
            <span class="more-item-icon">▣</span>
            <div class="more-item-text">
              <strong>Legacy Pots</strong>
              <small>Previous standalone pots view</small>
            </div>
          </button>
        </div>
      </div>
    </div>

    <!-- Secondary Navigation & Sidebar Footer -->
    <div class="sidebar-bottom">
      <button
        type="button"
        class="secondary-sidebar-btn"
        :class="{ active: page === 'Settings' }"
        @click="selectPage('Settings')"
        :aria-current="page === 'Settings' ? 'page' : undefined"
        title="Settings"
      >
        <span class="nav-icon">⚙</span>
        <span class="nav-label">Settings</span>
      </button>

      <div class="local-note" v-if="!collapsed">
        <span class="small-icon">✓</span> A little clarity, every day.
      </div>
      <button
        @click="collapsed = !collapsed"
        :aria-label="collapsed ? 'Expand menu' : 'Minimize menu'"
      >
        <span class="nav-icon">{{ collapsed ? "›" : "‹" }}</span>
        <span class="nav-label">Minimize menu</span>
      </button>
    </div>
  </aside>
</template>
