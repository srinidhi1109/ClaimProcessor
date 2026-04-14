"""Application configuration and constants."""

# Queue names
INPUT_QUEUE = "input_queue"
OUTPUT_QUEUE = "output_queue"
DEAD_LETTER_QUEUE = "dead_letter_queue"

# Consumer settings
NUM_CONSUMERS = 5
MIN_PROCESSING_DELAY = 1.0  # seconds
MAX_PROCESSING_DELAY = 3.0  # seconds
FAILURE_RATE = 0.20  # 20% chance of failure

# Log retention
LOG_RETENTION_DAYS = 15

# WebSocket
WS_BROADCAST_TYPES = {
    "claim_update": "claim_update",
    "metrics_update": "metrics_update",
    "log_entry": "log_entry",
}

# CORS
CORS_ORIGINS = [
    "http://localhost:5173",
    "http://localhost:3000",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:3000",
]
