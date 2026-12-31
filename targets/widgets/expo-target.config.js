/** @type {import('@bacons/apple-targets/app.plugin').ConfigFunction} */
module.exports = (config) => ({
  type: "widget",
  name: "ApiarioWidgets",
  displayName: "Apiário",
  bundleIdentifier: ".widgets",
  deploymentTarget: "17.0",
  colors: { $accent: "#F08A43", $widgetBackground: "#120C09" },
  entitlements: {
    "com.apple.security.application-groups":
      config.ios.entitlements["com.apple.security.application-groups"],
  },
});
