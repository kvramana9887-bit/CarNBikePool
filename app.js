const MEMBERS = [
  "Rahul Sharma",
  "Priya Nair",
  "Arjun Reddy",
  "Sneha Rao",
  "Vikram Malhotra",
  "Ananya Verma"
];

let loggedInUser = "Rahul Sharma";
let selectedTripId = "TRP-101";
let activeFilter = "all";

let trips = [
  {
    id: "TRP-101",
    mainRider: "Rahul Sharma",
    vehicleType: "car", // 'car' = 3 seats, 'bike' = 1 seat
    maxSeats: 3,
    vehicleModel: "Hyundai Creta • TS 09 FG 2219",
    start: "Ameerpet Metro Station",
    destination: "HITEC City",
    waypoints: ["Madhura Nagar", "Jubilee Hills Check Post", "Madhapur"],
    departure: "Today, 05:45 PM",
    pricingMode: "fixed",
    grossFare: 150,
    ratePerKm: 10,
    distanceKm: 15,
    status: "open", // 'open' | 'full' | 'in_progress' | 'completed'
    confirmedRiders: [
      { name: "Priya Nair", pickup: "Madhura Nagar" },
      { name: "Arjun Reddy", pickup: "Jubilee Hills Check Post" }
    ],
    proposals: [
      { name: "Sneha Rao", pickup: "Madhapur", status: "pending" },
      { name: "Vikram Malhotra", pickup: "Ameerpet Metro Station", status: "pending" }
    ],
    priorProposers: ["Priya Nair", "Arjun Reddy", "Sneha Rao", "Vikram Malhotra"]
  },
  {
    id: "TRP-102",
    mainRider: "Vikram Malhotra",
    vehicleType: "bike",
    maxSeats: 1,
    vehicleModel: "Yamaha FZ-S • TS 08 HM 9044",
    start: "Gachibowli Circle",
    destination: "Secunderabad Station",
    waypoints: ["Biodiversity Junction", "Punjagutta", "Begumpet"],
    departure: "Live Now",
    pricingMode: "per_km",
    grossFare: 144,
    ratePerKm: 8,
    distanceKm: 18,
    status: "in_progress",
    confirmedRiders: [
      { name: "Ananya Verma", pickup: "Biodiversity Junction" }
    ],
    proposals: [],
    priorProposers: ["Ananya Verma", "Rahul Sharma"]
  },
  {
    id: "TRP-103",
    mainRider: "Priya Nair",
    vehicleType: "car",
    maxSeats: 3,
    vehicleModel: "Maruti Baleno • TS 07 JK 5510",
    start: "Kondapur",
    destination: "Financial District",
    waypoints: ["Botanical Garden", "IIIT Junction"],
    departure: "Today, 06:15 PM",
    pricingMode: "fixed",
    grossFare: 110,
    ratePerKm: 11,
    distanceKm: 10,
    status: "full",
    confirmedRiders: [
      { name: "Rahul Sharma", pickup: "Kondapur" },
      { name: "Sneha Rao", pickup: "Botanical Garden" },
      { name: "Arjun Reddy", pickup: "IIIT Junction" }
    ],
    proposals: [],
    priorProposers: ["Rahul Sharma", "Sneha Rao", "Arjun Reddy"]
  },
  {
    id: "TRP-104",
    mainRider: "Arjun Reddy",
    vehicleType: "bike",
    maxSeats: 1,
    vehicleModel: "Honda CB350 • TS 09 AB 7312",
    start: "Kukatpally",
    destination: "Madhapur",
    waypoints: ["JNTU", "Hitech Metro"],
    departure: "Today, 09:30 AM",
    pricingMode: "fixed",
    grossFare: 80,
    ratePerKm: 8,
    distanceKm: 10,
    status: "completed",
    confirmedRiders: [
      { name: "Sneha Rao", pickup: "JNTU" }
    ],
    proposals: [],
    priorProposers: ["Sneha Rao"]
  }
];

let intimations = [
  {
    text: "TRP-102 (Vikram Malhotra • Bike) is currently IN PROGRESS with pillion Ananya Verma.",
    type: "info",
    time: "Just now"
  },
  {
    text: "TRP-103 (Priya Nair • Car) reached full capacity (3/3 seats occupied). Further seat selection blocked.",
    type: "full",
    time: "4 mins ago"
  },
  {
    text: "TRP-101 (Rahul Sharma • Car) has 1 seat remaining (2/3 occupied). Pending requests from Sneha Rao & Vikram Malhotra.",
    type: "info",
    time: "8 mins ago"
  }
];

// DOM References
const loggedInUserSelect = document.getElementById("loggedInUserSelect");
const activeRoleBadge = document.getElementById("activeRoleBadge");
const tripMainRiderDisplay = document.getElementById("tripMainRiderDisplay");
const onRoadBanner = document.getElementById("onRoadBanner");
const allTripsGrid = document.getElementById("allTripsGrid");
const intimationFeed = document.getElementById("intimationFeed");
const toastContainer = document.getElementById("toastContainer");

function init() {
  populateUserSelect();
  bindCreateFormEvents();
  bindFilterTabs();
  updatePricingPreview();
  renderAll();
}

function populateUserSelect() {
  loggedInUserSelect.innerHTML = MEMBERS.map(
    (name) => `<option value="${name}" ${name === loggedInUser ? "selected" : ""}>${name}</option>`
  ).join("");

  loggedInUserSelect.addEventListener("change", (e) => {
    loggedInUser = e.target.value;
    renderAll();
    showToast(`Switched logged-in profile to ${loggedInUser}`);
  });
}

function bindCreateFormEvents() {
  const toggleBtn = document.getElementById("toggleCreateFormBtn");
  const form = document.getElementById("newTripForm");

  toggleBtn.addEventListener("click", () => {
    form.classList.toggle("collapsed");
    toggleBtn.textContent = form.classList.contains("collapsed") ? "Show Form" : "Hide Form";
  });

  // Vehicle Type Toggle (Bike = 1 seat, Car = 3 seats)
  document.querySelectorAll("[data-vehicle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-vehicle]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const vType = btn.dataset.vehicle;
      document.getElementById("tripVehicleType").value = vType;
      const modelInput = document.getElementById("tripVehicleModel");
      modelInput.value =
        vType === "car"
          ? "Maruti Swift Dzire • TS 09 GH 3104"
          : "Royal Enfield Classic 350 • TS 09 EX 4821";
    });
  });

  // Pricing Mode Toggle (Fixed vs Per KM)
  document.querySelectorAll(".price-mode-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".price-mode-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const mode = btn.dataset.mode;
      document.getElementById("pricingModeInput").value = mode;
      document.getElementById("fixedAmountGroup").classList.toggle("hidden", mode !== "fixed");
      document.getElementById("perKmGroup").classList.toggle("hidden", mode !== "per_km");
      updatePricingPreview();
    });
  });

  ["fixedAmountInput", "perKmRateInput", "distanceKmInput"].forEach((id) => {
    document.getElementById(id).addEventListener("input", updatePricingPreview);
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const vehicleType = document.getElementById("tripVehicleType").value;
    const maxSeats = vehicleType === "car" ? 3 : 1;
    const pricingMode = document.getElementById("pricingModeInput").value;
    const grossFare = calculateGrossFare();

    const rawWaypoints = document.getElementById("tripWaypointsInput").value;
    const waypoints = rawWaypoints
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const newTrip = {
      id: `TRP-${101 + trips.length}`,
      mainRider: loggedInUser,
      vehicleType,
      maxSeats,
      vehicleModel: document.getElementById("tripVehicleModel").value.trim(),
      start: document.getElementById("tripStartInput").value.trim(),
      destination: document.getElementById("tripDestInput").value.trim(),
      waypoints,
      departure: document.getElementById("tripDepartureInput").value.trim(),
      pricingMode,
      grossFare,
      ratePerKm: parseFloat(document.getElementById("perKmRateInput").value) || 0,
      distanceKm: parseFloat(document.getElementById("distanceKmInput").value) || 0,
      status: "open",
      confirmedRiders: [],
      proposals: [],
      priorProposers: []
    };

    trips.unshift(newTrip);
    selectedTripId = newTrip.id;
    const adminFee = (grossFare * 0.1).toFixed(2);
    const netPayout = (grossFare * 0.9).toFixed(2);

    addIntimation(
      `New ${vehicleType.toUpperCase()} trip ${newTrip.id} published by ${loggedInUser} (${newTrip.start} → ${newTrip.destination}, ${maxSeats} seat${maxSeats > 1 ? "s" : ""} available, Fare ₹${grossFare.toFixed(2)} | 10% Admin Fee ₹${adminFee} | Net ₹${netPayout}).`,
      "info"
    );
    showToast(`Trip ${newTrip.id} published with ${loggedInUser} as Main Rider!`);
    renderAll();
  });
}

function calculateGrossFare() {
  const mode = document.getElementById("pricingModeInput").value;
  if (mode === "fixed") {
    return Math.max(0, parseFloat(document.getElementById("fixedAmountInput").value) || 0);
  }
  const rate = Math.max(0, parseFloat(document.getElementById("perKmRateInput").value) || 0);
  const km = Math.max(0, parseFloat(document.getElementById("distanceKmInput").value) || 0);
  return rate * km;
}

function updatePricingPreview() {
  const gross = calculateGrossFare();
  const adminFee = gross * 0.1;
  const net = gross - adminFee;

  document.getElementById("grossFareDisplay").textContent = `₹${gross.toFixed(2)}`;
  document.getElementById("adminDeductionDisplay").textContent = `- ₹${adminFee.toFixed(2)}`;
  document.getElementById("netPayoutDisplay").textContent = `₹${net.toFixed(2)}`;
}

function bindFilterTabs() {
  document.querySelectorAll(".filter-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".filter-tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      activeFilter = tab.dataset.filter;
      renderAllTripsBoard();
    });
  });
}

function renderAll() {
  const selectedTrip = getSelectedTrip();
  tripMainRiderDisplay.value = `${loggedInUser} (Self)`;

  const isSelectedMainRider = selectedTrip && selectedTrip.mainRider === loggedInUser;
  activeRoleBadge.textContent = isSelectedMainRider
    ? `Main Rider on ${selectedTrip.id}`
    : "Contact Member View";

  renderOnRoadBanner();
  renderAllTripsBoard();
  renderSelectedTripDetails();
  renderMemberActionPanel();
  renderProposalsPanel();
  renderIntimationFeed();
}

function getSelectedTrip() {
  return trips.find((t) => t.id === selectedTripId) || trips[0];
}

function renderOnRoadBanner() {
  const activeTrips = trips.filter((t) => t.status === "in_progress");
  if (activeTrips.length === 0) {
    onRoadBanner.innerHTML = `
      <div><strong>On the Road:</strong> No trips actively on the road right now. Ready for new departures.</div>
      <span class="trip-id-pill">${trips.length} Total Trips Listed</span>
    `;
    return;
  }

  const summary = activeTrips
    .map((t) => {
      const riders = t.confirmedRiders.map((r) => r.name).join(", ") || "No passengers";
      const icon = t.vehicleType === "car" ? "🚗" : "🏍️";
      return `${icon} <strong>${t.id}</strong> (${t.mainRider} + ${riders}: ${t.start} → ${t.destination})`;
    })
    .join(" &nbsp;|&nbsp; ");

  onRoadBanner.innerHTML = `
    <div><span class="pulse-dot"></span><strong>ON THE ROAD (${activeTrips.length}):</strong> ${summary}</div>
    <span class="status-badge status-in_progress">LIVE TRACKING</span>
  `;
}

function renderAllTripsBoard() {
  const filtered = trips.filter((t) => {
    if (activeFilter === "all") return true;
    return t.status === activeFilter;
  });

  if (filtered.length === 0) {
    allTripsGrid.innerHTML = `<p class="helper-text">No trips match this filter.</p>`;
    return;
  }

  allTripsGrid.innerHTML = filtered
    .map((trip) => {
      const occupied = trip.confirmedRiders.length;
      const isFull = occupied >= trip.maxSeats;
      const icon = trip.vehicleType === "car" ? "🚗 Car" : "🏍️ Bike";
      const passengerText =
        occupied > 0
          ? trip.confirmedRiders.map((r) => `${r.name} (${r.pickup})`).join(", ")
          : "None yet";

      const statusLabelMap = {
        open: `${trip.maxSeats - occupied} of ${trip.maxSeats} Seat(s) Open`,
        full: trip.vehicleType === "car" ? "CAR FULL (3/3)" : "SEAT BLOCKED (1/1)",
        in_progress: "IN PROGRESS",
        completed: "COMPLETED"
      };

      const adminFee = (trip.grossFare * 0.1).toFixed(0);
      const netFare = (trip.grossFare * 0.9).toFixed(0);

      return `
        <article class="trip-card ${trip.id === selectedTripId ? "selected" : ""}" onclick="selectTrip('${trip.id}')">
          <div class="trip-card-top">
            <div>
              <span class="trip-id-pill">${trip.id}</span>
              <span class="vehicle-pill">${icon} (${occupied}/${trip.maxSeats})</span>
            </div>
            <span class="status-badge status-${trip.status}">${statusLabelMap[trip.status]}</span>
          </div>
          <div class="trip-route-line">${trip.start} → ${trip.destination}</div>
          <div class="trip-meta-list">
            <div><strong>Main Rider:</strong> ${trip.mainRider}</div>
            <div><strong>Passengers:</strong> ${passengerText}</div>
            <div><strong>Fare:</strong> ₹${trip.grossFare} (10% Admin: ₹${adminFee} • Net: ₹${netFare})</div>
            <div><strong>Schedule:</strong> ${trip.departure} • ${isFull ? "Full" : "Accepting Requests"}</div>
          </div>
        </article>
      `;
    })
    .join("");
}

window.selectTrip = function (id) {
  selectedTripId = id;
  renderAll();
};

function renderSelectedTripDetails() {
  const trip = getSelectedTrip();
  if (!trip) return;

  const occupied = trip.confirmedRiders.length;
  const remaining = trip.maxSeats - occupied;
  const isFull = remaining <= 0;

  document.getElementById("selectedTripIdBadge").textContent = trip.id;
  document.getElementById("selectedVehiclePill").textContent =
    trip.vehicleType === "car"
      ? `🚗 Car • Main Rider + ${trip.maxSeats} Seats`
      : `🏍️ Bike • Main Rider + 1 Pillion Seat`;

  const badge = document.getElementById("selectedTripStatusBadge");
  badge.className = `status-badge status-${trip.status}`;
  badge.textContent =
    trip.status === "full"
      ? trip.vehicleType === "car"
        ? "CAR FULL (3/3 OCCUPIED)"
        : "SEAT BLOCKED (1/1)"
      : trip.status === "in_progress"
      ? "TRIP IN PROGRESS"
      : trip.status === "completed"
      ? "TRIP COMPLETED"
      : `${remaining} SEAT(S) AVAILABLE`;

  const adminFee = (trip.grossFare * 0.1).toFixed(2);
  const netPayout = (trip.grossFare * 0.9).toFixed(2);

  document.getElementById("detailMainRider").textContent = `${trip.mainRider} (${trip.vehicleModel})`;
  document.getElementById("detailDeparture").textContent = trip.departure;
  document.getElementById("detailFareInfo").textContent = `₹${trip.grossFare.toFixed(2)} (Admin -₹${adminFee} | Net ₹${netPayout})`;
  document.getElementById("detailOccupancy").textContent = `${occupied} / ${trip.maxSeats} Occupied (${isFull ? "Full" : `${remaining} Open`})`;

  // Render Individual Seat Slots
  const slotsGrid = document.getElementById("seatSlotsGrid");
  let slotsHtml = "";
  for (let i = 0; i < trip.maxSeats; i++) {
    const occupant = trip.confirmedRiders[i];
    const seatLabel = trip.vehicleType === "car" ? `Passenger Seat #${i + 1}` : "Pillion Seat #1";
    if (occupant) {
      const canCancel =
        (loggedInUser === trip.mainRider || loggedInUser === occupant.name) &&
        trip.status !== "completed";
      slotsHtml += `
        <div class="seat-slot-card occupied">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong>${seatLabel}</strong>
            <span class="status-badge status-full">BLOCKED</span>
          </div>
          <div>${occupant.name}</div>
          <small style="color:#cbd5e1;">Join: ${occupant.pickup}</small>
          ${
            canCancel
              ? `<button type="button" class="btn btn-danger btn-sm" onclick="cancelConfirmedSeat('${occupant.name}')">Cancel &amp; Re-open Seat</button>`
              : ""
          }
        </div>
      `;
    } else {
      slotsHtml += `
        <div class="seat-slot-card available">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong>${seatLabel}</strong>
            <span class="status-badge status-open">OPEN</span>
          </div>
          <div style="color:#94a3b8;font-size:0.84rem;">Available for contact member</div>
        </div>
      `;
    }
  }
  slotsGrid.innerHTML = slotsHtml;

  // Render Route Stops
  const allStops = [trip.start, ...trip.waypoints, trip.destination];
  document.getElementById("routeStopsList").innerHTML = allStops
    .map((stop, idx) => {
      const tag = idx === 0 ? "Start" : idx === allStops.length - 1 ? "Destination" : `Stop ${idx}`;
      const joiners = trip.confirmedRiders.filter((r) => r.pickup === stop);
      const joinerBadges = joiners
        .map((j) => `<span class="joiner-chip">✓ ${j.name} joins here</span>`)
        .join("");
      return `
        <li class="route-stop">
          <strong>${stop}</strong> <small style="color:#94a3b8;">(${tag})</small>
          ${joinerBadges ? `<div class="stop-joiners">${joinerBadges}</div>` : ""}
        </li>
      `;
    })
    .join("");

  // Main Rider Lifecycle Buttons
  const controls = document.getElementById("riderLifecycleControls");
  if (loggedInUser === trip.mainRider && trip.status !== "completed") {
    controls.innerHTML = `
      ${
        trip.status !== "in_progress"
          ? `<button type="button" class="btn btn-warning btn-sm" onclick="updateTripLifecycle('in_progress')">Start Trip (Mark In Progress)</button>`
          : ""
      }
      <button type="button" class="btn btn-success btn-sm" onclick="updateTripLifecycle('completed')">Mark Trip Completed</button>
    `;
  } else {
    controls.innerHTML = `<span class="field-hint">Only Main Rider (${trip.mainRider}) can start or complete this trip.</span>`;
  }
}

function renderMemberActionPanel() {
  const trip = getSelectedTrip();
  const body = document.getElementById("memberActionBody");
  if (!trip) return;

  const isMainRider = loggedInUser === trip.mainRider;
  const alreadyConfirmed = trip.confirmedRiders.some((r) => r.name === loggedInUser);
  const alreadyPending = trip.proposals.some((p) => p.name === loggedInUser && p.status === "pending");
  const isFull = trip.confirmedRiders.length >= trip.maxSeats || trip.status === "full";

  if (trip.status === "completed") {
    body.innerHTML = `<div class="info-notice">This trip is already <strong>COMPLETED</strong>.</div>`;
    return;
  }

  if (isMainRider) {
    body.innerHTML = `<div class="info-notice">You are the <strong>Main Rider</strong> for ${trip.id}. Review member seat requests in the queue below or create another trip above.</div>`;
    return;
  }

  if (alreadyConfirmed) {
    body.innerHTML = `
      <div class="info-notice">
        <strong>Your seat is CONFIRMED &amp; BLOCKED!</strong> You are scheduled to join at <strong>${
          trip.confirmedRiders.find((r) => r.name === loggedInUser).pickup
        }</strong>.
        <div style="margin-top:10px;">
          <button type="button" class="btn btn-danger btn-sm" onclick="cancelConfirmedSeat('${loggedInUser}')">Cancel My Seat</button>
        </div>
      </div>
    `;
    return;
  }

  if (isFull) {
    body.innerHTML = `
      <div class="lock-notice">
        <strong>${trip.vehicleType === "car" ? "Car Full (3/3 Seats Occupied)" : "Seat Already Blocked"}:</strong>
        All seats on ${trip.id} are currently occupied. Further seat selection is disabled unless a passenger cancels.
      </div>
    `;
    return;
  }

  if (alreadyPending) {
    body.innerHTML = `
      <div class="info-notice">
        You have already proposed your interest for ${trip.id}. Awaiting Main Rider (${trip.mainRider}) approval.
      </div>
    `;
    return;
  }

  const stops = [trip.start, ...trip.waypoints];
  const wasPriorProposer = trip.priorProposers.includes(loggedInUser);

  body.innerHTML = `
    ${
      wasPriorProposer
        ? `<div class="info-notice" style="margin-bottom:10px;">Seat re-opened! As an earlier proposer, you have priority access to opt in again.</div>`
        : ""
    }
    <form id="proposeSeatForm" class="create-trip-form">
      <div class="form-group">
        <label for="pickupStopSelect">Select Place of Joining Along Route</label>
        <select id="pickupStopSelect">
          ${stops.map((s) => `<option value="${s}">${s}</option>`).join("")}
        </select>
      </div>
      <button type="submit" class="btn btn-primary">
        Propose Seat Interest (₹${trip.grossFare.toFixed(2)})
      </button>
    </form>
  `;

  document.getElementById("proposeSeatForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const pickup = document.getElementById("pickupStopSelect").value;
    trip.proposals.push({ name: loggedInUser, pickup, status: "pending" });
    if (!trip.priorProposers.includes(loggedInUser)) {
      trip.priorProposers.push(loggedInUser);
    }
    addIntimation(
      `${loggedInUser} proposed interest for ${trip.id} (${trip.vehicleType.toUpperCase()}) joining at "${pickup}".`,
      "info"
    );
    showToast(`Seat proposal sent to ${trip.mainRider}!`);
    renderAll();
  });
}

function renderProposalsPanel() {
  const trip = getSelectedTrip();
  const list = document.getElementById("proposalsList");
  const pending = trip.proposals.filter((p) => p.status === "pending");
  document.getElementById("pendingCountPill").textContent = `${pending.length} Pending`;

  if (pending.length === 0) {
    list.innerHTML = `<p class="helper-text">No pending seat requests for ${trip.id}.</p>`;
    return;
  }

  const isMainRider = loggedInUser === trip.mainRider;
  const isFull = trip.confirmedRiders.length >= trip.maxSeats;

  list.innerHTML = pending
    .map(
      (p) => `
      <div class="proposal-item">
        <div>
          <strong>${p.name}</strong>
          <div style="font-size:0.8rem;color:#cbd5e1;">Place of Joining: <strong>${p.pickup}</strong></div>
        </div>
        <div>
          ${
            isMainRider
              ? `<button type="button" class="btn btn-success btn-sm" ${isFull ? "disabled" : ""} onclick="approveProposal('${p.name}')">
                  ${isFull ? "Vehicle Full" : "Approve & Block Seat"}
                 </button>`
              : `<span class="field-hint">Awaiting ${trip.mainRider}</span>`
          }
        </div>
      </div>
    `
    )
    .join("");
}

window.approveProposal = function (memberName) {
  const trip = getSelectedTrip();
  if (loggedInUser !== trip.mainRider) return;
  if (trip.confirmedRiders.length >= trip.maxSeats) {
    showToast("All seats are already full!");
    return;
  }

  const proposal = trip.proposals.find((p) => p.name === memberName && p.status === "pending");
  if (!proposal) return;

  proposal.status = "approved";
  trip.confirmedRiders.push({ name: proposal.name, pickup: proposal.pickup });

  const nowFull = trip.confirmedRiders.length >= trip.maxSeats;
  if (nowFull && trip.status === "open") {
    trip.status = "full";
  }

  addIntimation(
    `APPROVED: ${trip.mainRider} confirmed ${proposal.name} (Join: ${proposal.pickup}) on ${trip.id}. Occupancy: ${trip.confirmedRiders.length}/${trip.maxSeats}.${
      nowFull ? " ALL SEATS FULL — Further seat selection is now blocked." : ""
    }`,
    nowFull ? "full" : "info"
  );
  showToast(`Seat blocked for ${proposal.name}!`);
  renderAll();
};

window.cancelConfirmedSeat = function (memberName) {
  const trip = getSelectedTrip();
  const idx = trip.confirmedRiders.findIndex((r) => r.name === memberName);
  if (idx === -1) return;

  const removed = trip.confirmedRiders.splice(idx, 1)[0];
  if (trip.status === "full") {
    trip.status = "open";
  }

  const otherPriorProposers = trip.priorProposers.filter((n) => n !== removed.name);
  const notifyTarget =
    otherPriorProposers.length > 0
      ? `Priority alert sent to earlier proposers: ${otherPriorProposers.join(", ")}.`
      : "Seat is now open for all contact members.";

  addIntimation(
    `CANCELLATION (${trip.id}): ${removed.name}'s seat (Join: ${removed.pickup}) was cancelled. 1 seat re-opened (${trip.confirmedRiders.length}/${trip.maxSeats} occupied). ${notifyTarget}`,
    "cancel"
  );
  showToast(`Seat cancelled & re-opened! Earlier proposers notified.`);
  renderAll();
};

window.updateTripLifecycle = function (newStatus) {
  const trip = getSelectedTrip();
  if (loggedInUser !== trip.mainRider) return;
  trip.status = newStatus;

  const label = newStatus === "in_progress" ? "IN PROGRESS (On the Road)" : "COMPLETED";
  addIntimation(
    `STATUS UPDATE (${trip.id}): Main Rider ${trip.mainRider} marked trip as ${label}.`,
    "info"
  );
  showToast(`Trip ${trip.id} marked as ${label}`);
  renderAll();
};

function renderIntimationFeed() {
  intimationFeed.innerHTML = intimations
    .map(
      (item) => `
      <li class="feed-item alert-${item.type}">
        <div>${item.text}</div>
        <span class="feed-time">${item.time}</span>
      </li>
    `
    )
    .join("");
}

function addIntimation(text, type = "info") {
  intimations.unshift({
    text,
    type,
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  });
}

function showToast(msg) {
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  toastContainer.appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

init();