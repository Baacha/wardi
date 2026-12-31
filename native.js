import { Capacitor, registerPlugin, SystemBars } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Geolocation } from '@capacitor/geolocation';
import { Haptics } from '@capacitor/haptics';
import { App } from '@capacitor/app';
if (Capacitor.isNativePlatform()) {
  window.WardiNative = { os: Capacitor.getPlatform(), LocalNotifications, Geolocation, Haptics, App };
  if (WardiNative.os === 'android') {
    Object.assign(WardiNative, { Phone: registerPlugin('Wardi'), Bars: SystemBars });
    SystemBars.setStyle({ style: 'DARK', bar: 'StatusBar' }).catch(() => {});
  }
}
