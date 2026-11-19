// mobile/app/index.tsx
import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  BackHandler,
  Platform,
  Animated,
  Share,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView, type WebViewNavigation, type WebViewMessageEvent, type WebViewProps } from 'react-native-webview';
import * as Haptics from 'expo-haptics';
import * as Linking from 'expo-linking';
import { RefreshCw, WifiOff } from 'lucide-react-native';

const METRIX_URL = process.env.EXPO_PUBLIC_API_URL || 'https://metrix-ruddy.vercel.app';

// Safe component adapter for React 19 / Expo SDK 58 typing
const NativeWebView = WebView as unknown as React.ComponentType<WebViewProps & { ref?: React.Ref<any> }>;

export default function MetrixAppIndex() {
  const insets = useSafeAreaInsets();
  const webViewRef = useRef<any>(null);

  const [canGoBack, setCanGoBack] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadProgress, setLoadProgress] = useState(0);
  const [hasError, setHasError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  const progressAnim = useRef(new Animated.Value(0)).current;

  // Track progress bar animation
  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: loadProgress,
      duration: 150,
      useNativeDriver: false,
    }).start();
  }, [loadProgress, progressAnim]);

  // Handle Android hardware back button
  useEffect(() => {
    if (Platform.OS !== 'android') return;

    const onBackPress = () => {
      if (canGoBack && webViewRef.current) {
        webViewRef.current.goBack();
        return true;
      }
      return false;
    };

    const backHandler = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => backHandler.remove();
  }, [canGoBack]);

  // Deep linking: catch incoming links and forward to webview
  useEffect(() => {
    const handleUrl = (event: { url: string }) => {
      if (!event.url) return;
      const parsed = Linking.parse(event.url);
      // If it's a deep link callback (e.g. auth/callback)
      if (parsed.path && parsed.path.includes('callback') && webViewRef.current) {
        const queryStr = Object.entries(parsed.queryParams || {})
          .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
          .join('&');
        const target = `${METRIX_URL}/${parsed.path}${queryStr ? '?' + queryStr : ''}`;
        webViewRef.current.injectJavaScript(`window.location.href = ${JSON.stringify(target)}; true;`);
      }
    };

    const sub = Linking.addEventListener('url', handleUrl);
    return () => sub.remove();
  }, []);

  const handleReload = useCallback(async () => {
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch {
      // ignore
    }
    setHasError(false);
    setIsLoading(true);
    setRefreshKey((prev) => prev + 1);
  }, []);

  const handleNavigationStateChange = (navState: WebViewNavigation) => {
    setCanGoBack(navState.canGoBack);
  };

  // Bi-directional Bridge: Haptics, Sharing, External URLs
  const handleMessage = async (event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'HAPTIC') {
        if (data.style === 'light') {
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        } else if (data.style === 'heavy') {
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        } else if (data.style === 'success') {
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } else if (data.style === 'error') {
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        } else {
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        }
      } else if (data.type === 'SHARE' && data.payload) {
        await Share.share({
          message: data.payload.message || data.payload.text || '',
          url: data.payload.url,
          title: data.payload.title || 'METRIX',
        });
      } else if (data.type === 'OPEN_EXTERNAL_URL' && data.url) {
        await Linking.openURL(data.url);
      }
    } catch {
      // Ignore non-json messages
    }
  };

  // Injected JS to inform the web application that it's running inside the Native Mobile App
  const injectedJsBeforeContentLoaded = `
    (function() {
      window.__IS_METRIX_NATIVE_APP__ = true;
      window.__METRIX_PLATFORM__ = '${Platform.OS}';
      window.ReactNativeWebView = window.ReactNativeWebView || {};
      
      // Native haptic bridge helper
      window.triggerNativeHaptic = function(style) {
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'HAPTIC', style: style || 'medium' }));
        }
      };

      // Native share bridge helper
      window.triggerNativeShare = function(payload) {
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'SHARE', payload: payload }));
        }
      };

      // Set CSS variables for safe area insets
      var style = document.createElement('style');
      style.innerHTML = ':root { --safe-area-top: ${insets.top}px; --safe-area-bottom: ${insets.bottom}px; }';
      document.head.appendChild(style);
    })();
    true;
  `;

  // Filter external links to open outside webview
  const handleShouldStartLoadWithRequest = (request: { url: string }) => {
    const url = request.url;
    // Internal app navigations and oauth domains
    if (
      url.startsWith(METRIX_URL) ||
      url.includes('supabase.co') ||
      url.includes('accounts.google.com') ||
      url.includes('github.com/login') ||
      url.startsWith('about:blank') ||
      url.startsWith('blob:')
    ) {
      return true;
    }

    // For any other external domain, open in system browser
    if (url.startsWith('http://') || url.startsWith('https://')) {
      Linking.openURL(url);
      return false;
    }

    return true;
  };

  if (Platform.OS === 'web') {
    return (
      <View style={styles.webContainer}>
        <StatusBar style="light" />
        {/* On web, render responsive iframe */}
        <iframe
          src={METRIX_URL}
          style={{ width: '100%', height: '100%', border: 'none' }}
          title="METRIX Platform"
        />
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar style="light" />

      {/* Progress Indicator */}
      {loadProgress < 1 && (
        <Animated.View
          style={[
            styles.progressBar,
            {
              width: progressAnim.interpolate({
                inputRange: [0, 1],
                outputRange: ['0%', '100%'],
              }),
            },
          ]}
        />
      )}

      {/* Error Fallback Screen */}
      {hasError ? (
        <View style={styles.errorContainer}>
          <View style={styles.errorIconWrapper}>
            <WifiOff size={42} color="#00f0ff" />
          </View>
          <Text style={styles.errorTitle}>تعذر الاتصال بـ METRIX</Text>
          <Text style={styles.errorDescription}>
            {errorMessage || 'يرجى التحقق من اتصالك بالإنترنت والمحاولة مرة أخرى.'}
          </Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={handleReload}
            activeOpacity={0.8}
          >
            <RefreshCw size={18} color="#060606" style={styles.retryIcon} />
            <Text style={styles.retryButtonText}>إعادة المحاولة</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <NativeWebView
          key={refreshKey}
          ref={webViewRef}
          source={{ uri: METRIX_URL }}
          style={styles.webView}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          allowsInlineMediaPlayback={true}
          mediaPlaybackRequiresUserAction={false}
          allowsBackForwardNavigationGestures={true}
          pullToRefreshEnabled={true}
          sharedCookiesEnabled={true}
          thirdPartyCookiesEnabled={true}
          cacheEnabled={true}
          injectedJavaScriptBeforeContentLoaded={injectedJsBeforeContentLoaded}
          onNavigationStateChange={handleNavigationStateChange}
          onShouldStartLoadWithRequest={handleShouldStartLoadWithRequest}
          onMessage={handleMessage}
          onLoadStart={() => {
            setIsLoading(true);
            setLoadProgress(0.1);
          }}
          onLoadProgress={({ nativeEvent }: { nativeEvent: { progress: number } }) => {
            setLoadProgress(nativeEvent.progress);
          }}
          onLoadEnd={() => {
            setIsLoading(false);
            setLoadProgress(1);
          }}
          onError={(syntheticEvent: { nativeEvent: { description?: string } }) => {
            const { nativeEvent } = syntheticEvent;
            setHasError(true);
            setErrorMessage(nativeEvent.description || 'حدث خطأ في تحميل الصفحة');
            setIsLoading(false);
          }}
          onHttpError={(syntheticEvent: { nativeEvent: { statusCode: number } }) => {
            const { nativeEvent } = syntheticEvent;
            if (nativeEvent.statusCode >= 500) {
              setHasError(true);
              setErrorMessage(`خطأ في الخادم (${nativeEvent.statusCode})`);
            }
          }}
          applicationNameForUserAgent="MetrixNativeMobile/1.0"
        />
      )}

      {/* Initial Loading Overlay */}
      {isLoading && !hasError && loadProgress < 0.6 && (
        <View style={styles.loadingOverlay} pointerEvents="none">
          <View style={styles.loadingBadge}>
            <Text style={styles.brandTitle}>METRIX</Text>
            <ActivityIndicator size="small" color="#00f0ff" style={{ marginTop: 12 }} />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#060606',
  },
  webContainer: {
    flex: 1,
    backgroundColor: '#060606',
  },
  progressBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    height: 3,
    backgroundColor: '#00f0ff',
    zIndex: 9999,
  },
  webView: {
    flex: 1,
    backgroundColor: '#060606',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#060606',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
  },
  loadingBadge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 4,
    fontFamily: Platform.select({
      ios: 'System',
      android: 'Roboto',
      default: 'sans-serif',
    }),
  },
  errorContainer: {
    flex: 1,
    backgroundColor: '#060606',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  errorIconWrapper: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(0, 240, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(0, 240, 255, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 10,
    textAlign: 'center',
  },
  errorDescription: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 28,
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#00f0ff',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  retryIcon: {
    marginRight: 8,
  },
  retryButtonText: {
    color: '#060606',
    fontSize: 15,
    fontWeight: '700',
  },
});
