/** @type {import('@bacons/apple-targets/app.plugin').ConfigFunction} */
module.exports = (config) => ({
  type: "share",
  name: "ApiarioShare",
  displayName: "Pólen",
  bundleIdentifier: ".share",
  deploymentTarget: "16.4",
  frameworks: ["UIKit", "UniformTypeIdentifiers", "ImageIO"],
  entitlements: {
    "com.apple.security.application-groups":
      config.ios.entitlements["com.apple.security.application-groups"],
  },
});
