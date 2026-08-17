# Root justfile: thin dispatcher to api/'s justfile. Recipes suffixed -api
# to avoid collisions once a frontend app is added.

default:
    just --list

# -------------------------------------------------------------------------
# --- api : dev (docker-compose.yml, local Mongo + uvicorn with reload) ---
# -------------------------------------------------------------------------

[group('api : dev')]
install-api:
    just --justfile api/justfile --working-directory api dev-install

[group('api : dev')]
start-api:
    just --justfile api/justfile --working-directory api dev-up

[group('api : dev')]
mongo-up-api:
    just --justfile api/justfile --working-directory api dev-mongo-up

[group('api : dev')]
run-api HOST="0.0.0.0":
    just --justfile api/justfile --working-directory api dev-run {{HOST}}

[group('api : dev')]
stop-api:
    just --justfile api/justfile --working-directory api dev-stop

# --------------------------------------------
# --- api : prod (docker-compose.prod.yml) ---
# --------------------------------------------

[group('api : prod')]
deploy-api:
    just --justfile api/justfile --working-directory api prod-deploy

[group('api : prod')]
down-api:
    just --justfile api/justfile --working-directory api prod-down

[group('api : prod')]
mongosh-api:
    just --justfile api/justfile --working-directory api prod-mongosh
