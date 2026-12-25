import json
from pathlib import Path
from db import Base, engine, SessionLocal
from models import Restaurant, Dish

DATA = Path(__file__).resolve().parent.parent / "data" / "twiggy_genie_v1"


def load(name):
    with open(DATA / name, encoding="utf-8") as f:
        return json.load(f)


def seed(verbose: bool = True):
    """Create tables and load the dataset once. Idempotent: does nothing if already seeded,
    and never drops existing rows, so it is safe to run on every startup and every deploy."""
    Base.metadata.create_all(engine)
    db = SessionLocal()
    try:
        if db.query(Restaurant).count() > 0:
            if verbose:
                print("Already seeded.")
            return False
        db.add_all(Restaurant(**r) for r in load("restaurants.json"))
        db.commit()
        db.add_all(Dish(**d) for d in load("dishes.json"))
        db.commit()
        if verbose:
            print("Seeded:", db.query(Restaurant).count(), "restaurants,", db.query(Dish).count(), "dishes")
        return True
    finally:
        db.close()


def ensure_seeded():
    """Safe to call on startup: seeds an empty database (e.g. a fresh Postgres or a reset
    SQLite file) and swallows errors so a transient DB hiccup never blocks the server."""
    try:
        seed(verbose=False)
    except Exception as e:
        import logging
        logging.getLogger("twiggy").warning("Auto-seed skipped: %s", e)


if __name__ == "__main__":
    seed()
