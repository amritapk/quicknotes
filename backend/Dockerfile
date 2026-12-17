FROM python:3.12-slim

WORKDIR /app

# Install dependencies first, so Docker can cache this step
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app.py .

# Don't run the app as root
USER nobody

EXPOSE 5000

# Keep ONE worker: notes are in memory, and each worker would have its own list
CMD ["gunicorn", "--bind", "0.0.0.0:5000", "--workers", "1", "--access-logfile", "-", "app:app"]
