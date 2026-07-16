const fs = require('fs');
const path = require('path');

const PROJECT_DIR = path.join(__dirname, '../components/projects/Project');
const INDEX_JS_PATH = path.join(__dirname, '../components/projects/index.js');

function getFilesInDir(dir) {
  const fullPath = path.join(PROJECT_DIR, dir);
  if (!fs.existsSync(fullPath)) return [];
  
  return fs.readdirSync(fullPath)
    .filter(file => !file.startsWith('.') && (file.endsWith('.jpg') || file.endsWith('.png') || file.endsWith('.jpeg') || file.endsWith('.mp4')))
    .map(file => {
      // Remove extension and clean up for title
      let title = file.replace(/\.[^/.]+$/, "");
      title = title.replace(/^\(\d+\)\s*/, ''); // Remove numbering like "(1) "
      return {
        src: `./components/projects/Project/${dir}/${file}`,
        title: title
      };
    });
}

function updateIndexJs() {
  const graphicFiles = getFilesInDir('Graphic Design');
  const videoFiles = getFilesInDir('Video & Motion Graphic');
  const photoFiles = getFilesInDir('Photographi');

  const jsContent = fs.readFileSync(INDEX_JS_PATH, 'utf-8');

  // Replace arrays in index.js using regex
  let newContent = jsContent;
  
  newContent = newContent.replace(
    /const GRAPHIC_FILES = \[([\s\S]*?)\];/,
    `const GRAPHIC_FILES = ${JSON.stringify(graphicFiles, null, 2)};`
  );
  
  newContent = newContent.replace(
    /const VIDEO_FILES = \[([\s\S]*?)\];/,
    `const VIDEO_FILES = ${JSON.stringify(videoFiles, null, 2)};`
  );
  
  newContent = newContent.replace(
    /const PHOTO_FILES = \[([\s\S]*?)\];/,
    `const PHOTO_FILES = ${JSON.stringify(photoFiles, null, 2)};`
  );

  fs.writeFileSync(INDEX_JS_PATH, newContent);
  console.log('✅ projects/index.js berhasil di-update dengan semua file di folder!');
}

updateIndexJs();
