FROM golang:alpine AS xray-builder
RUN apk add --no-cache git ca-certificates
WORKDIR /src
RUN git clone --depth 1 https://github.com/XTLS/Xray-core.git . \
    && go get github.com/pion/dtls/v3@v3.1.14 \
    && go mod tidy \
    && CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /xray ./main

FROM node:24-alpine
ENV NODE_ENV=production
ENV PORT=3000
WORKDIR /app
RUN apk upgrade --no-cache \
    && rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
       /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack
COPY --chown=node:node index.js ./index.js
COPY --from=xray-builder --chown=node:node /xray ./xray
RUN chown node:node /app && chmod +x /app/xray
EXPOSE 3000
USER node
CMD ["node", "index.js"]
