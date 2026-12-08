# Packages the API that GitHub's cloud runner already built (see .github/workflows/deploy.yml).
# Build context is the downloaded release/ folder:
#   api/dist          esbuild bundle (all JS dependencies inside)
#   api/migrations    Drizzle SQL migrations, applied on start
#   api/node_modules  bcrypt only (ships prebuilt binaries for every platform, incl. linux-arm64)
# Nothing is compiled or installed on the Pi, so a deploy needs only a few MB of disk.
FROM node:22.23.4-bookworm-slim
ENV NODE_ENV=production
ENV MIGRATIONS_FOLDER=/app/migrations
WORKDIR /app
COPY api/ ./
USER node
EXPOSE 3000
CMD ["node", "--enable-source-maps", "dist/index.js"]
