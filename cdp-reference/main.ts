import { createApp } from 'vue'
import { createRouter, createWebHashHistory, RouterView } from 'vue-router'
import { ActionSheet, Cell, CellGroup, CheckboxGroup, Dialog, Empty, Form, FormItem, Input, List, Loading, Picker, Popup, Radio, RadioGroup, Search, Slider, SwipeCell, Switch, Textarea, Button } from 'tdesign-mobile-vue'
import 'tdesign-mobile-vue/es/style/index.css'
import '../src/styles.css'
import './reference.css'
import Directory from './Directory.vue'
import NativeComparison from './NativeComparison.vue'

const router = createRouter({
    history: createWebHashHistory(),
    routes: [
        { path: '/', component: Directory },
        { path: '/r01', component: () => import('./samples/CellSample.vue') },
        { path: '/r02', component: () => import('./samples/DialogSample.vue') },
        { path: '/r03', component: () => import('./samples/InputSample.vue') },
        { path: '/r04', component: () => import('./samples/SliderSample.vue') },
        { path: '/r05', component: () => import('./samples/FormSample.vue') },
        { path: '/r06', component: () => import('./samples/TextareaSample.vue') },
        { path: '/r07', component: () => import('./samples/SwitchSample.vue') },
        { path: '/r08', component: () => import('./samples/PickerSample.vue') },
        { path: '/r09', component: () => import('./samples/CheckboxSample.vue') },
        { path: '/r10', component: () => import('./samples/SwipeSample.vue') },
        { path: '/native/:sample(r0[1-9]|r10)', component: NativeComparison },
        { path: '/:invalid(.*)', redirect: '/' },
    ],
})

const app = createApp(RouterView).use(router)
for (const [name, component] of Object.entries({
    ActionSheet,
    Button,
    Cell,
    CellGroup,
    CheckboxGroup,
    Dialog,
    Empty,
    Form,
    FormItem,
    Input,
    List,
    Loading,
    Picker,
    Popup,
    Radio,
    RadioGroup,
    Search,
    Slider,
    SwipeCell,
    Switch,
    Textarea,
}))
    app.component('T' + name, component)
app.mount('#app')
