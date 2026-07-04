<template>
  <div class="home-page" dir="rtl">
    <v-row>
      <v-col
        v-for="item in stats"
        :key="item.title"
        cols="12"
        sm="6"
        lg="3"
      >
        <v-card class="stat-card" elevation="0">
          <div class="stat-icon" :class="item.class">
            <v-icon>{{ item.icon }}</v-icon>
          </div>
          <span>{{ item.title }}</span>
          <strong>{{ item.value }}</strong>
          <p>{{ item.note }}</p>
        </v-card>
      </v-col>
    </v-row>

    <v-row class="mt-2">
      <v-col cols="12" lg="7">
        <v-card class="panel-card" elevation="0">
          <div class="panel-header">
            <div>
              <h3>نشاط المستخدمين</h3>
              <p>ملخص سريع لحركة الحسابات خلال الأسبوع.</p>
            </div>
            <v-icon color="primary">mdi-dots-horizontal</v-icon>
          </div>

          <div class="activity-bars">
            <div v-for="bar in bars" :key="bar.day">
              <span>{{ bar.day }}</span>
              <div>
                <i :style="{ height: `${bar.value}%` }"></i>
              </div>
            </div>
          </div>
        </v-card>
      </v-col>

      <v-col cols="12" lg="5">
        <v-card class="panel-card" elevation="0">
          <div class="panel-header">
            <div>
              <h3>المهام السريعة</h3>
              <p>اختصارات للأعمال الأكثر استخدامًا.</p>
            </div>
          </div>

          <v-list class="quick-list">
            <v-list-item
              v-for="task in tasks"
              :key="task.title"
              :prepend-icon="task.icon"
              :title="task.title"
              :subtitle="task.subtitle"
              rounded="xl"
            />
          </v-list>
        </v-card>
      </v-col>
    </v-row>
  </div>
</template>

<script lang="ts" setup>
const stats = [
  {
    title: 'المستخدمون',
    value: '1,248',
    note: '+12% هذا الشهر',
    icon: 'mdi-account-group-outline',
    class: 'teal',
  },
  {
    title: 'الخدمات',
    value: '86',
    note: '74 خدمة فعالة',
    icon: 'mdi-briefcase-outline',
    class: 'gold',
  },
  {
    title: 'الطلبات',
    value: '342',
    note: '28 بانتظار المراجعة',
    icon: 'mdi-file-document-outline',
    class: 'pink',
  },
  {
    title: 'معدل النشاط',
    value: '92%',
    note: 'أداء مستقر',
    icon: 'mdi-pulse',
    class: 'cyan',
  },
]

const bars = [
  { day: 'س', value: 42 },
  { day: 'ح', value: 68 },
  { day: 'ن', value: 54 },
  { day: 'ث', value: 86 },
  { day: 'ر', value: 73 },
  { day: 'خ', value: 92 },
  { day: 'ج', value: 61 },
]

const tasks = [
  {
    title: 'مراجعة المستخدمين الجدد',
    subtitle: 'تحقق من الحسابات المسجلة حديثًا',
    icon: 'mdi-account-check-outline',
  },
  {
    title: 'تحديث الخدمات',
    subtitle: 'تعديل حالة الخدمات ومعلوماتها',
    icon: 'mdi-cog-outline',
  },
  {
    title: 'متابعة التنبيهات',
    subtitle: 'الاطلاع على آخر إشعارات النظام',
    icon: 'mdi-bell-ring-outline',
  },
]
</script>

<style scoped>
.home-page {
  color: rgb(var(--v-theme-on-background));
}

.stat-card,
.panel-card {
  border: 1px solid rgb(var(--v-theme-border));
  border-radius: 24px;
  background: rgb(var(--v-theme-card));
  color: rgb(var(--v-theme-on-surface));
}

.stat-card {
  min-height: 178px;
  padding: 22px;
}

.stat-icon {
  width: 46px;
  height: 46px;
  display: grid;
  place-items: center;
  margin-bottom: 18px;
  border-radius: 16px;
}

.stat-icon.teal {
  color: rgb(var(--v-theme-primary-darken-1));
  background: rgb(var(--v-theme-primary-lighten-1));
}

.stat-icon.gold {
  color: rgb(var(--v-theme-secondary-darken-1));
  background: rgb(var(--v-theme-secondary-lighten-1));
}

.stat-icon.pink {
  color: rgb(var(--v-theme-error));
  background: rgba(var(--v-theme-error), 0.14);
}

.stat-icon.cyan {
  color: rgb(var(--v-theme-info));
  background: rgba(var(--v-theme-info), 0.14);
}

.stat-card span {
  color: rgb(var(--v-theme-muted));
  font-weight: 700;
}

.stat-card strong {
  display: block;
  margin-top: 6px;
  color: rgb(var(--v-theme-on-surface));
  font-size: 30px;
  font-weight: 900;
}

.stat-card p {
  margin: 8px 0 0;
  color: rgb(var(--v-theme-muted));
}

.panel-card {
  padding: 24px;
}

.panel-header {
  display: flex;
  align-items: start;
  justify-content: space-between;
  margin-bottom: 24px;
}

.panel-header h3 {
  margin: 0;
  font-size: 20px;
  font-weight: 900;
}

.panel-header p {
  margin: 6px 0 0;
  color: rgb(var(--v-theme-muted));
}

.activity-bars {
  height: 260px;
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 14px;
  align-items: end;
}

.activity-bars > div {
  display: grid;
  gap: 10px;
  text-align: center;
  color: rgb(var(--v-theme-muted));
  font-weight: 800;
}

.activity-bars div div {
  height: 215px;
  display: flex;
  align-items: end;
  justify-content: center;
  border-radius: 999px;
  background: rgb(var(--v-theme-surface-light));
}

.activity-bars i {
  width: 100%;
  display: block;
  border-radius: 999px;
  background: linear-gradient(180deg, rgb(var(--v-theme-primary)), rgb(var(--v-theme-secondary)));
}

.quick-list {
  background: transparent;
}

.quick-list :deep(.v-list-item) {
  margin-bottom: 10px;
  background: rgb(var(--v-theme-surface-light));
}

</style>
