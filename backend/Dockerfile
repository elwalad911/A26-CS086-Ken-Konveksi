FROM node:22-alpine

ENV NODE_ENV=production
WORKDIR /app

# Install dependensi produksi lebih dulu agar layer cache efisien.
COPY --chown=node:node package.json package-lock.json ./
RUN npm ci --omit=dev

# Salin source aplikasi dengan ownership non-root.
COPY --chown=node:node . .

# Jalankan container sebagai user non-root bawaan image Node.
USER node

EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||5000)+'/api/v1/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "src/app.js"]
