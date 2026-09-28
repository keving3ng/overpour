FROM nginxinc/nginx-unprivileged:alpine

LABEL org.opencontainers.image.vendor="keg"
LABEL org.opencontainers.image.title="Overpour"

COPY --chown=101:101 dist/ /usr/share/nginx/html/

EXPOSE 8080
