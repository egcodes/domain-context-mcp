export default {
  roots: ["<rootDir>/src", "<rootDir>/tests"],
  reporters: [
    "default",
    [
      "jest-junit",
      {
        outputDirectory: "unit_test_reports",
        outputName: "jest-report-junit.xml",
      },
    ],
  ],
  moduleFileExtensions: ["js"],
  collectCoverage: true,
  collectCoverageFrom: ["<rootDir>/src/**/*.js", "!<rootDir>/src/stdio.js"],
  coverageDirectory: "<rootDir>/unit_test_reports",
  testMatch: ["<rootDir>/tests/**/*.test.js"],
  testResultsProcessor: "jest-sonar-reporter",
  transform: { "^.+\\.js$": "babel-jest" },
  verbose: true,
  resetMocks: true,
};
