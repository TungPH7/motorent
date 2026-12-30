# The images of the stack, built together (docker buildx bake -f infra/docker-bake.hcl). Only the
# deploy writes the cache: a cache made on main is the one every pull request can read.
variable "REGISTRY" { default = "local" }
variable "TAG" { default = "ci" }
variable "WRITE_CACHE" { default = "false" }

group "default" { targets = ["api", "migrate", "admin", "web"] }

target "api" {
  context    = "."
  dockerfile = "apps/api/Dockerfile"
  target     = "runtime"
  tags       = ["${REGISTRY}/motorent-api:${TAG}"]
  cache-from = ["type=gha,scope=api"]
  cache-to   = equal(WRITE_CACHE, "true") ? ["type=gha,scope=api,mode=max"] : []
}

target "migrate" {
  context    = "."
  dockerfile = "apps/api/Dockerfile"
  target     = "migrate"
  tags       = ["${REGISTRY}/motorent-api-migrate:${TAG}"]
  cache-from = ["type=gha,scope=api"]
}

target "admin" {
  context    = "."
  dockerfile = "apps/admin/Dockerfile"
  tags       = ["${REGISTRY}/motorent-admin:${TAG}"]
  cache-from = ["type=gha,scope=admin"]
  cache-to   = equal(WRITE_CACHE, "true") ? ["type=gha,scope=admin,mode=max"] : []
}

target "web" {
  context    = "."
  dockerfile = "apps/web/Dockerfile"
  tags       = ["${REGISTRY}/motorent-web:${TAG}"]
  cache-from = ["type=gha,scope=web"]
  cache-to   = equal(WRITE_CACHE, "true") ? ["type=gha,scope=web,mode=max"] : []
}
