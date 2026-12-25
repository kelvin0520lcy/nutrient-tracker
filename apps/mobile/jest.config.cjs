module.exports = {
  preset: "jest-expo",
  testMatch: ["<rootDir>/test/**/*.ui.test.tsx"],
  watchman: false,
  testTimeout: 20000,
  moduleNameMapper: {
    "^@diary/contracts$": "<rootDir>/../../packages/contracts/src/index.ts",
    "^@diary/core$": "<rootDir>/../../packages/core/src/index.ts",
  },
};
