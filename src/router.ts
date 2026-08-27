import { createRouter, createWebHistory } from 'vue-router';
import HomePage from './pages/HomePage.vue';
import InstancePage from './pages/InstancePage.vue';
import NotFoundPage from './pages/NotFoundPage.vue';

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: HomePage },
    { path: '/instance/:uuid', component: InstancePage, props: true },
    { path: '/:pathMatch(.*)*', component: NotFoundPage },
  ],
});
