#!/bin/bash

# Portfolio Asyan - Performance Optimization Script
# Gunakan script ini untuk mengoptimalkan assets sebelum deployment

echo "🚀 Portfolio Asyan - Performance Optimization"
echo "=============================================="

# 1. Check if imagemin is installed
if ! command -v imagemin &> /dev/null; then
    echo "📦 Installing imagemin-cli globally..."
    npm install -g imagemin-cli imagemin-mozjpeg imagemin-pngquant
fi

# 2. Optimize Graphic Design images
echo "🎨 Optimizing Graphic Design images..."
imagemin components/projects/Project/"Graphic Design"/*.{jpg,png} \
  --out-dir=components/projects/Project/"Graphic Design"/optimized \
  --plugin=mozjpeg --plugin=pngquant

# 3. Optimize Photography images
echo "📷 Optimizing Photography images..."
imagemin components/projects/Project/Photographi/*.jpg \
  --out-dir=components/projects/Project/Photographi/optimized \
  --plugin=mozjpeg

# 4. Optimize Code Project images
echo "💻 Optimizing Code Project images..."
imagemin components/projects/Project/"Code Project"/*.{jpg,png} \
  --out-dir=components/projects/Project/"Code Project"/optimized \
  --plugin=mozjpeg --plugin=pngquant

# 5. Check file sizes
echo ""
echo "📊 File Size Report:"
echo "==================="
du -sh components/projects/Project/"Graphic Design" 2>/dev/null || echo "Graphic Design folder not found"
du -sh components/projects/Project/Photographi 2>/dev/null || echo "Photography folder not found"
du -sh components/projects/Project/"Code Project" 2>/dev/null || echo "Code Project folder not found"

echo ""
echo "✅ Optimization complete!"
echo ""
echo "📋 Next steps:"
echo "1. Review optimized images in ./optimized folders"
echo "2. Replace original images with optimized versions if satisfied"
echo "3. Consider using WebP format for further optimization:"
echo "   - Use: imagemin --plugin cwebp"
echo "4. Upload to server and test performance"
echo ""
echo "💡 Performance Tips:"
echo "- Enable Gzip compression on server (nginx/Apache)"
echo "- Use CDN for static assets"
echo "- Minify CSS and JavaScript before deployment"
echo "- Consider lazy-loading with IntersectionObserver for images"
