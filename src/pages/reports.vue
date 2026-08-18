<template>
  <div class="reports-page">
    <v-card class="report-preview" elevation="0">
      <header class="report-header">
        <div class="report-brand">
          <div class="report-mark">
            <v-icon size="27">mdi-file-chart-outline</v-icon>
          </div>

          <div>
            <strong>IN TIME</strong>
            <span>ADMINISTRATION</span>
          </div>
        </div>

        <div class="report-meta">
          <span>{{ localize(reportsCopy.preparedFor) }}</span>
          <small>{{ localize(reportsCopy.mockNotice) }}</small>
        </div>
      </header>

      <section class="report-title">
        <div>
          <span>{{ localize(reportsCopy.period) }}</span>
          <strong>{{ localize(reportsCopy.periodValue) }}</strong>
        </div>

        <h1>{{ localize(reportsCopy.title) }}</h1>
        <p>{{ localize(reportsCopy.subtitle) }}</p>
      </section>

      <div class="report-sections">
        <section
          v-for="(section, index) in reportsMock"
          :key="section.id"
          class="report-section"
        >
          <div class="section-heading">
            <span>{{ String(index + 1).padStart(2, '0') }}</span>

            <div class="section-icon">
              <v-icon size="22">{{ section.icon }}</v-icon>
            </div>

            <h2>{{ localize(section.title) }}</h2>
          </div>

          <div class="metrics-grid" :class="`metrics-grid--${section.id}`">
            <article v-for="metric in section.metrics" :key="metric.label.en" class="metric-card">
              <span>{{ localize(metric.label) }}</span>
              <strong>{{ metric.value }}</strong>
            </article>
          </div>
        </section>
      </div>

      <footer class="report-footer">
        <span>IN TIME · {{ localize(reportsCopy.mockNotice) }}</span>
        <span>01</span>
      </footer>
    </v-card>
  </div>
</template>

<script lang="ts" setup>
  import {
    type LocalizedText,
    reportsCopy,
    reportsMock,
  } from '@/data/adminDashboardMock'
  import { useAppStore } from '@/stores/app'

  const appStore = useAppStore()

  function localize (text: LocalizedText) {
    return text[appStore.locale]
  }
</script>

<style scoped>
.reports-page {
  color: rgb(var(--v-theme-on-background));
}

.report-preview {
  max-width: 1120px;
  margin-inline: auto;
  overflow: hidden;
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 22px;
  background: rgb(var(--v-theme-card));
  color: rgb(var(--v-theme-on-surface));
  box-shadow: 0 20px 54px rgba(var(--v-theme-on-background), 0.08) !important;
}

.report-header,
.report-brand,
.report-title > div,
.section-heading,
.report-footer {
  display: flex;
  align-items: center;
}

.report-header {
  justify-content: space-between;
  gap: 24px;
  padding: 25px 32px;
  border-bottom: 1px solid rgb(var(--v-theme-border));
}

.report-brand {
  gap: 11px;
}

.report-mark {
  width: 45px;
  height: 45px;
  display: grid;
  place-items: center;
  border-radius: 13px;
  color: white;
  background: linear-gradient(135deg, rgb(var(--v-theme-primary)), rgb(var(--v-theme-primary-darken-1)));
}

.report-brand > div:last-child,
.report-meta,
.report-title > div {
  display: grid;
}

.report-brand strong {
  font-size: 15px;
  font-weight: 900;
  letter-spacing: 0.14em;
}

.report-brand span {
  color: rgb(var(--v-theme-muted));
  font-size: 9px;
  letter-spacing: 0.16em;
}

.report-meta {
  gap: 4px;
  text-align: end;
}

.report-meta > span {
  font-size: 12px;
  font-weight: 900;
}

.report-meta small {
  color: rgb(var(--v-theme-muted));
  font-size: 10px;
}

.report-title {
  padding: 45px 32px 42px;
  color: white;
  background:
    radial-gradient(circle at 88% 18%, rgba(255, 255, 255, 0.17), transparent 24%),
    linear-gradient(130deg, rgb(var(--v-theme-primary-darken-1)), rgb(var(--v-theme-primary)));
}

.report-title > div {
  justify-content: start;
  gap: 9px;
}

.report-title > div span,
.report-title > div strong {
  font-size: 11px;
  letter-spacing: 0.04em;
}

.report-title > div span {
  opacity: 0.72;
}

.report-title h1 {
  max-width: 720px;
  margin: 13px 0 0;
  font-size: clamp(28px, 4vw, 43px);
  font-weight: 900;
  line-height: 1.15;
}

.report-title p {
  max-width: 650px;
  margin: 13px 0 0;
  font-size: 13px;
  line-height: 1.7;
  opacity: 0.8;
}

.report-sections {
  padding: 4px 32px 8px;
}

.report-section {
  padding: 30px 0;
  border-top: 1px solid rgb(var(--v-theme-border));
}

.report-section:first-child {
  border-top: 0;
}

.section-heading {
  gap: 12px;
  margin-bottom: 18px;
}

.section-heading > span {
  min-width: 28px;
  color: rgb(var(--v-theme-primary));
  font-size: 10px;
  font-weight: 900;
  letter-spacing: 0.08em;
}

.section-icon {
  width: 39px;
  height: 39px;
  display: grid;
  place-items: center;
  border-radius: 12px;
  color: rgb(var(--v-theme-primary-darken-1));
  background: rgba(var(--v-theme-primary), 0.13);
}

.section-heading h2 {
  margin: 0;
  font-size: 19px;
  font-weight: 900;
}

.metrics-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 13px;
  padding-inline-start: 40px;
}

.metrics-grid--complaints {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.metrics-grid--services {
  grid-template-columns: minmax(220px, 1fr);
  max-width: 360px;
}

.metric-card {
  min-height: 112px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 16px;
  padding: 18px;
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 16px;
  background: rgb(var(--v-theme-surface-light));
}

.metric-card span {
  color: rgb(var(--v-theme-muted));
  font-size: 12px;
  font-weight: 700;
}

.metric-card strong {
  font-size: 26px;
  font-weight: 900;
}

.report-footer {
  justify-content: space-between;
  padding: 18px 32px;
  border-top: 1px solid rgb(var(--v-theme-border));
  color: rgb(var(--v-theme-muted));
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

@media (max-width: 850px) {
  .metrics-grid--complaints {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 620px) {
  .report-header {
    align-items: flex-start;
    flex-direction: column;
    padding-inline: 22px;
  }

  .report-meta {
    text-align: start;
  }

  .report-title,
  .report-sections {
    padding-inline: 22px;
  }

  .metrics-grid,
  .metrics-grid--complaints,
  .metrics-grid--services {
    max-width: none;
    grid-template-columns: 1fr;
    padding-inline-start: 0;
  }

  .report-footer {
    padding-inline: 22px;
  }
}

@media print {
  .report-preview {
    border: 0;
    box-shadow: none !important;
  }
}
</style>
