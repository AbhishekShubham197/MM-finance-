# MM Finance Android local testing

Connect the phone and computer to the same Wi-Fi. Find the computer's Wi-Fi IPv4 address with `ipconfig` and enter `http://<IP>:5173` on the app's connection screen.

Run each command in a separate terminal:

```powershell
cd backend
php artisan serve --host=0.0.0.0 --port=8000
```

```powershell
cd frontend
npm run dev -- --host 0.0.0.0
```

```powershell
cd anriod
npx expo start --lan
```

Open the QR code using Expo Go. The firewall must allow access to the development servers. The IP shown in the app is an example and can change. The local HTTP connection is unencrypted; use a trusted private network and test credentials. For a deployed system, configure `VITE_API_URL` to the HTTPS API URL before building the frontend.

The Expo Android preview build profile is in `eas.json`. It can produce an installable APK using `npx eas-cli build -p android --profile preview` after configuring an Expo account and project.
