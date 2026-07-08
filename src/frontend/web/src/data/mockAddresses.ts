import type { Address } from '../types/address';

export const mockAddresses: Address[] = [
  { id: 'addr-1', userId: 'user-1', title: 'Ev Adresim', fullName: 'Ahmet Yılmaz', phone: '0532 111 22 33', city: 'İstanbul', district: 'Kadıköy', fullAddress: 'Caferağa Mah. Moda Cad. No:12 D:5', isDefault: true },
  { id: 'addr-2', userId: 'user-1', title: 'İş Adresim', fullName: 'Ahmet Yılmaz', phone: '0532 111 22 33', city: 'İstanbul', district: 'Şişli', fullAddress: 'Mecidiyeköy Mah. Büyükdere Cad. No:100 K:15', isDefault: false },
  { id: 'addr-3', userId: 'user-2', title: 'Ev', fullName: 'Elif Demir', phone: '0533 444 55 66', city: 'Ankara', district: 'Çankaya', fullAddress: 'Kızılay Mah. Atatürk Blv. No:45 D:8', isDefault: true },
  { id: 'addr-4', userId: 'user-2', title: 'Aile Evi', fullName: 'Elif Demir', phone: '0533 444 55 66', city: 'İzmir', district: 'Karşıyaka', fullAddress: 'Bostanlı Mah. Cemal Gürsel Cad. No:78', isDefault: false },
  { id: 'addr-5', userId: 'user-3', title: 'Ev', fullName: 'Mehmet Kaya', phone: '0534 777 88 99', city: 'Bursa', district: 'Nilüfer', fullAddress: 'Görükle Mah. Üniversite Cad. No:23 D:3', isDefault: true },
  { id: 'addr-6', userId: 'user-3', title: 'Yazlık', fullName: 'Mehmet Kaya', phone: '0534 777 88 99', city: 'Antalya', district: 'Konyaaltı', fullAddress: 'Liman Mah. Sahil Sok. No:5', isDefault: false },
];
