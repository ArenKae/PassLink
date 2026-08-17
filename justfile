# Root justfile: thin dispatcher to api/'s and app/'s justfiles. Recipes
# suffixed -api / -web to avoid collisions between the two sub-projects.

default:
    just --list

# ---------------------------
# --- app (Vite + React) ---
# ---------------------------

[group('web')]
install-web:
    just --justfile app/justfile --working-directory app install

[group('web')]
run-web HOST="0.0.0.0":
    just --justfile app/justfile --working-directory app dev {{HOST}}

[group('web')]
build-web:
    just --justfile app/justfile --working-directory app build

[group('web')]
preview-web:
    just --justfile app/justfile --working-directory app preview

[group('web')]
clean-web:
    just --justfile app/justfile --working-directory app clean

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
