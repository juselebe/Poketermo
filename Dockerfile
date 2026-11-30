FROM node:24-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

ENV PORT=3000
ENV DATA_DIR=/data
ENV MAX_STUDENTS=300

EXPOSE 3000

CMD ["node", "server/index.mjs"]
