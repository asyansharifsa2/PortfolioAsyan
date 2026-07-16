# Portfolio Asyan - Deployment Guide

## URL Structure Target

- **Intro & Main**: `www.namadomain.com` / `www.namadomain.com/`
- **Graphic Design Gallery**: `www.namadomain.com/graphic-design-galery`
- **Photography Gallery**: `www.namadomain.com/photography-galery`
- **Video Gallery**: `www.namadomain.com/video-motion-graphic-galery`
- **Code Project**: `www.namadomain.com/web-project`

## Setup untuk berbagai hosting:

### 1. **Apache Server (.htaccess)**

Buat file `.htaccess` di root folder:

```apache
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /

  # Arahkan URL ke file HTML yang sesuai
  RewriteRule ^graphic-design-galery/?$ Graphic-Design-Galery.html [L]
  RewriteRule ^photography-galery/?$ Photography-Galery.html [L]
  RewriteRule ^video-motion-graphic-galery/?$ Video-&-Motion-Graphic-Galery.html [L]
  RewriteRule ^web-project/?$ Web-Project.html [L]

  # Jangan rewrite file dan folder yang ada
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
</IfModule>
```

### 2. **Nginx Server**

Tambahkan ke server block di nginx.conf:

```nginx
location /graphic-design-galery {
  rewrite ^/graphic-design-galery/?$ /Graphic-Design-Galery.html break;
}

location /photography-galery {
  rewrite ^/photography-galery/?$ /Photography-Galery.html break;
}

location /video-motion-graphic-galery {
  rewrite ^/video-motion-graphic-galery/?$ /Video-\&-Motion-Graphic-Galery.html break;
}

location /web-project {
  rewrite ^/web-project/?$ /Web-Project.html break;
}
```

### 3. **GitHub Pages / Static Hosting**

Karena GitHub Pages tidak support server-side rewriting, gunakan JavaScript redirect:

Buat file `index-router.html` atau tambahkan ke `index.html` sebelum `</head>`:

```html
<script>
  const path = window.location.pathname;
  
  const routes = {
    '/graphic-design-galery': '/Graphic-Design-Galery.html',
    '/photography-galery': '/Photography-Galery.html',
    '/video-motion-graphic-galery': '/Video-&-Motion-Graphic-Galery.html',
    '/web-project': '/Web-Project.html'
  };
  
  if (routes[path] && !path.includes('.html')) {
    window.location.href = routes[path];
  }
</script>
```

### 4. **Vercel / Netlify**

**Vercel** (`vercel.json`):
```json
{
  "rewrites": [
    { "source": "/graphic-design-galery", "destination": "/Graphic-Design-Galery.html" },
    { "source": "/photography-galery", "destination": "/Photography-Galery.html" },
    { "source": "/video-motion-graphic-galery", "destination": "/Video-&-Motion-Graphic-Galery.html" },
    { "source": "/web-project", "destination": "/Web-Project.html" }
  ]
}
```

**Netlify** (`_redirects`):
```
/graphic-design-galery /Graphic-Design-Galery.html 200
/photography-galery /Photography-Galery.html 200
/video-motion-graphic-galery /Video-&-Motion-Graphic-Galery.html 200
/web-project /Web-Project.html 200
```

---

## Local Testing

Untuk test URL routing secara lokal, gunakan dev server:

```bash
node dev-server.js
```

Kemudian akses:
- `http://localhost:3000/`
- `http://localhost:3000/graphic-design-galery`
- `http://localhost:3000/photography-galery`
- etc.

---

## Performance Optimization

✅ **Sudah diimplementasikan:**
- Lazy loading images di gallery (`loading="lazy"`)
- Custom cursor optimization
- Slideshow menggunakan opacity transitions (smooth)
- Video preload metadata only

**Rekomendasi tambahan:**
1. Compress images dengan TinyPNG/ImageOptim
2. Convert large images ke WebP format
3. Minify CSS & JavaScript
4. Enable Gzip compression di server
5. Use CDN untuk assets static
6. Cache images dengan service worker

---

## Notes

- Gallery files sekarang skip intro otomatis saat kembali (menggunakan `sessionStorage.skipIntro`)
- Custom cursor sudah dioptimalkan dengan SVG inline
- Semua preview (graphic, video, photo, code) sudah dynamic dan loop infinit

