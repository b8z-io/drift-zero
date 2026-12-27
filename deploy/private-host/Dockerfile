FROM node:24-alpine
WORKDIR /app
COPY index.html style.css sw.js manifest.webmanifest package.json ./
COPY src ./src
COPY fonts ./fonts
COPY icons ./icons
COPY vendor ./vendor
COPY tools/host.mjs tools/ollama-bridge.mjs tools/doctor.mjs tools/fleet.mjs ./tools/
RUN mkdir /data && chown node /data
VOLUME /data
USER node
EXPOSE 28417
HEALTHCHECK --interval=30s --timeout=4s --start-period=5s CMD wget -q --spider http://127.0.0.1:28417/healthz || exit 1
CMD ["node", "tools/host.mjs"]
