# Production preview image: builds the app and serves it with `vite preview`,
# including the local /api/unsplash function. Pass the key at run time:
#   docker build -t alphabet-cards .
#   docker run -p 8080:3000 -e UNSPLASH_ACCESS_KEY=... alphabet-cards
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "run", "preview"]
