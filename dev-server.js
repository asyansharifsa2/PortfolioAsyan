// DEV-SERVER.JS - Zero-dependency local server to serve static portfolio files without CORS errors
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;

const MIME_TYPES = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

const server = http.createServer((req, res) => {
  console.log(`${req.method} ${req.url}`);

  // Clean route aliases (matching vercel.json)
  const CLEAN_ROUTES = {
    '/': './index.html',
    '/graphic-design': './Graphic-Design-Galery.html',
    '/video-motion': './Video-&-Motion-Graphic-Galery.html',
    '/photography': './Photography-Galery.html',
    '/web-projects': './Web-Project.html',
    '/studio-asyan': './studio-asyan.html'
  };

  // Resolve file path (strip query string & decode spaces)
  const cleanUrl = decodeURIComponent((req.url || '/').split('?')[0]);
  let filePath = CLEAN_ROUTES[cleanUrl] || ('.' + cleanUrl);
  if (!fs.existsSync(filePath) && !path.extname(filePath) && fs.existsSync(filePath + '.html')) {
    filePath = filePath + '.html';
  }

  const extname = String(path.extname(filePath)).toLowerCase();
  const contentType = MIME_TYPES[extname] || 'application/octet-stream';

  // Read and serve file
  fs.readFile(filePath, (error, content) => {
    if (error) {
      if (error.code === 'ENOENT') {
        // Page not found
        res.writeHead(404, { 'Content-Type': 'text/html' });
        res.end('<h1>404 Not Found</h1><p>File ini tidak ditemukan di direktori portfolio Anda.</p>', 'utf-8');
      } else {
        // Server error
        res.writeHead(500);
        res.end(`Server Error: ${error.code}`);
      }
    } else {
      // Success
      res.writeHead(200, { 
        'Content-Type': contentType,
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate' // Prevent cache issues while coding
      });
      res.end(content, 'utf-8');
    }
  });
});

server.listen(PORT, () => {
  console.log(`\n======================================================`);
  console.log(`🚀 PORTFOLIO DEVELOPMENT SERVER RUNNING!`);
  console.log(`======================================================`);
  console.log(`👉 Buka browser Anda dan akses: http://localhost:${PORT}`);
  console.log(`👉 Tekan Ctrl + C di terminal ini untuk mematikan server`);
  console.log(`======================================================\n`);
});
