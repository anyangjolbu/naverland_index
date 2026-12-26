# The Python server alone. Pages and 3D pieces are sent by Cloudflare itself (build.mjs), so the image stays small.
FROM python:3.11-slim

WORKDIR /app

ENV PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    TZ=Asia/Seoul \
    PORT=8080

COPY requirements.txt .
RUN grep -v '^pytest' requirements.txt > run.txt && pip install -r run.txt

COPY *.json ./
COPY reports ./reports
COPY server ./server
RUN python -m compileall -q server && mkdir -p data logs

EXPOSE 8080

CMD ["python", "-m", "server.cloud"]
