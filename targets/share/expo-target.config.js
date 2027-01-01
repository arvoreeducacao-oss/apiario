/** @type {import('@bacons/apple-targets/app.plugin').ConfigFunction} */
module.exports = (config) => ({
  type: "share",
  name: "ApiarioShare",
  displayName: "Apiário",
  bundleIdentifier: ".share",
  deploymentTarget: "16.4",
  frameworks: ["SwiftUI", "UIKit", "UniformTypeIdentifiers", "ImageIO", "Intents"],
  entitlements: {
    "com.apple.security.application-groups":
      config.ios.entitlements["com.apple.security.application-groups"],
  },
});
