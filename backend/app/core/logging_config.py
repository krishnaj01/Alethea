import logging

# Third-party loggers that are chatty at INFO (e.g. httpx logs every request
# URL) -- keep them to warnings so the app's own logs stay readable.
_NOISY_LOGGERS = ("httpx", "httpcore", "urllib3", "openai", "pinecone", "botocore", "boto3")


def setup_logging(level: str = "INFO") -> None:
    """Configures the root logger once, at app startup. Every module then
    just does `logger = logging.getLogger(__name__)`."""
    logging.basicConfig(
        level=level.upper(),
        format="%(asctime)s %(levelname)-7s %(name)s: %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S",
    )
    for name in _NOISY_LOGGERS:
        logging.getLogger(name).setLevel(logging.WARNING)
