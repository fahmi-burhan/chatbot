import { createApp } from 'vue';
import '@fontsource-variable/inter';
import './styles.css';
import App from './App.vue';
import { router } from './router';
import { applyTheme } from './theme';

applyTheme();
createApp(App).use(router).mount('#app');
