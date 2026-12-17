const { withPodfile } = require('expo/config-plugins');

// Stripe 0.81 resolves its iOS SDK through Swift Package Manager, which fails to link with static pods.
module.exports = (config) =>
  withPodfile(config, (cfg) => {
    if (!cfg.modResults.contents.includes('$StripeDisableSPM')) {
      cfg.modResults.contents = `$StripeDisableSPM = true\n${cfg.modResults.contents}`;
    }
    return cfg;
  });
