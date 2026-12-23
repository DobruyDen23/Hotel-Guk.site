#!/usr/bin/env bash
# Збірка для Cloudflare Pages: копіює лише файли сайту в dist/
# (службові tools/, CLAUDE.md, README.md на сайт не потрапляють).
# У Cloudflare Pages: Build command — bash tools/build.sh, Build output directory — dist
set -e
rm -rf dist && mkdir dist
cp -R index.html restaurant.html spa.html events.html robots.txt sitemap.xml _redirects _headers css js fonts images en dist/
echo "Готово: $(find dist -type f | wc -l) файлів"
