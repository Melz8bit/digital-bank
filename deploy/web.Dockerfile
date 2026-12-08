# Serves the Expo web export built in the cloud; nginx also proxies /api to the api container.
# Build context is the downloaded release/ folder (web/ + nginx.conf).
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY web/ /usr/share/nginx/html/
EXPOSE 80
