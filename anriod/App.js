import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, BackHandler, Image, Linking, Pressable, StyleSheet, Text, View, useColorScheme,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { WebView } from 'react-native-webview';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

const LIVE_URL = 'https://acc.westmontsolutions.in';
const SOURCE = { uri: LIVE_URL };
const LOGO = require('./assets/mm-finance-icon.png');

function openExternal(url) {
  if (/^(https:|mailto:|tel:)/i.test(url)) {
    Linking.openURL(url).catch(() => {});
  }
}

function isInternal(url) {
  return url === LIVE_URL || url.startsWith(LIVE_URL + '/');
}

export default function App() {
  const webView = useRef(null);
  const canGoBack = useRef(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [welcoming, setWelcoming] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setWelcoming(false), 850);
    return () => clearTimeout(timer);
  }, []);
  const dark = useColorScheme() === 'dark';
  const mobileScript = `document.documentElement.classList.add('mobile-app'); document.documentElement.classList.toggle('mobile-dark', ${dark}); true;`;

  useEffect(() => {
    webView.current?.injectJavaScript(mobileScript);
  }, [mobileScript]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!canGoBack.current || !webView.current) return false;
      webView.current.goBack();
      return true;
    });
    return () => subscription.remove();
  }, []);

  function retry() {
    canGoBack.current = false;
    setError('');
    setLoading(true);
    setAttempt((value) => value + 1);
  }

  async function handleWebMessage(event) {
    try {
      const payload = JSON.parse(event.nativeEvent.data);
      const isPdf = payload?.type === 'DOWNLOAD_PDF';
      const isFile = payload?.type === 'DOWNLOAD_FILE';
      if ((isPdf || isFile) && payload.base64) {
        const defaultName = isPdf ? 'Receipt.pdf' : 'download';
        const rawName = String(payload.filename || defaultName).replace(/[^a-zA-Z0-9._-]/g, '_');
        const safeName = isPdf && !rawName.toLowerCase().endsWith('.pdf') ? `${rawName}.pdf` : rawName;
        const mimeType = isPdf ? 'application/pdf' : (payload.mimeType || 'application/octet-stream');
        const file = new File(Paths.cache, safeName);
        file.create({ overwrite: true });
        file.write(payload.base64, { encoding: 'base64' });
        if (await Sharing.isAvailableAsync()) {
          const shareOptions = {
            mimeType,
            dialogTitle: safeName,
            ...(isPdf ? { UTI: 'com.adobe.pdf' } : {}),
          };
          await Sharing.shareAsync(file.uri, shareOptions);
        }
      }
    } catch (_) {
      // ignore non-JSON or unrelated messages
    }
  }

  return (
    <View style={styles.safeArea}>
      <StatusBar style="light" />
      <View style={styles.content}>
        {!error && (
          <WebView
            key={attempt}
            ref={webView}
            source={SOURCE}
            style={styles.web}
            containerStyle={styles.web}
            mixedContentMode="never"
            originWhitelist={['*']}
            injectedJavaScriptBeforeContentLoaded={mobileScript}
            injectedJavaScript={mobileScript}
            onNavigationStateChange={(state) => { canGoBack.current = state.canGoBack; }}
            onShouldStartLoadWithRequest={({ url, isTopFrame }) => {
              if (isInternal(url) || url === 'about:blank') return true;
              if (isTopFrame !== false) openExternal(url);
              return false;
            }}
            onOpenWindow={({ nativeEvent: { targetUrl } }) => {
              if (isInternal(targetUrl)) {
                webView.current?.injectJavaScript('location.assign(' + JSON.stringify(targetUrl) + '); true;');
              } else {
                openExternal(targetUrl);
              }
            }}
            onLoad={() => setLoading(false)}
            onMessage={handleWebMessage}
            allowFileAccess={true}
            onFileDownload={({ nativeEvent: { downloadUrl } }) => openExternal(downloadUrl)}
            onError={() => setError('Check your internet connection, then try again.')}
            onHttpError={({ nativeEvent: { statusCode, url } }) => {
              if (isInternal(url) && statusCode >= 400) {
                setError('MM Finance is temporarily unavailable. Please try again.');
              }
            }}
          />
        )}
        {(welcoming || loading || error) && (
          <View style={styles.overlay}>
            <View accessible={false} importantForAccessibility="no-hide-descendants" style={styles.coin}><Text style={styles.rupee}>₹</Text></View>
            <Image source={LOGO} style={styles.logo} resizeMode="contain" />
            {!error && <Text style={styles.welcome}>Welcome to</Text>}
            <Text accessibilityRole="header" style={styles.title}>
              {error ? 'Unable to open MM Finance' : 'MM Finance Private Limited'}
            </Text>
            {error && <Text style={styles.message}>{error}</Text>}
            {error ? (
              <Pressable
                accessibilityRole="button"
                onPress={retry}
                style={({ pressed }) => [styles.button, pressed && styles.pressed]}
              >
                <Text style={styles.buttonText}>Try again</Text>
              </Pressable>
            ) : <ActivityIndicator color="#e8c67b" style={styles.spinner} />}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#0d2947' },
  content: { flex: 1, backgroundColor: '#f4f7fb' },
  web: { flex: 1, backgroundColor: '#f4f7fb' },
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#0d2947', overflow: 'hidden',
  },
  coin: { position: 'absolute', right: -54, bottom: -60, width: 220, height: 220, borderRadius: 110, borderWidth: 2, borderColor: '#315371', alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-12deg' }] },
  rupee: { fontSize: 126, color: '#315371', fontWeight: '700' },
  welcome: { marginTop: 18, color: '#e8c67b', fontSize: 16, letterSpacing: 1 },
  logo: { width: 88, height: 88, borderRadius: 20, backgroundColor: '#fff' },
  title: { marginTop: 6, fontSize: 26, fontWeight: '700', color: '#ffffff', textAlign: 'center' },
  message: { marginTop: 8, color: '#e2e8f0', fontSize: 15, lineHeight: 22, textAlign: 'center' },
  spinner: { marginTop: 24 },
  button: {
    minWidth: 140, minHeight: 48, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 20, marginTop: 24, borderRadius: 12, backgroundColor: '#123b65',
  },
  pressed: { opacity: 0.8 },
  buttonText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
