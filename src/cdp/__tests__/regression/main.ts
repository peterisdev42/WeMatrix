import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from '@/App.vue'
import { createAppRouter } from '@/router'
import { navigationKey } from '@/router/navigation'
import { i18n } from '@/i18n'
import RegressionPage from './RegressionPage.vue'
import '@/custom-css-reset.css'
import 'tdesign-mobile-vue/es/style/index.css'
import '@/styles.css'

const pinia = createPinia()
const navigation = createAppRouter(pinia)
navigation.router.removeRoute('widget-gallery')
navigation.router.addRoute({ path: '/__cdp-regression', name: 'widget-gallery', component: RegressionPage })

const app = createApp(App)
app.use(pinia)
app.use(i18n)
app.provide(navigationKey, navigation)
app.use(navigation.router)
void navigation.router.isReady().then(() => app.mount('#app'))
