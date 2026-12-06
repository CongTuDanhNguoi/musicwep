FROM php:8.3-cli
RUN apt-get update \
 && apt-get install -y --no-install-recommends libjpeg-dev libpng-dev libwebp-dev libzip-dev \
 && docker-php-ext-configure gd --with-jpeg --with-webp \
 && docker-php-ext-install gd pdo_mysql \
 && rm -rf /var/lib/apt/lists/*
RUN printf 'upload_max_filesize=25M\npost_max_size=30M\n' > /usr/local/etc/php/conf.d/upload.ini
WORKDIR /app
CMD ["php", "-S", "0.0.0.0:8080", "-t", "api/public", "api/public/router.php"]
