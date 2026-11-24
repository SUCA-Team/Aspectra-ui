# Container "frontend" trong docker-compose của hệ thống (báo cáo mục 5.3.1, Hình 5.13):
# build React bằng Node rồi phục vụ bằng nginx; /api được nginx chuyển sang container "api".

FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG VITE_API_BASE_URL=/api/v1
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
RUN npm run build

FROM nginx:1.27-alpine
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
