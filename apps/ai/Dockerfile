FROM python:3.12-slim

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

COPY apps/ai/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

COPY apps/ai/main.py ./
COPY apps/ai/services ./services
COPY apps/python-ai/src/agrimap_ai ./agrimap_ai

EXPOSE 8000

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
