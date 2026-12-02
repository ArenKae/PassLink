# Build stage: compiles the Vite app.
FROM node:20-slim AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Vite inlines these at build time — passed as build args rather than relying
# on .env being present in the image (it's excluded via .dockerignore).
ARG VITE_API_URL
ARG VITE_API_KEY
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_API_KEY=$VITE_API_KEY
RUN npm run build

# Serve stage: nginx serving the static build, running continuously — same
# model as the API (persistent container, no --reload equivalent needed
# since there's nothing dynamic to reload). No custom server block needed:
# PassLink routes entirely client-side via the URL hash fragment, never a
# real path, so the stock single-page serving of / is all that's required.
FROM nginx:alpine

COPY nginx/gzip.conf /etc/nginx/conf.d/gzip.conf
COPY --from=build /app/dist /usr/share/nginx/html
