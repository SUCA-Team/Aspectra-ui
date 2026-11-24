# Container "frontend" — một trong ba container của hệ thống (frontend, backend, db; báo cáo mục 5.3.1,
# Hình 5.8): build React bằng Node rồi phục vụ bằng nginx; /api được nginx chuyển sang container backend.

FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG VITE_API_BASE_URL=/api/v1
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
RUN npm run build

FROM nginx:1.27-alpine
# Địa chỉ backend trong mạng docker-compose; đổi bằng biến môi trường khi chạy nếu tên service khác.
ENV API_UPSTREAM=http://backend:8000
# Ảnh nginx chính thức thay ${API_UPSTREAM} trong /etc/nginx/templates/*.template khi khởi động.
COPY docker/templates/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
