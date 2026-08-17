FROM python:3.12-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY src/ src/

# --proxy-headers: without it, every request behind Caddy resolves to
# Caddy's own IP for rate limiting, pooling all real users into one bucket.
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000", "--app-dir", "src", "--proxy-headers"]
