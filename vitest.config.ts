export default {
  test: {
    environment: 'jsdom',
    globals: true,
    exclude: ['test/Crop.test.tsx'],
    include: [
      'test/**/*.test.ts',
      'test/**/*.test.tsx',
      'src/**/*.test.ts',
      'src/**/*.test.tsx',
    ],
  },
};
