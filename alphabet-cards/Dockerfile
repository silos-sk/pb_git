# Production image: build the React app, serve it with nginx.
# docker build --build-arg REACT_APP_UNSPLASH_KEY=... -t alphabet-cards .
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ARG REACT_APP_UNSPLASH_KEY
ENV REACT_APP_UNSPLASH_KEY=$REACT_APP_UNSPLASH_KEY \
    DISABLE_ESLINT_PLUGIN=true
RUN npm run build

FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/build /usr/share/nginx/html
EXPOSE 80
