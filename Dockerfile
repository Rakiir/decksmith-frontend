# Decksmith frontend.
#   target "dev":  Vite dev server with hot reload on port 5173 (mount ./src over /app/src)
#   target "prod": static build served by nginx on port 80, proxying /api to the backend

FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM deps AS dev
COPY . .
EXPOSE 5173
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "5173"]

FROM deps AS build
COPY . .
# VITE_* values are baked into the bundle at build time.
ARG VITE_API_BASE_URL=
ARG VITE_SCRYFALL_BASE_URL=https://api.scryfall.com
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL \
    VITE_SCRYFALL_BASE_URL=$VITE_SCRYFALL_BASE_URL
RUN npm test && npm run build

FROM nginx:1.29-alpine AS prod
# BACKEND_URL is substituted into the nginx config when the container starts.
ENV BACKEND_URL=http://backend:8080
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
