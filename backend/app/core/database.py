import logging
import time
from fastapi import Request
from sqlalchemy import create_engine, event
from sqlalchemy.orm import declarative_base, sessionmaker
from app.core.config import settings

engine = create_engine(settings.DATABASE_URL)

logger = logging.getLogger("srs.database")
slow_query_count = 0
slow_query_duration_ms = 0.0


@event.listens_for(engine, "before_cursor_execute")
def _before_cursor_execute(conn, cursor, statement, parameters, context, executemany):
    context._srs_query_started = time.perf_counter()


@event.listens_for(engine, "after_cursor_execute")
def _after_cursor_execute(conn, cursor, statement, parameters, context, executemany):
    global slow_query_count, slow_query_duration_ms
    started = getattr(context, "_srs_query_started", None)
    if started is None:
        return
    duration_ms = (time.perf_counter() - started) * 1000
    if duration_ms >= settings.DB_SLOW_QUERY_MS:
        slow_query_count += 1
        slow_query_duration_ms += duration_ms
        logger.warning("slow_database_query", extra={"duration_ms": round(duration_ms, 2), "statement_length": len(statement), "statement_hash": hash(statement)})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db(request: Request):
    db = SessionLocal()
    request.state.audit_db = db
    try:
        yield db
    finally:
        db.close()
