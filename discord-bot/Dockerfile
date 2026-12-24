# syntax=docker/dockerfile:1

FROM node:26.12.1-alpine AS builder
WORKDIR /app
RUN npm install -g corepack@latest && corepack enable
COPY package.json yarn.lock .yarnrc.yml ./
RUN yarn install --immutable
COPY tsconfig.json ./
COPY src ./src
RUN yarn build

FROM node:26.12.1-alpine AS runtime
ENV NODE_ENV=production DATABASE_PATH=/app/data/bot.sqlite
WORKDIR /app
RUN npm install -g corepack@latest && corepack enable
COPY package.json yarn.lock .yarnrc.yml ./
RUN yarn workspaces focus --production && yarn cache clean
COPY --from=builder /app/build ./build
RUN mkdir data && chown node:node data
VOLUME /app/data
USER node
CMD ["node", "build/index.js"]
