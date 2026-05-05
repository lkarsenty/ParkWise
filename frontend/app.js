const API_BASE_URL = "http://127.0.0.1:8000";

const state = {
  address: "",
  filter: "all",
  sort: "walk",
  parkingPlaces: [],
  isLoading: false,
  error: ""
};

const searchForm = document.querySelector("#search-form");
const addressInput = document.querySelector("#address");
const resultsEl = document.querySelector("#results");
const resultCountEl = document.querySelector("#result-count");
const searchContextEl = document.querySelector("#search-context");
const sortSelect = document.querySelector("#sort-select");
const filterButtons = document.querySelectorAll(".filter");
const priceDialog = document.querySelector("#price-dialog");
const priceForm = document.querySelector("#price-form");
const placeIdInput = document.querySelector("#place-id");
const dialogPlaceName = document.querySelector("#dialog-place-name");
const observedAtInput = document.querySelector("#observed-at");

observedAtInput.valueAsDate = new Date();

searchForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  state.address = addressInput.value.trim();
  await searchParking();
  render();
});

sortSelect.addEventListener("change", () => {
  state.sort = sortSelect.value;
  render();
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    state.filter = button.dataset.filter;
    filterButtons.forEach((item) => item.classList.toggle("is-active", item === button));
    render();
  });
});

priceForm.addEventListener("submit", async (event) => {
  if (event.submitter?.value === "cancel") {
    return;
  }

  event.preventDefault();
  const placeId = placeIdInput.value;
  const amount = Number(document.querySelector("#price-amount").value);
  const type = document.querySelector("#price-type").value;
  const currency = document.querySelector("#price-currency").value;
  const note = document.querySelector("#price-note").value.trim();
  const observedAt = document.querySelector("#observed-at").value;

  try {
    await savePriceReport(placeId, { amount, type, currency, note, observedAt });
    priceDialog.close();
    await searchParking();
    render();
  } catch (error) {
    state.error = "The price report could not be saved. Check that the backend is running.";
    priceDialog.close();
    render();
  }
});

resultsEl.addEventListener("click", (event) => {
  const button = event.target.closest("[data-price-place]");
  if (!button) {
    return;
  }

  const place = state.parkingPlaces.find((item) => item.id === button.dataset.pricePlace);
  if (!place) {
    return;
  }

  openPriceDialog(place);
});

render();

function render() {
  const results = getVisiblePlaces();
  resultsEl.innerHTML = "";
  resultCountEl.textContent = `${results.length} ${results.length === 1 ? "result" : "results"}`;
  searchContextEl.textContent = state.address
    ? `Results near ${state.address}`
    : "Enter a destination to compare options.";

  if (state.error) {
    resultsEl.appendChild(createMessageState("Connection issue", state.error));
    return;
  }

  if (state.isLoading) {
    resultsEl.appendChild(createMessageState("Searching parking options", "Loading results from the ParkWise API."));
    return;
  }

  if (!state.address) {
    resultsEl.appendChild(createEmptyState());
    return;
  }

  results.forEach((place) => {
    resultsEl.appendChild(createParkingCard(place));
  });
}

function getVisiblePlaces() {
  return state.parkingPlaces
    .filter((place) => {
      const price = getBestPrice(place);
      if (state.filter === "price") return Boolean(price);
      if (state.filter === "covered") return place.covered;
      if (state.filter === "open") return place.openNow;
      return true;
    })
    .sort((a, b) => {
      if (state.sort === "price") return getPriceAmount(a) - getPriceAmount(b);
      if (state.sort === "distance") return a.distanceMeters - b.distanceMeters;
      return a.walkMinutes - b.walkMinutes;
    });
}

function createParkingCard(place) {
  const price = getBestPrice(place);
  const card = document.createElement("article");
  card.className = "parking-card";

  card.innerHTML = `
    <div class="card-top">
      <div>
        <h3>${place.name}</h3>
        <p>${place.address}</p>
      </div>
      <span class="badge">${place.openNow ? "Open now" : "Closed now"}</span>
    </div>

    <div class="metrics">
      <div class="metric">
        <strong>${place.walkMinutes} min</strong>
        <span>walk</span>
      </div>
      <div class="metric">
        <strong>${formatDistance(place.distanceMeters)}</strong>
        <span>distance</span>
      </div>
      <div class="metric">
        <strong>${place.covered ? "Covered" : "Outdoor"}</strong>
        <span>parking type</span>
      </div>
    </div>

    ${renderPrice(price)}

    <div class="card-actions">
      <a href="${googleMapsUrl(place)}" target="_blank" rel="noreferrer">Google Maps</a>
      <a href="${appleMapsUrl(place)}" target="_blank" rel="noreferrer">Apple Maps</a>
      <button class="secondary-button" type="button" data-price-place="${place.id}">
        ${price ? "Update price" : "Add price"}
      </button>
    </div>
  `;

  return card;
}

function renderPrice(price) {
  if (!price) {
    return `
      <div class="price-row no-price">
        <div>
          <strong>No price listed yet</strong>
          <span class="price-note">Add the posted rate if you know it.</span>
        </div>
      </div>
    `;
  }

  return `
    <div class="price-row">
      <div>
        <strong>${formatPrice(price)}</strong>
        <span class="price-note">${price.source || "Known price"} · observed ${formatDate(price.observedAt)}</span>
      </div>
      ${price.note ? `<span class="price-note">${price.note}</span>` : ""}
    </div>
  `;
}

function createEmptyState() {
  const empty = document.createElement("div");
  empty.className = "empty-state";
  empty.innerHTML = `
    <h3>Start with a destination</h3>
    <p>The current backend returns mock Tel Aviv parking data while the API and database flow are being built.</p>
  `;
  return empty;
}

function createMessageState(title, message) {
  const stateEl = document.createElement("div");
  stateEl.className = "empty-state";
  stateEl.innerHTML = `
    <h3>${title}</h3>
    <p>${message}</p>
  `;
  return stateEl;
}

function openPriceDialog(place) {
  const existingPrice = getBestPrice(place);
  placeIdInput.value = place.id;
  dialogPlaceName.textContent = place.name;
  document.querySelector("#price-amount").value = existingPrice?.amount ?? "";
  document.querySelector("#price-currency").value = existingPrice?.currency ?? "ILS";
  document.querySelector("#price-type").value = existingPrice?.type ?? "hour";
  document.querySelector("#price-note").value = existingPrice?.note ?? "";
  document.querySelector("#observed-at").value = existingPrice?.observedAt ?? today();
  priceDialog.showModal();
}

function getBestPrice(place) {
  return place.reportedPrice || place.defaultPrice;
}

function getPriceAmount(place) {
  return getBestPrice(place)?.amount ?? Number.POSITIVE_INFINITY;
}

function formatPrice(price) {
  if (price.type === "free" || price.amount === 0) {
    return "Free";
  }

  const suffix = {
    hour: "hour",
    day: "day",
    flat: "flat"
  }[price.type];

  return `${price.amount} ${price.currency} / ${suffix}`;
}

function formatDistance(meters) {
  if (meters < 1000) {
    return `${meters} m`;
  }

  return `${(meters / 1000).toFixed(1)} km`;
}

function formatDate(value) {
  if (!value) {
    return "recently";
  }

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric"
  }).format(new Date(value));
}

function googleMapsUrl(place) {
  return `https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}&travelmode=walking`;
}

function appleMapsUrl(place) {
  return `https://maps.apple.com/?daddr=${place.lat},${place.lng}&dirflg=w`;
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

async function searchParking() {
  if (!state.address) {
    state.parkingPlaces = [];
    return;
  }

  state.isLoading = true;
  state.error = "";
  render();

  try {
    const response = await fetch(`${API_BASE_URL}/api/parking/search?address=${encodeURIComponent(state.address)}`);
    if (!response.ok) {
      throw new Error("The parking search request failed.");
    }

    const data = await response.json();
    state.parkingPlaces = data.results;
  } catch (error) {
    state.error = "Start the FastAPI backend, then try the search again.";
    state.parkingPlaces = [];
  } finally {
    state.isLoading = false;
  }
}

async function savePriceReport(placeId, report) {
  const response = await fetch(`${API_BASE_URL}/api/parking/${placeId}/prices`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(report)
  });

  if (!response.ok) {
    throw new Error("The price report could not be saved.");
  }
}
