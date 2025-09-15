import { readFileSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = join(__dirname, '..');

function bumpVersion(type = 'patch') {
  const packageJsonPath = join(projectRoot, 'package.json');
  const manifestPath = join(projectRoot, 'manifest.json');
  const changelogPath = join(projectRoot, 'CHANGELOG.md');
  
  // Read current version
  const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf8'));
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  
  const currentVersion = packageJson.version;
  const [major, minor, patch] = currentVersion.split('.').map(Number);
  
  let newVersion;
  switch (type) {
    case 'major':
      newVersion = `${major + 1}.0.0`;
      break;
    case 'minor':
      newVersion = `${major}.${minor + 1}.0`;
      break;
    case 'patch':
    default:
      newVersion = `${major}.${minor}.${patch + 1}`;
      break;
  }
  
  // Update package.json
  packageJson.version = newVersion;
  writeFileSync(packageJsonPath, JSON.stringify(packageJson, null, 2) + '\n');
  
  // Update manifest.json
  manifest.version = newVersion;
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
  
  // Update CHANGELOG.md
  const changelogContent = readFileSync(changelogPath, 'utf8');
  const today = new Date().toISOString().split('T')[0];
  const newEntry = `## [${newVersion}] - ${today}

### Added
- 

### Changed
- 

### Fixed
- 

`;
  
  const updatedChangelog = changelogContent.replace(
    /^## \[/m,
    newEntry + '## ['
  );
  
  writeFileSync(changelogPath, updatedChangelog);
  
  console.log(`Version bumped from ${currentVersion} to ${newVersion}`);
  console.log('Updated files:');
  console.log('- package.json');
  console.log('- manifest.json');
  console.log('- CHANGELOG.md');
}

// Get version type from command line arguments
const versionType = process.argv[2] || 'patch';
bumpVersion(versionType);
