# syntax=docker/dockerfile:1.7

# ---------- build: Vite -> dist/ ----------
FROM node:24-alpine AS build
RUN npm install -g pnpm@11.29.0 && npm cache clean --force
ENV PNPM_HOME=/pnpm
ENV PNPM_STORE_DIR=/pnpm/store
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN --mount=type=cache,id=pnpm-store-fe,target=/pnpm/store \
    pnpm install --frozen-lockfile
COPY index.html tsconfig.json vite.config.ts ./
COPY public ./public
COPY src ./src
# URL pública del backend: Vite la incrusta en el JS durante el build
ARG VITE_API_URL=http://localhost:3000
ENV VITE_API_URL=$VITE_API_URL
RUN pnpm run build

# ---------- runtime: Nginx sirviendo estáticos con fallback de React Router ----------
FROM nginx:1.29-alpine AS runtime
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=5 \
  CMD wget -qO /dev/null http://127.0.0.1/healthz || exit 1
CMD ["nginx", "-g", "daemon off;"]
