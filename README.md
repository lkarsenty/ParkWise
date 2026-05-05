# ParkWise

ParkWise is a parking finder MVP. A user enters a destination, compares nearby
parking options by walking time, opens directions in Google Maps or Apple Maps,
and adds a manual price report when a price is missing.

This first version uses mock parking data and browser `localStorage` so the
product flow can be tested before adding live Maps APIs, a backend, and a
database.

## Features

- Destination search flow
- Nearby parking results sorted by walking time, distance, or price
- Filters for available prices, covered parking, and open lots
- Google Maps and Apple Maps walking-direction links
- Manual price reports saved locally in the browser
- Responsive layout for desktop and mobile

## Run

Open `index.html` in a browser.

No build step or API key is required for this version.

## Next Steps

- Replace mock data with Google Places or another parking data source
- Add real geocoding for the entered address
- Calculate walking distance with a routing API
- Move price reports from `localStorage` into a backend database
- Add moderation or confidence scoring for user-submitted prices
