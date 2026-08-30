import { DeviceBrandOption, DeviceModelOption, DeviceBrand } from '../types';

export const DEVICE_BRANDS: DeviceBrandOption[] = [
  {
    id: 'apple',
    name: 'Apple',
    subname: 'iPhone / iOS',
    iconName: 'Smartphone',
    osName: 'iOS',
  },
  {
    id: 'samsung',
    name: 'Samsung',
    subname: 'Galaxy / One UI',
    iconName: 'Layers',
    osName: 'Samsung One UI (Android)',
  },
  {
    id: 'google',
    name: 'Google Pixel',
    subname: 'Pixel / Stock Android',
    iconName: 'Sparkles',
    osName: 'Stock Android',
  },
  {
    id: 'other',
    name: 'Other Android',
    subname: 'Motorola, Xiaomi, OnePlus, etc.',
    iconName: 'Cpu',
    osName: 'Android OS',
  },
];

export const DEVICE_MODELS: Record<DeviceBrand, DeviceModelOption[]> = {
  apple: [
    { id: 'iphone_15_pro', brand: 'apple', name: 'iPhone 15 Pro / 15 Pro Max', popular: true },
    { id: 'iphone_15', brand: 'apple', name: 'iPhone 15', popular: true },
    { id: 'iphone_14', brand: 'apple', name: 'iPhone 14 / 14 Pro', popular: true },
    { id: 'iphone_13', brand: 'apple', name: 'iPhone 13 / 13 Pro', popular: true },
    { id: 'iphone_12', brand: 'apple', name: 'iPhone 12 / 12 Pro' },
    { id: 'iphone_11', brand: 'apple', name: 'iPhone 11 / 11 Pro' },
    { id: 'iphone_se', brand: 'apple', name: 'iPhone SE (2nd/3rd Gen)' },
    { id: 'other_iphone', brand: 'apple', name: 'Other iPhone' },
  ],
  samsung: [
    { id: 'galaxy_s24_ultra', brand: 'samsung', name: 'Galaxy S24 Ultra', popular: true },
    { id: 'galaxy_s24', brand: 'samsung', name: 'Galaxy S24 / S24+', popular: true },
    { id: 'galaxy_s23_ultra', brand: 'samsung', name: 'Galaxy S23 Ultra', popular: true },
    { id: 'galaxy_s23', brand: 'samsung', name: 'Galaxy S23 / S23+', popular: true },
    { id: 'galaxy_s22', brand: 'samsung', name: 'Galaxy S22 / S22+ / S22 Ultra', popular: true },
    { id: 'galaxy_z_fold_flip', brand: 'samsung', name: 'Galaxy Z Fold 5 / Flip 5 / 6' },
    { id: 'galaxy_s21', brand: 'samsung', name: 'Galaxy S21 / S21 Ultra' },
    { id: 'other_samsung', brand: 'samsung', name: 'Other Samsung' },
  ],
  google: [
    { id: 'pixel_9_pro', brand: 'google', name: 'Pixel 9 / 9 Pro / 9 Pro XL', popular: true },
    { id: 'pixel_8_pro', brand: 'google', name: 'Pixel 8 / 8 Pro', popular: true },
    { id: 'pixel_7_pro', brand: 'google', name: 'Pixel 7 / 7 Pro' },
    { id: 'pixel_6_pro', brand: 'google', name: 'Pixel 6 / 6 Pro / 6a' },
    { id: 'other_pixel', brand: 'google', name: 'Other Pixel' },
  ],
  other: [
    { id: 'motorola_edge', brand: 'other', name: 'Motorola Edge / Razr series' },
    { id: 'xiaomi_14', brand: 'other', name: 'Xiaomi 14 / 13 Pro' },
    { id: 'oneplus_12', brand: 'other', name: 'OnePlus 12 / 11' },
    { id: 'nothing_phone', brand: 'other', name: 'Nothing Phone (2)' },
    { id: 'custom_other_android', brand: 'other', name: 'Custom / Other Android Model' },
  ],
};
