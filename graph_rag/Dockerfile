# Stage 1: Build dependencies
FROM python:3.11-slim AS builder

WORKDIR /app

# Cài build tools
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements trước để cache layer
COPY requirements.txt .
RUN pip install --no-cache-dir --prefix=/install -r requirements.txt

# Stage 2: Runtime image
FROM python:3.11-slim

WORKDIR /app

# Copy installed packages
COPY --from=builder /install /usr/local

# Copy source code
COPY . .

EXPOSE 8000

# Chạy main_api.py (uvicorn host 0.0.0.0:8000)
CMD ["python", "main_api.py"]
