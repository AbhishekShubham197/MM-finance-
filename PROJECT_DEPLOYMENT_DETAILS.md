# MM Finance Private Limited — Project aur Deployment Details

Yeh document project ka structure, domains aur MilesWeb par deployment ka tareeka batata hai. Live server ki current state ko hosting panel aur browser se alag se verify karna hoga; local files update hone se website automatically update nahi hoti.

## Project ka overview

MM Finance ek account aur loan management application hai. Isme customers, clients, loans, repayments, accounts, transactions, reports aur user access jaise modules hain.

- **Frontend:** React + Vite; browser mein application ka interface.
- **Backend:** Laravel 12 REST API, PHP 8.2 ya usse naya.
- **Database:** MySQL; accounts aur application data backend ke through access hota hai.
- **Login:** Laravel Sanctum bearer tokens; passwords backend code mein hash hote hain.
- **Android:** Expo/React Native WebView app, jo frontend website kholta hai. Phone se database direct connect nahi hota.

## Domain aur subdomains

| Address | Kaam | Server par kya jayega |
| --- | --- | --- |
| `westmontsolutions.in` | Main domain | Is project ke liye main domain par files rakhne ki requirement nahi hai. |
| `https://acc.westmontsolutions.in` | Frontend website | Built React files; `production/acc.westmontsolutions.in/` ki contents. |
| `https://mgt.westmontsolutions.in` | Laravel backend | Backend project; subdomain document root backend ke `public/` folder par. |
| `https://mgt.westmontsolutions.in/api` | Backend API prefix | Frontend ki API requests isi address par jati hain. |

Dono subdomains ke DNS records hosting provider ki instructions ke according server par point hone chahiye aur dono par valid HTTPS certificate hona chahiye.

## Local project structure

```text
Account management/
├── frontend/                         React/Vite source code
├── backend/                          Laravel source code
├── anriod/                           Android/Expo source code
├── production/
│   ├── acc.westmontsolutions.in/      Built frontend files
│   ├── mgt.westmontsolutions.in/      Backend deployment copy
│   ├── mgt-upload-ready-20261205.zip  Backend ZIP with vendor, storage and .env
│   ├── account_management-latest.sql  Local MySQL dump, 4 Dec 2026
│   └── README.md                      Earlier deployment notes
├── loan_management.sql               Earlier SQL file
└── PROJECT_DEPLOYMENT_DETAILS.md      Yeh document
```

`production/README.md` pehle wale package ke liye likha gaya tha. Current upload-ready ZIP mein `vendor`, empty runtime directories aur `.env` shamil hain. ZIP mein database dump nahi hai. Production backend folder mein local SQLite file bhi maujood ho sakti hai; MySQL deployment ke liye use upload karne ki zaroorat nahi hai.

## MilesWeb par frontend deploy karna

1. MilesWeb mPanel mein `acc.westmontsolutions.in` ka document root dekho.
2. Local `production/acc.westmontsolutions.in/` ke **andar ki files** us document root mein upload karo: `index.html`, `assets/`, `.htaccess` aur baaki built files. Hidden files dikhane ka option enable karo taaki `.htaccess` miss na ho.
3. `.htaccess` React routes jaise `/login` ko `index.html` par route karta hai; server par rewrite support chahiye.
4. Website open karke browser ka hard refresh karo. Agar page nahi badle, cache aur upload ki hui `index.html` verify karo.

Frontend source badalne ke baad Windows PowerShell mein naya production build:

```powershell
cd frontend
$env:VITE_API_URL='https://mgt.westmontsolutions.in/api'
npm.cmd run build -- --outDir '../production/acc.westmontsolutions.in'
```

Uske baad updated `index.html` aur uske referenced assets upload karo. `VITE_API_URL` build ke samay frontend mein embed hota hai. Existing output folder automatically clean nahi hota; purane hashed assets folder mein reh sakte hain. Unhe bina check kiye delete na karein, kyunki users ke cached pages unhe abhi request kar sakte hain.

## MilesWeb par backend deploy karna

1. `production/mgt-upload-ready-20261205.zip` ko private server location mein upload aur extract karo. ZIP mein `app/`, `config/`, `routes/`, `vendor/`, `storage/`, `.env` aur `public/` hain.
2. `mgt.westmontsolutions.in` ka **document root** extracted Laravel project ke `public/` folder par set karo. Actual server absolute path MilesWeb panel mein dekho. Example: `/home/ACCOUNT/mgt.westmontsolutions.in/public` — yeh example hai, exact path nahi.
3. `public/index.php` aur `public/.htaccess` available hon. `.env`, `vendor` aur baaki Laravel files `public/` ke bahar rahen; Laravel project root ko public web root na banayein.
4. Server ka PHP version kam se kam 8.2 ho aur Laravel/MySQL ke liye required PHP extensions installed hon. `storage/` aur `bootstrap/cache/` web server ke liye writable hon.
5. Existing live installation par upload se pehle `.env`, `APP_KEY`, database aur uploaded files ka backup lo. Existing `.env`/key aur `storage/app/public` ko bina verify kiye overwrite na karo. `APP_KEY` badalne se existing encrypted data ya sessions prabhavit ho sakte hain.
6. Nayi installation ke liye ZIP ki `.env` mein production URL aur diye gaye database name/user configured hain; MySQL host, credentials aur `APP_DEBUG=false` hosting panel se verify karo. ZIP mein key aur credentials hain; ise public URL par accessible na rakho. Real passwords is document mein nahi likhe gaye hain.
7. Agar server terminal available hai, project root se neeche diye commands chala sakte ho. Upload-ready ZIP mein `vendor/` already hai; server-compatible dependencies verify karne ke liye Composer install zaroorat par use karo. `storage:link` public uploads ke liye hai; existing link/target ko pehle check karo.

```bash
php artisan optimize:clear
php artisan storage:link
```

`php artisan key:generate` sirf nayi installation mein jab `APP_KEY` blank ho tab use karo; existing valid key regenerate mat karo. Agar vendor missing ho ya dependencies server se incompatible hon, `composer install --no-dev --optimize-autoloader` backend root mein chalao. Live data par migration/import se pehle backup aur review zaroor karo.

## MySQL database

- Hosting database name: `westmont1_mmacc`
- Hosting database user: `westmont1_mmacc`
- MySQL host: package mein `127.0.0.1` hai; MilesWeb jo actual host de, wahi `.env` mein set karo.
- Database password: server ki `.env` ya hosting secret manager mein rakho; public document, frontend aur APK mein mat rakho.
- Local dump: `production/account_management-latest.sql` ko 4 December 2026 ko local database se export kiya gaya tha. Yeh automatically current live database ka backup nahi hai.

Nayi blank database mein phpMyAdmin se SQL import kiya ja sakta hai. Existing live database mein import karna existing data ko affect kar sakta hai: pehle backup lo aur SQL review karo. Is dump mein demo users ya business data ho sakta hai; production ke liye validate karo aur default passwords badlo.

## CORS aur troubleshooting

Production backend ki `config/cors.php` mein `https://acc.westmontsolutions.in` allowed origin hai. Browser `POST /api/login` se pehle `OPTIONS` preflight bhejta hai; backend ko successful response aur correct CORS headers dene chahiye.

Pichhli live check mein `https://mgt.westmontsolutions.in/api/login` ki preflight ko LiteSpeed ka **404** mila tha. Isse browser mein CORS error dikha. Yeh check current state ka proof nahi hai; deployment ke baad dobara verify karo. 404 aaye to document root, `public/index.php`, `.htaccess` aur rewrite support check karo. Laravel tak request pahunchne ke baad bhi issue ho to CORS configuration aur cached configuration inspect karo.

```bash
curl -i -X OPTIONS 'https://mgt.westmontsolutions.in/api/login' \
  -H 'Origin: https://acc.westmontsolutions.in' \
  -H 'Access-Control-Request-Method: POST' \
  -H 'Access-Control-Request-Headers: content-type'
```

Successful preflight ke response mein `Access-Control-Allow-Origin: https://acc.westmontsolutions.in` aur POST/content-type allow hona chahiye. Yeh check database login verify nahi karta. Deployment ke baad authorized test account se login aur zaroori functions test karo.

## Android APK

Android source `anriod/` mein hai. Current source `https://acc.westmontsolutions.in` ko load karta hai; website ka backend theek aur reachable hone par app bhi wahi live data use karega. Local source change se installed APK update nahi hota: naya APK build aur install karna padta hai.

Previous APK build completion aur live login verify nahi hue the. Current Android release configuration debug signing ka use karti hai; public distribution se pehle proper release signing configure karo. Existing APK ko update karne ke liye signing key compatibility bhi zaroori hai.

## Security aur handover

- `.env`, ZIP, SQL dumps aur user uploads private rakho; unhe publicly accessible document root mein mat rakho. ZIP extract karne ke baad server par rakhi temporary ZIP ko hosting ke safe process se hatao.
- Production mein `APP_DEBUG=false` rakho. Login page se Forgot Password option hataya gaya hai, lekin backend reset API routes ab bhi exist karte hain; unki access aur security production use se pehle review karo.
- Demo/default admin credentials ko live use se pehle change karo. Sirf login page se unhe hide karne se database password nahi badalta.
- SSL, database backups, PHP errors aur file permissions hosting panel mein verify karo. Live site ki changes aur database actions authorized users se test karvao.
