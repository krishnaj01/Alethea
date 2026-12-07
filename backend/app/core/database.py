from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

from app.core.config import settings

if settings.DATABASE_URL.startswith("sqlite"):
    connect_args = {"check_same_thread": False}
    engine_kwargs = {}
else:
    # Serverless Postgres (Neon) suspends idle computes and its pooler drops
    # idle connections, so a pooled connection can be silently dead. Without
    # these, the next query on it hangs until the OS TCP timeout (minutes)
    # and then fails with "SSL SYSCALL error: Connection timed out".
    connect_args = {
        "connect_timeout": 10,       # seconds to establish a new connection
        "keepalives": 1,             # detect dead sockets via TCP keepalive...
        "keepalives_idle": 30,       # ...after 30s idle,
        "keepalives_interval": 10,   # probing every 10s,
        "keepalives_count": 3,       # giving up after 3 missed probes
    }
    engine_kwargs = {
        "pool_pre_ping": True,  # test each connection with a cheap ping before handing it out
        "pool_recycle": 240,    # replace connections older than 4 min (Neon idles out at ~5)
    }

engine = create_engine(settings.DATABASE_URL, connect_args=connect_args, **engine_kwargs)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    """FastAPI dependency -- yields a DB session and always closes it."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    # Import models here so they're registered on Base before create_all runs
    from app import models  # noqa: F401

    Base.metadata.create_all(bind=engine)
