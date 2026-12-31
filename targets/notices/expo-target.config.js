/** @type {import('@bacons/apple-targets/app.plugin').ConfigFunction} */
module.exports = (config) => ({
  type: "notification-service",
  name: "ApiarioNotices",
  displayName: "Apiário",
  bundleIdentifier: ".notices",
  deploymentTarget: "16.4",
  frameworks: ["UserNotifications", "WidgetKit"],
  entitlements: {
    "com.apple.security.application-groups":
      config.ios.entitlements["com.apple.security.application-groups"],
  },
});
