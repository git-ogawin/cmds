FROM php:8.3-fpm

# Installation des dépendances système
RUN apt-get update && apt-get install -y \
    git \
    unzip \
    tzdata \
    libicu-dev \
    libzip-dev \
    libpq-dev \
    libpng-dev \
    libjpeg-dev \
    libfreetype6-dev \
    && docker-php-ext-configure gd --with-freetype --with-jpeg \
    && docker-php-ext-install pdo pdo_mysql intl zip bcmath gd opcache \
    && ln -snf /usr/share/zoneinfo/Africa/Porto-Novo /etc/localtime \
    && echo Africa/Porto-Novo > /etc/timezone \
    && rm -rf /var/lib/apt/lists/*

# Configuration PHP du fuseau horaire
RUN echo "date.timezone=Africa/Porto-Novo" > /usr/local/etc/php/conf.d/timezone.ini

# Installation de Composer
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

# Configuration PHP personnalisée
COPY docker/php/php.ini /usr/local/etc/php/conf.d/custom.ini

WORKDIR /var/www/html

# Création d'utilisateur + permissions
RUN useradd -u 1000 -m -s /bin/bash www && \
    chown -R www:www-data /var/www/html && \
    mkdir -p /var/www/html/var/cache /var/www/html/var/log && \
    chown -R www:www-data /var/www/html/var