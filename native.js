import { Capacitor, registerPlugin, SystemBars } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Geolocation } from '@capacitor/geolocation';
import { Haptics } from '@capacitor/haptics';
import { App } from '@capacitor/app';
if (Capacitor.isNativePlatform()) {
  window.WardiNative = { os: Capacitor.getPlatform(), LocalNotifications, Geolocation, Haptics, App };
  if (WardiNative.os === 'android') {
    Object.assign(WardiNative, { Phone: registerPlugin('Wardi'), Bars: SystemBars });
    // An Android web view calls its page visible even when the app is in the background, so the app itself says.
    let away = false;
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => away });
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => away ? 'hidden' : 'visible' });
    App.addListener('appStateChange', ({ isActive }) => { if (away === !isActive) return; away = !isActive; document.dispatchEvent(new Event('visibilitychange', { bubbles: true })); });
    SystemBars.setStyle({ style: 'DARK', bar: 'StatusBar' }).catch(() => {});
  }
}
