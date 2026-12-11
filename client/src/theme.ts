import { ref } from 'vue';

type Theme = 'light' | 'dark';
const KEY = 'chatbot_theme';
const system = (): Theme => (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

export const theme = ref<Theme>((localStorage.getItem(KEY) as Theme | null) ?? system());

export function applyTheme() {
  document.documentElement.dataset.theme = theme.value;
}

export function toggleTheme() {
  theme.value = theme.value === 'dark' ? 'light' : 'dark';
  localStorage.setItem(KEY, theme.value);
  applyTheme();
}
