FROM golang:1.22-alpine AS build
WORKDIR /src
COPY server/ ./
RUN go mod download && CGO_ENABLED=0 go build -ldflags="-s -w" -o /app/skillteam .

FROM alpine:3.20
RUN apk add --no-cache ca-certificates && adduser -D -H appuser
WORKDIR /app
COPY --from=build /app/skillteam .
COPY index.html ./
COPY styles ./styles
COPY scripts ./scripts
RUN mkdir -p data && chown -R appuser:appuser /app
USER appuser
ENV PORT=8080 HOST=0.0.0.0
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s \
  CMD wget -qO- http://localhost:8080/api/health || exit 1
CMD ["/app/skillteam"]
