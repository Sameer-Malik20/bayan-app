const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

if (!config.resolver.assetExts.includes("db")) {
  config.resolver.assetExts.push("db");
}
if (!config.resolver.assetExts.includes("sqlite")) {
  config.resolver.assetExts.push("sqlite");
}
if (!config.resolver.assetExts.includes("ttf")) {
  config.resolver.assetExts.push("ttf");
}

module.exports = config;
