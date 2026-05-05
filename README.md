# ParkWise

ParkWise is a parking finder MVP. A user enters a destination, compares nearby
parking options by walking time, opens directions in Google Maps or Apple Maps,
and adds a manual price report when a price is missing.

This version uses mock parking data served by a Python FastAPI backend and
stores crowd-reported prices in SQLite. The product flow can be tested before
adding live Maps APIs.

## Features

- Destination search flow
- Nearby parking results sorted by walking time, distance, or price
- Filters for available prices, covered parking, and open lots
- Google Maps and Apple Maps walking-direction links
- Manual price reports saved in SQLite through a FastAPI backend
- Responsive layout for desktop and mobile

## Run

Create and activate a Python virtual environment:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

Start the backend:

```bash
uvicorn main:app --reload
```

Then open `frontend/index.html` in a browser.

The API will be available at:

```text
http://127.0.0.1:8000
```

No external API key is required for this version.

## Next Steps

- Replace mock data with Google Places or another parking data source
- Add real geocoding for the entered address
- Calculate walking distance with a routing API
- Add moderation or confidence scoring for user-submitted prices
