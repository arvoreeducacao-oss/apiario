/** @type {import('@bacons/apple-targets/app.plugin').ConfigFunction} */
module.exports = (config) => ({
  type: "keyboard",
  name: "ApiarioKeyboard",
  displayName: "ZumZum",
  bundleIdentifier: ".keyboard",
  deploymentTarget: "16.4",
  frameworks: ["SwiftUI", "UIKit", "AVFoundation"],
  entitlements: {
    "com.apple.security.application-groups":
      config.ios.entitlements["com.apple.security.application-groups"],
  },
});
