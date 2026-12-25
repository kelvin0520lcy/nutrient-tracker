const { withAppDelegate } = require("expo/config-plugins");
// Expo SQLite uses Documents/SQLite on iOS. Exclude that directory and all sidecars.
module.exports = (config) =>
  withAppDelegate(config, (mod) => {
    const source = mod.modResults.contents;
    const anchor = "let delegate = ReactNativeDelegate()";
    if (source.includes("// Daily Plate backup exclusion")) return mod;
    if (!source.includes(anchor))
      throw Error(
        "Review the iOS SQLite backup exclusion after the Expo upgrade",
      );
    mod.modResults.contents = source.replace(
      anchor,
      `// Daily Plate backup exclusion
    do {
      var folder = try FileManager.default.url(for: .documentDirectory, in: .userDomainMask,
        appropriateFor: nil, create: true).appendingPathComponent("SQLite", isDirectory: true)
      try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
      var policy = URLResourceValues()
      policy.isExcludedFromBackup = true
      try folder.setResourceValues(policy)
    } catch {
      NSLog("Daily Plate could not configure backup exclusion")
    }
    ${anchor}`,
    );
    return mod;
  });
