import json
from pathlib import Path
from db import Base, engine, SessionLocal
from models import Restaurant, Dish

DATA = Path(__file__).resolve().parent.parent / "data" / "twiggy_genie_v1"


def load(name):
    with open(DATA / name, encoding="utf-8") as f:
        return json.load(f)


def seed():
    Base.metadata.create_all(engine)
    db = SessionLocal()
    if db.query(Restaurant).count() > 0:
        print("Already seeded.")
        return
    db.add_all(Restaurant(**r) for r in load("restaurants.json"))
    db.commit()
    db.add_all(Dish(**d) for d in load("dishes.json"))
    db.commit()
    print("Seeded:", db.query(Restaurant).count(), "restaurants,", db.query(Dish).count(), "dishes")


if __name__ == "__main__":
    seed()
