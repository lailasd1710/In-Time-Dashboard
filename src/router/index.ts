/**
 * router/index.ts
 *
 * Manual routes for ./src/pages/*.vue
 */

// Composables
import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import Login from '@/pages/login.vue'
import Dashboard from '@/pages/dashboard.vue'
import DashboardHome from '@/pages/dashboard-home.vue'
import Users from '@/pages/users.vue'
import UserProfile from '@/pages/user-profile.vue'
import Services from '@/pages/services.vue'
import ServiceDetails from '@/pages/service-details.vue'
import Categories from '@/pages/categories.vue'
import Complaints from '@/pages/complaints.vue'
import ComplaintDetails from '@/pages/complaint-details.vue'
import Penalties from '@/pages/penalties.vue'
import PenaltyDetails from '@/pages/penalty-details.vue'
import PendingVolunteerServices from '@/pages/pending-volunteer-services.vue'
import Chats from '@/pages/chats.vue'
import Reports from '@/pages/reports.vue'
import Rewards from '@/pages/rewards.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior() {
    return { top: 0, left: 0 }
  },
  routes: [
    {
      path: '/',
      component: Login,
    },
    {
      path: '/dashboard',
      component: Dashboard,
      children: [
        {
          path: '',
          name: 'DashboardHome',
          component: DashboardHome,
        },
        {
          path: 'users',
          name: 'Users',
          component: Users,
        },
        {
          path: 'users/:id',
          name: 'UserProfile',
          component: UserProfile,
        },
        {
          path: 'services',
          name: 'Services',
          component: Services,
        },
        {
          path: 'services/:id',
          name: 'ServiceDetails',
          component: ServiceDetails,
        },
        {
          path: 'categories',
          name: 'Categories',
          component: Categories,
        },
        {
          path: 'reports',
          name: 'Reports',
          component: Reports,
        },
        {
          path: 'rewards',
          name: 'Rewards',
          component: Rewards,
        },
      ],
    },
    {
      path: '/admin',
      component: Dashboard,
      children: [
        {
          path: '',
          redirect: { name: 'DashboardHome' },
        },
        {
          path: 'complaints',
          name: 'Complaints',
          component: Complaints,
        },
        {
          path: 'complaints/penalties',
          name: 'Penalties',
          component: Penalties,
        },
        {
          path: 'complaints/penalties/:id',
          name: 'PenaltyDetails',
          component: PenaltyDetails,
        },
        {
          path: 'complaints/:id',
          name: 'ComplaintDetails',
          component: ComplaintDetails,
        },
        {
          path: 'pending-volunteer-services',
          name: 'PendingVolunteerServices',
          component: PendingVolunteerServices,
        },
      ],
    },
    {
      path: '/chats',
      component: Dashboard,
      children: [
        {
          path: '',
          name: 'Chats',
          component: Chats,
        },
      ],
    },
  ],
})

router.beforeEach((to) => {
  const authStore = useAuthStore()

  if (to.path === '/' && authStore.isAuthenticated) {
    return '/dashboard'
  }

  if (to.path !== '/' && !authStore.isAuthenticated) {
    return '/'
  }
})

export default router
