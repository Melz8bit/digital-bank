# One Dockerfile, two images (compose picks them with `target:`):
#   api - the Express API, bundled with esbuild, run by plain node
#   web - the Expo web build, served by nginx, which also proxies /api to the api container
# Debian (glibc) rather than Alpine so bcrypt's prebuilt native binary loads on the Pi.

# ---- install every workspace once ----
FROM node:22.23.4-bookworm-slim AS deps
WORKDIR /repo
COPY package.json package-lock.json ./
COPY api/package.json api/
COPY app/package.json app/
COPY packages/shared/package.json packages/shared/
RUN npm ci

# ---- api: bundle ----
FROM deps AS api-build
COPY packages/shared packages/shared
COPY api api
RUN npm run build -w api

# ---- api: runtime ----
FROM node:22.23.4-bookworm-slim AS api
ENV NODE_ENV=production
WORKDIR /app
# Only the api's production dependencies (bcrypt is native and stays outside the bundle).
COPY package.json package-lock.json ./
COPY api/package.json api/
COPY packages/shared/package.json packages/shared/
RUN npm ci --omit=dev --workspace=api && npm cache clean --force
COPY --from=api-build /repo/api/dist ./dist
COPY api/src/db/migrations ./migrations
ENV MIGRATIONS_FOLDER=/app/migrations
USER node
EXPOSE 3000
CMD ["node", "--enable-source-maps", "dist/index.js"]

# ---- web: static export ----
FROM deps AS web-build
COPY packages/shared packages/shared
COPY app app
# The browser calls the API on the same origin; nginx forwards /api to the api container.
ENV EXPO_PUBLIC_API_URL=/api
RUN cd app && npx expo export --platform web

# ---- web: nginx ----
FROM nginx:1.27-alpine AS web
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=web-build /repo/app/dist /usr/share/nginx/html
EXPOSE 80
