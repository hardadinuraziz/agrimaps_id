FROM python:3.12-slim

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

COPY apps/ai-platform/pyproject.toml ./
COPY apps/ai-platform/src ./src
RUN pip install --no-cache-dir .

EXPOSE 8010

CMD ["uvicorn", "ai_platform.main:app", "--host", "0.0.0.0", "--port", "8010"]
