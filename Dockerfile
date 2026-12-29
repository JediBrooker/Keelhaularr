FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production CONFIG_DIR=/config
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
COPY server ./server
RUN mkdir -p /config && chmod 700 /config
# Only used when Watchtower updates this container with lifecycle hooks switched on
# (WATCHTOWER_LIFECYCLE_HOOKS=true): it runs this first and leaves the container alone
# while a file job is active.
LABEL com.centurylinklabs.watchtower.lifecycle.pre-update="node /app/server/can-update.mjs"
EXPOSE 8787
CMD ["npm", "start"]
