FROM node:22-alpine AS builder
WORKDIR /app
RUN apk add --no-cache curl unzip
RUN curl -fsSL -o xray.zip https://github.com/XTLS/Xray-core/releases/latest/download/Xray-linux-64.zip \
 && unzip -o xray.zip xray \
 && chmod +x xray \
 && rm -f xray.zip
COPY package.json ./
RUN npm install --omit=dev
COPY index.js ./

FROM node:22-alpine
ENV NODE_ENV=production
ENV PORT=3000
WORKDIR /app
RUN apk upgrade --no-cache
COPY --from=builder --chown=node:node /app/index.js ./index.js
COPY --from=builder --chown=node:node /app/xray ./xray
COPY --from=builder /app/node_modules ./node_modules
RUN chown node:node /app
EXPOSE 3000
USER node
CMD ["node", "index.js"]