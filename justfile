# Root justfile: thin dispatcher to api/'s and app/'s justfiles. Recipes
# suffixed -api / -app to avoid collisions between the two sub-projects.

default:
    just --unsorted --list

# ---------------------------------------
# --- all (both services, prod) ---
# ---------------------------------------

# Build (if needed) and bring both services up in prod.
[group('all')]
deploy-all: deploy-api deploy-app

# Stop both services in prod.
[group('all')]
down-all: down-api down-app

# ---------------------------------------------
# --- app : prod (docker-compose.prod.yml) ---
# ---------------------------------------------

# Build (if needed) and bring the app up in prod.
[group('app : prod')]
deploy-app:
    just --justfile app/justfile --working-directory app prod-deploy

# Stop the app in prod.
[group('app : prod')]
down-app:
    just --justfile app/justfile --working-directory app prod-down

# --------------------------------------------
# --- api : prod (docker-compose.prod.yml) ---
# --------------------------------------------

# Build (if needed) and bring the full stack up.
[group('api : prod')]
deploy-api:
    just --justfile api/justfile --working-directory api prod-deploy

# Stop the prod stack.
[group('api : prod')]
down-api:
    just --justfile api/justfile --working-directory api prod-down

# Interactive mongosh shell on the prod stack.
[group('api : prod')]
mongosh-api:
    just --justfile api/justfile --working-directory api prod-mongosh

# --------------------------------------
# --- app : dev (Vite dev server) ---
# --------------------------------------

# Install npm dependencies.
[group('app : dev')]
install-app:
    just --justfile app/justfile --working-directory app install

# Run the Vite dev server.
[group('app : dev')]
run-app HOST="0.0.0.0":
    just --justfile app/justfile --working-directory app dev {{HOST}}

# Remove node_modules and dist.
[group('app : dev')]
clean-app:
    just --justfile app/justfile --working-directory app clean

# -------------------------------------------------------------------------
# --- api : dev (docker-compose.yml, local Mongo + uvicorn with reload) ---
# -------------------------------------------------------------------------

# Create the venv and install dependencies.
[group('api : dev')]
install-api:
    just --justfile api/justfile --working-directory api dev-install

# Wrapper: start Mongo, then the API, both in dev mode.
[group('api : dev')]
start-api:
    just --justfile api/justfile --working-directory api dev-up

# Start Mongo alone (dev container).
[group('api : dev')]
mongo-up-api:
    just --justfile api/justfile --working-directory api dev-mongo-up

# Run uvicorn with hot reload.
[group('api : dev')]
run-api HOST="0.0.0.0":
    just --justfile api/justfile --working-directory api dev-run {{HOST}}

# Stop the dev stack.
[group('api : dev')]
stop-api:
    just --justfile api/justfile --working-directory api dev-stop
