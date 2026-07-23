import os
import time
import redis

client = redis.from_url(os.getenv("REDIS_URL", "redis://redis:6379/0"))

while True:
    try:
        client.set("cloudinsight:worker:last_seen", str(time.time()))
        print("CloudInsight worker heartbeat", flush=True)
    except Exception as exc:
        print(f"Worker error: {exc}", flush=True)
    time.sleep(30)
