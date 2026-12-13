const fs = require('fs');
const path = require('path');

const { getPart01 } = require('./guide_parts/part01_intro_evolution');
const { getPart02 } = require('./guide_parts/part02_architecture_files');
const { getPart03 } = require('./guide_parts/part03_modules_workflows');
const { getPart04 } = require('./guide_parts/part04_api_database');
const { getPart05 } = require('./guide_parts/part05_syllabus_running_testing');
const { getPart06 } = require('./guide_parts/part06_viva_revision');

const targetPath = path.resolve(__dirname, '..', 'TECHMART_TEAMMATE_EVALUATION_GUIDE.md');

console.log('Assembling TECHMART_TEAMMATE_EVALUATION_GUIDE.md...');

const fullDocument = [
  getPart01(),
  getPart02(),
  getPart03(),
  getPart04(),
  getPart05(),
  getPart06()
].join('\n\n');

fs.writeFileSync(targetPath, fullDocument, 'utf8');

const stats = fs.statSync(targetPath);
console.log(`Document successfully generated!`);
console.log(`File: ${targetPath}`);
console.log(`Size: ${stats.size} bytes (${(stats.size / 1024).toFixed(2)} KB)`);
console.log(`Lines: ${fullDocument.split('\n').length}`);
