// Reanimated's Jest resolver (react-native-reanimated/jest/resolver), with one pnpm fix.
// Upstream tests `basedir.includes('react-native-worklets')`. Under pnpm, Reanimated's own folder
// is named `react-native-reanimated@x_react-native-worklets@y_...`, so every Reanimated file
// matched, lost its .native files, and loaded browser code (window.matchMedia, document).
const WEB_ONLY_IN_JEST = [
  'initializers',
  'mutables',
  'mappers',
  'ConfigHelper',
  'UpdateLayoutAnimations',
  'useAnimatedRef',
  'useAnimatedStyle',
  'WorkletEventHandler',
  'JSPropsUpdater',
  'updateProps',
  'util',
  'css/component/AnimatedComponent',
];

const inPackage = (name, dir) => new RegExp(`node_modules[\\\\/]${name}[\\\\/]`).test(dir);
const withoutNative = (options) => ({
  ...options,
  extensions: options.extensions?.filter((ext) => !ext.includes('native')),
});

/** @type {import('jest-resolve').SyncResolver} */
module.exports = (request, options) => {
  const basename = request.split('/').pop();
  const isWebOnly = WEB_ONLY_IN_JEST.some((entry) =>
    entry.includes('/') ? request.endsWith(entry) : basename === entry
  );
  const reanimatedWebOnly =
    request.startsWith('.') && isWebOnly && inPackage('react-native-reanimated', options.basedir);
  const worklets =
    inPackage('react-native-worklets', options.basedir) || request.startsWith('react-native-worklets');

  return options.defaultResolver(request, reanimatedWebOnly || worklets ? withoutNative(options) : options);
};
