import os
import time
from datetime import datetime, timezone
import redis

client = redis.from_url(os.getenv("REDIS_URL", "redis://redis:6379/0"))

while True:
    try:
        client.set(
            "cloudinsight:scheduler:last_run",
            datetime.now(timezone.utc).isoformat()
        )
        print("CloudInsight scheduler heartbeat", flush=True)
    except Exception as exc:
        print(f"Scheduler error: {exc}", flush=True)
    time.sleep(60)
