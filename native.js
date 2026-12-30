import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Geolocation } from '@capacitor/geolocation';
import { Haptics } from '@capacitor/haptics';
import { App } from '@capacitor/app';
if (Capacitor.isNativePlatform()) window.WardiNative = { LocalNotifications, Geolocation, Haptics, App };
