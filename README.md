# forzaneftchi.app — Canlı Onlayn 3D Stadion Serveri

Bu paket müxtəlif telefon və kompüterlərdən **eyni anda real vaxtda** Neftçi Arenaya qoşulmaq üçün tam hazırdır.

## Nələr işləyir?
- Real vaxtda bütün oyunçuların mövqeyi, adı, baş üstü mesaj balonu və hərəkətləri
- Canlı söhbət (chat)
- Məşəl, torpedo və konfeti sinxronizasiyası
- Server-tərəfli söyüş filtri (`*`), 1 dəqiqəlik rəqib qəfəsi cəzası və **3 pozuntuda 24 saatlıq IP BAN**

## Kompüterdə işə salmaq
```bash
npm install
npm start
```
Sonra brauzerdə aç: `http://localhost:3000`

## Pulsuz onlayn yayımlamaq (Render.com)
1. Bu qovluğu GitHub reposuna yüklə.
2. [render.com](https://render.com) → **New → Web Service** → reponu seç.
3. Build Command: `npm install` | Start Command: `npm start`.
4. **Create Web Service** bas — 2 dəqiqəyə bütün dostların üçün canlı link hazır olacaq!
