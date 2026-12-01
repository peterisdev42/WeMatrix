import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import { createAppRouter } from './router'
import { navigationKey } from './router/navigation'
import { i18n } from './i18n'

import './custom-css-reset.css'
import 'tdesign-mobile-vue/es/style/index.css'
import './styles.css'

const app = createApp(App)
const pinia = createPinia()
const navigation = createAppRouter(pinia)

app.use(pinia)
app.use(i18n)
app.provide(navigationKey, navigation)
app.use(navigation.router)
void navigation.router.isReady().then(() => app.mount('#app'))
