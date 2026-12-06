const { device, element, by, expect, waitFor } = require('detox');

const EMAIL = process.env.E2E_EMAIL;
const PASSWORD = process.env.E2E_PASSWORD;

describe('Login', () => {
  beforeAll(async () => {
    if (!EMAIL || !PASSWORD) {
      throw new Error('Set E2E_EMAIL and E2E_PASSWORD in .env before running the E2E suite.');
    }

    // expo-secure-store keeps the session token in the iOS keychain, and the
    // keychain outlives an app reinstall on a simulator. Without this the app
    // can boot already logged in and the test proves nothing.
    await device.clearKeychain();
    // Onboarding, Login and Home all loop animations forever, so the app is never
    // idle. Off from launch, or launchApp itself can wait for an idle that never comes.
    await device.launchApp({
      delete: true,
      newInstance: true,
      launchArgs: { detoxEnableSynchronization: 0 },
    });
  });

  it('takes a real account from the launch screen to the home feed', async () => {
    await waitFor(element(by.id('onboarding-login'))).toBeVisible().withTimeout(30000);
    await element(by.id('onboarding-login')).tap();

    // The CI simulator has no GPU. This one screen change has taken over 10 s there.
    await waitFor(element(by.id('login-email'))).toBeVisible().withTimeout(30000);
    await element(by.id('login-email')).typeText(EMAIL);
    await element(by.id('login-password')).typeText(PASSWORD);

    // Submits with the keyboard's Done key, not the Sign In button. The button
    // sits outside UKeyboardAvoidingView, so the keyboard covers it and Detox
    // cannot tap it. Both paths call the same handleSubmit.
    await element(by.id('login-password')).tapReturnKey();

    // The feed is live data, so assert on the shell of the screen, never on a
    // book title the CMS can change tomorrow. toExist, not toBeVisible: iOS may
    // cover Home with its Save Password sheet, and a system tap on it waits
    // instead of failing when the sheet is absent, which hung the test.
    await waitFor(element(by.id('home-screen'))).toExist().withTimeout(30000);
    await expect(element(by.id('tab-(home)'))).toExist();
  });
});
