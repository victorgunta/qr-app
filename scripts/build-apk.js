// Builds the release APK in the android folder that `expo prebuild` made.
// A file rather than an npm one-liner because Gradle starts differently on Windows.
const { spawnSync } = require('node:child_process');
const path = require('node:path');

const android = path.join(__dirname, '..', 'android');
const windows = process.platform === 'win32';
const { status, error } = spawnSync(windows ? 'gradlew.bat' : './gradlew', ['assembleRelease'], {
  cwd: android,
  stdio: 'inherit',
  shell: windows,
});

if (error) console.error(error.message);
if (status !== 0) process.exit(status || 1);
console.log(`\nAPK: ${path.join(android, 'app/build/outputs/apk/release/app-release.apk')}`);
