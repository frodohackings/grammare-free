import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = join(__dirname, '..');
const distDir = join(projectRoot, 'dist');

// Ensure dist directory exists
if (!existsSync(distDir)) {
  mkdirSync(distDir, { recursive: true });
}

// Build configuration
const buildConfig = {
  entryPoints: [
    join(projectRoot, 'src/background.ts'),
    join(projectRoot, 'src/content.ts'),
    join(projectRoot, 'src/popup.ts'),
    join(projectRoot, 'src/options.ts')
  ],
  bundle: true,
  outdir: distDir,
  format: 'esm',
  target: 'es2022',
  platform: 'browser',
  minify: true,
  sourcemap: false,
  legalComments: 'none',
  external: ['chrome'],
  define: {
    'process.env.NODE_ENV': '"production"'
  }
};

// Watch mode configuration
const watchConfig = {
  ...buildConfig,
  minify: false,
  sourcemap: true,
  watch: {
    onRebuild(error, result) {
      if (error) {
        console.error('Build failed:', error);
      } else {
        console.log('Build succeeded');
      }
    }
  }
};

async function buildExtension() {
  const isWatch = process.argv.includes('--watch');
  const config = isWatch ? watchConfig : buildConfig;
  
  console.log(`Building extension${isWatch ? ' in watch mode' : ''}...`);
  
  try {
    const result = await build(config);
    
    if (isWatch) {
      console.log('Watching for changes...');
    } else {
      console.log('Build completed successfully');
      
      // Copy static files
      await copyStaticFiles();
      
      // Update manifest version
      await updateManifestVersion();
    }
  } catch (error) {
    console.error('Build failed:', error);
    process.exit(1);
  }
}

async function copyStaticFiles() {
  console.log('Copying static files...');
  
  // Copy HTML files
  const htmlFiles = [
    { src: 'src/popup.html', dest: 'dist/popup.html' },
    { src: 'src/options.html', dest: 'dist/options.html' }
  ];
  
  for (const file of htmlFiles) {
    const srcPath = join(projectRoot, file.src);
    const destPath = join(projectRoot, file.dest);
    
    if (existsSync(srcPath)) {
      copyFileSync(srcPath, destPath);
      console.log(`Copied ${file.src} -> ${file.dest}`);
    }
  }
  
  // Copy CSS file
  const cssSrc = join(projectRoot, 'src/inject.css');
  const cssDest = join(projectRoot, 'dist/inject.css');
  
  if (existsSync(cssSrc)) {
    copyFileSync(cssSrc, cssDest);
    console.log('Copied src/inject.css -> dist/inject.css');
  }
  
  // Copy manifest
  const manifestSrc = join(projectRoot, 'manifest.json');
  const manifestDest = join(projectRoot, 'dist/manifest.json');
  
  if (existsSync(manifestSrc)) {
    copyFileSync(manifestSrc, manifestDest);
    console.log('Copied manifest.json -> dist/manifest.json');
  }
  
  // Copy icons
  const iconsDir = join(projectRoot, 'public/icons');
  const distIconsDir = join(projectRoot, 'dist/icons');
  
  if (existsSync(iconsDir)) {
    if (!existsSync(distIconsDir)) {
      mkdirSync(distIconsDir, { recursive: true });
    }
    
    const iconFiles = ['16.png', '32.png', '48.png', '128.png'];
    for (const icon of iconFiles) {
      const srcPath = join(iconsDir, icon);
      const destPath = join(distIconsDir, icon);
      
      if (existsSync(srcPath)) {
        copyFileSync(srcPath, destPath);
        console.log(`Copied icons/${icon} -> dist/icons/${icon}`);
      }
    }
  }
}

async function updateManifestVersion() {
  const manifestPath = join(projectRoot, 'dist/manifest.json');
  
  if (existsSync(manifestPath)) {
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    
    // Update version from package.json
    const packageJsonPath = join(projectRoot, 'package.json');
    if (existsSync(packageJsonPath)) {
      const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf8'));
      manifest.version = packageJson.version;
      
      writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
      console.log(`Updated manifest version to ${manifest.version}`);
    }
  }
}

// Run build
buildExtension().catch(console.error);
