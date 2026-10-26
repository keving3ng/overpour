FROM nginxinc/nginx-unprivileged:alpine

LABEL org.opencontainers.image.vendor="keg"
LABEL org.opencontainers.image.title="Overpour"

COPY --chown=101:101 dist/ /usr/share/nginx/html/
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 8080
