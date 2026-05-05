from contextlib import asynccontextmanager
from typing import Literal

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from database import (
    create_price_report,
    get_latest_price_reports,
    get_price_reports_for_place,
    init_db,
)


MOCK_PARKING_PLACES = [
    {
        "id": "dizengoff-center",
        "name": "Dizengoff Center Parking",
        "address": "50 Dizengoff St, Tel Aviv",
        "lat": 32.0751,
        "lng": 34.7752,
        "walkMinutes": 4,
        "distanceMeters": 320,
        "openNow": True,
        "covered": True,
        "defaultPrice": {
            "amount": 18,
            "currency": "ILS",
            "type": "hour",
            "note": "Mall parking estimate",
            "observedAt": "2026-05-01",
            "source": "Known price",
        },
    },
    {
        "id": "gan-hair",
        "name": "Gan HaIr Garage",
        "address": "71 Ibn Gabirol St, Tel Aviv",
        "lat": 32.0802,
        "lng": 34.7815,
        "walkMinutes": 9,
        "distanceMeters": 760,
        "openNow": True,
        "covered": True,
        "defaultPrice": None,
    },
    {
        "id": "bugrashov-lot",
        "name": "Bograshov Street Lot",
        "address": "Bograshov St, Tel Aviv",
        "lat": 32.0767,
        "lng": 34.7695,
        "walkMinutes": 7,
        "distanceMeters": 590,
        "openNow": False,
        "covered": False,
        "defaultPrice": {
            "amount": 35,
            "currency": "ILS",
            "type": "flat",
            "note": "Evening flat rate",
            "observedAt": "2026-04-25",
            "source": "Known price",
        },
    },
    {
        "id": "habima-square",
        "name": "Habima Square Garage",
        "address": "Tarsat Ave, Tel Aviv",
        "lat": 32.0734,
        "lng": 34.7798,
        "walkMinutes": 11,
        "distanceMeters": 880,
        "openNow": True,
        "covered": True,
        "defaultPrice": {
            "amount": 16,
            "currency": "ILS",
            "type": "hour",
            "note": "User estimate from posted sign",
            "observedAt": "2026-04-28",
            "source": "Known price",
        },
    },
]


class PriceReportCreate(BaseModel):
    amount: float = Field(ge=0)
    currency: Literal["ILS", "USD", "EUR"] = "ILS"
    type: Literal["hour", "day", "flat", "free"] = "hour"
    note: str = ""
    observedAt: str


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(title="ParkWise API", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health_check():
    return {"status": "ok"}


@app.get("/api/parking/search")
def search_parking(address: str):
    latest_reports = get_latest_price_reports()
    places = []

    for place in MOCK_PARKING_PLACES:
        place_with_price = dict(place)
        reported_price = latest_reports.get(place["id"])

        if reported_price:
            place_with_price["reportedPrice"] = serialize_price_report(reported_price)
        else:
            place_with_price["reportedPrice"] = None

        places.append(place_with_price)

    return {
        "address": address,
        "results": places,
    }


@app.get("/api/parking/{place_id}/prices")
def list_price_reports(place_id: str):
    ensure_known_place(place_id)
    return {
        "placeId": place_id,
        "reports": [
            serialize_price_report(report)
            for report in get_price_reports_for_place(place_id)
        ],
    }


@app.post("/api/parking/{place_id}/prices", status_code=201)
def add_price_report(place_id: str, report: PriceReportCreate):
    ensure_known_place(place_id)
    created_report = create_price_report(
        place_id=place_id,
        amount=report.amount,
        currency=report.currency,
        price_type=report.type,
        note=report.note,
        observed_at=report.observedAt,
    )
    return serialize_price_report(created_report)


def ensure_known_place(place_id):
    if not any(place["id"] == place_id for place in MOCK_PARKING_PLACES):
        raise HTTPException(status_code=404, detail="Parking place not found")


def serialize_price_report(report):
    return {
        "id": report["id"],
        "placeId": report["place_id"],
        "amount": report["amount"],
        "currency": report["currency"],
        "type": report["price_type"],
        "note": report["note"] or "",
        "observedAt": report["observed_at"],
        "createdAt": report["created_at"],
        "source": "User reported",
    }
