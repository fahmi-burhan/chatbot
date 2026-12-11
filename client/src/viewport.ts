import { onBeforeUnmount, onMounted } from 'vue';

/**
 * Menjaga tinggi tata letak sama dengan area layar yang benar-benar terlihat.
 * Di HP, keyboard tidak memendekkan `100dvh` (terutama Safari iOS); browser lalu menggeser
 * halaman ke atas sehingga kepala chat keluar layar. Dengan `--vvh` dan `--vvt`, wadah chat
 * (position: fixed) selalu pas di atas keyboard.
 */
export function useVisualViewport(onResize?: () => void) {
  const vv = window.visualViewport;
  const root = document.documentElement;
  const update = () => {
    if (!vv) return;
    root.style.setProperty('--vvh', `${vv.height}px`);
    root.style.setProperty('--vvt', `${vv.offsetTop}px`);
    onResize?.();
  };
  onMounted(() => {
    update();
    vv?.addEventListener('resize', update);
    vv?.addEventListener('scroll', update);
  });
  onBeforeUnmount(() => {
    vv?.removeEventListener('resize', update);
    vv?.removeEventListener('scroll', update);
    root.style.removeProperty('--vvh');
    root.style.removeProperty('--vvt');
  });
}
