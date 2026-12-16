const baseConfig = {
    roots: ['<rootDir>/src'],
    testPathIgnorePatterns: ['/node_modules/', '/build/'],
    transform: {
        '^.+\\.jsx?$': 'babel-jest'
    },
    transformIgnorePatterns: ['/node_modules/']
}

module.exports = {
    coverageDirectory: 'coverage',
    coverageReporters: ['text', 'text-summary', 'lcov'],
    projects: [
        {
            ...baseConfig,
            displayName: 'unit-node',
            testEnvironment: 'node',
            testMatch: ['<rootDir>/src/**/*.test.js'],
            testPathIgnorePatterns: ['/node_modules/', '/build/', '<rootDir>/src/__tests__/a11y/'],
            moduleNameMapper: {
                '\\.(css|less|scss|sass|svg|png|jpg|jpeg|gif|webp)$': '<rootDir>/src/__mocks__/styleMock.js',
                '^@/(.*)$': '<rootDir>/src/$1'
            }
        },
        {
            ...baseConfig,
            displayName: 'a11y-jsdom',
            testEnvironment: '<rootDir>/src/__tests__/a11y/jest-environment-jsdom.js',
            testMatch: ['<rootDir>/src/**/*.a11y.test.{js,jsx}', '<rootDir>/src/__tests__/a11y/**/*.test.{js,jsx}'],
            setupFilesAfterEnv: ['<rootDir>/src/__tests__/a11y/setupA11yTests.js'],
            moduleNameMapper: {
                '\\.(css|less|scss|sass)$': 'identity-obj-proxy',
                '\\.(svg|png|jpg|jpeg|gif|webp)$': '<rootDir>/src/__mocks__/styleMock.js',
                '^@/(.*)$': '<rootDir>/src/$1'
            }
        }
    ]
}
