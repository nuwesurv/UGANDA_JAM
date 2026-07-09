import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'dashboard',
      component: () => import('@/views/DashboardView.vue'),
    },
    {
      path: '/record',
      name: 'record',
      component: () => import('@/views/RecordingView.vue'),
    },
    {
      path: '/visualize/:id',
      name: 'visualize',
      component: () => import('@/views/VisualizationView.vue'),
      props: true,
    },
  ],
})

export default router
