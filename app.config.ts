export default {
  expo: {
    plugins: [
      [
        'expo-font',
        {
          fonts: [
            './src/components/uis/Icon/cpk.ttf',
            './src/fonts/pretendard/Pretendard-Bold.otf',
            './src/fonts/pretendard/Pretendard-Regular.otf',
            './src/fonts/pretendard/Pretendard-Thin.otf',
          ],
        },
      ],
    ],
    experiments: {
      baseUrl: '/cpk-ui',
    },
    name: 'cpk-ui',
    slug: 'cpk-ui',
    privacy: 'public',
    platforms: ['ios', 'android', 'web'],
    orientation: 'default',
    icon: './assets/icon.png',
    userInterfaceStyle: 'automatic',
    assetBundlePatterns: ['**/*'],
    splash: {
      resizeMode: 'contain',
      image: './assets/splash.png',
      backgroundColor: '#ffffff',
    },
    web: {
      favicon: './assets/icon.png',
      bundler: 'metro',
    },
  },
};
