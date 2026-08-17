# Root justfile: thin dispatcher to api/'s and app/'s justfiles. Recipes
# suffixed -api / -web to avoid collisions between the two sub-projects.

default:
    just --list

# ---------------------------------------
# --- all (both services, prod) ---
# ---------------------------------------

[group('all')]
deploy-all: deploy-api deploy-web

[group('all')]
down-all: down-api down-web

# --------------------------------------
# --- web : dev (Vite dev server) ---
# --------------------------------------

[group('web : dev')]
install-web:
    just --justfile app/justfile --working-directory app install

[group('web : dev')]
run-web HOST="0.0.0.0":
    just --justfile app/justfile --working-directory app dev {{HOST}}

[group('web : dev')]
build-web:
    just --justfile app/justfile --working-directory app build

[group('web : dev')]
preview-web:
    just --justfile app/justfile --working-directory app preview

[group('web : dev')]
clean-web:
    just --justfile app/justfile --working-directory app clean

# ---------------------------------------------
# --- web : prod (docker-compose.prod.yml) ---
# ---------------------------------------------

[group('web : prod')]
deploy-web:
    just --justfile app/justfile --working-directory app prod-deploy

[group('web : prod')]
down-web:
    just --justfile app/justfile --working-directory app prod-down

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
