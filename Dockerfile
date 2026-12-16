FROM node:20 AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci

COPY . .

RUN npm run build -- --configuration=test

FROM node:20-slim
WORKDIR /app
ENV NODE_ENV=test PORT=4000
COPY --from=build /app/dist/zoieng-ui ./dist/zoieng-ui
USER node 
EXPOSE 4000

CMD ["node", "dist/zoieng-ui/server/server.mjs"]