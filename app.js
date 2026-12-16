const STORAGE_KEY = "car_bike_pool_clean_state_v2";

// No hardcoded personal emails, phone numbers, or passwords in source code.
// Users register via Sign Up; the first user to claim the Web Administrator role becomes Admin.
const DEFAULT_TRIPS = [
  {
    id: "TRP-101",
    mainRider: "Rahul Sharma",
    vehicleType: "car",
    maxSeats: 3,
    vehicleModel: "Hyundai Creta • TS 09 FG 2219",
    start: "Ameerpet Metro Station",
    destination: "HITEC City",
    waypoints: ["Madhura Nagar", "Jubilee Hills Check Post", "Madhapur"],
    departure: "Today, 05:45 PM",
    pricingMode: "fixed",
    grossFare: 150,
    adminFeePercent: 10,
    ratePerKm: 10,
    distanceKm: 15,
    status: "open",
    archived: false,
    archivedAt: null,
    confirmedRiders: [
      { name: "Priya Nair", pickup: "Madhura Nagar" },
      { name: "Arjun Reddy", pickup: "Jubilee Hills Check Post" }
    ],
    proposals: [
      { name: "Sneha Rao", pickup: "Madhapur", status: "pending" }
    ],
    priorProposers: ["Priya Nair", "Arjun Reddy", "Sneha Rao"]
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
    adminFeePercent: 10,
    ratePerKm: 8,
    distanceKm: 18,
    status: "in_progress",
    archived: false,
    archivedAt: null,
    confirmedRiders: [
      { name: "Sneha Rao", pickup: "Biodiversity Junction" }
    ],
    proposals: [],
    priorProposers: ["Sneha Rao"]
  }
];

let users = [];
let trips = [];
let currentUser = null;
let selectedTripId = "TRP-101";
let activeFilter = "all";
let generatedOtp = null;
let otpTargetUser = null;

let intimations = [
  {
    text: "Welcome to Car & Bike Pool. Sign up or log in with your registered Mobile OTP, Email, or Gmail.",
    type: "info",
    time: "System Ready"
  }
];

// ==================== STATE PERSISTENCE ====================
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      users = Array.isArray(parsed.users) ? parsed.users : [];
      trips = Array.isArray(parsed.trips) ? parsed.trips : structuredClone(DEFAULT_TRIPS);
      return;
    }
  } catch (err) {
    console.warn("Resetting local state:", err);
  }
  users = [];
  trips = structuredClone(DEFAULT_TRIPS);
  saveState();
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ users, trips }));
}

function hasAnyAdmin() {
  return users.some((u) => Boolean(u.isAdmin));
}

function isUserAdmin(user) {
  return Boolean(user && user.isAdmin);
}

// ==================== INITIALIZATION & AUTH EVENTS ====================
function init() {
  loadState();
  bindAuthEvents();
  bindCreateFormEvents();
  bindFilterTabs();
  bindAdminEvents();
  refreshAuthViewState();
  updatePricingPreview();
}

function refreshAuthViewState() {
  const adminExists = hasAnyAdmin();
  const claimGroup = document.getElementById("claimAdminGroup");
  const claimCheckbox = document.getElementById("claimAdminCheckbox");
  const setupBanner = document.getElementById("adminSetupBanner");

  if (!adminExists) {
    claimGroup.classList.remove("hidden");
    claimCheckbox.checked = true;
    setupBanner.innerHTML = `
      <strong>First-Time Setup Notice:</strong> No Web Administrator is configured yet.
      Switch to <strong>New Member Sign Up</strong> to register your email/mobile and claim the Web Administrator role.
    `;
  } else {
    claimGroup.classList.add("hidden");
    claimCheckbox.checked = false;
    setupBanner.innerHTML = `
      <strong>Verified Access Only:</strong> Log in using your registered Mobile OTP, Email &amp; Password, or Gmail account, or create a new member account in <strong>New Member Sign Up</strong>.
    `;
  }

  renderGmailAccounts();
}

function bindAuthEvents() {
  const tabLogin = document.getElementById("tabShowLogin");
  const tabSignup = document.getElementById("tabShowSignup");
  const loginPanel = document.getElementById("loginPanel");
  const signupPanel = document.getElementById("signupPanel");

  tabLogin.addEventListener("click", () => {
    tabLogin.classList.add("active");
    tabSignup.classList.remove("active");
    loginPanel.classList.remove("hidden");
    signupPanel.classList.add("hidden");
  });

  tabSignup.addEventListener("click", () => {
    tabSignup.classList.add("active");
    tabLogin.classList.remove("active");
    signupPanel.classList.remove("hidden");
    loginPanel.classList.add("hidden");
    refreshAuthViewState();
  });

  // Switch between Mobile OTP, Email/Password, and Gmail
  document.querySelectorAll(".method-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      document.querySelectorAll(".method-pill").forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      const method = pill.dataset.method;
      document.getElementById("otpLoginForm").classList.toggle("hidden", method !== "otp");
      document.getElementById("emailLoginForm").classList.toggle("hidden", method !== "email");
      document.getElementById("gmailLoginPanel").classList.toggle("hidden", method !== "gmail");
    });
  });

  // 1. Mobile OTP Send & Verify
  document.getElementById("sendOtpBtn").addEventListener("click", () => {
    const mobile = document.getElementById("otpMobileInput").value.trim();
    const matchedUser = users.find((u) => u.mobile === mobile);
    if (!matchedUser) {
      showToast("Mobile number not registered. Please Sign Up first.");
      return;
    }
    generatedOtp = String(Math.floor(100000 + Math.random() * 900000));
    otpTargetUser = matchedUser;
    document.getElementById("otpCodeGroup").classList.remove("hidden");
    document.getElementById("otpCodeInput").value = generatedOtp;
    document.getElementById("otpHintText").textContent = `Simulated SMS OTP sent to ${mobile}: ${generatedOtp}`;
    showToast(`OTP ${generatedOtp} sent to ${mobile}`);
  });

  document.getElementById("otpLoginForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const mobile = document.getElementById("otpMobileInput").value.trim();
    const enteredOtp = document.getElementById("otpCodeInput").value.trim();
    const matchedUser = users.find((u) => u.mobile === mobile);

    if (!matchedUser) {
      showToast("Mobile number not found. Please Sign Up.");
      return;
    }
    if (!generatedOtp || enteredOtp !== generatedOtp || otpTargetUser?.id !== matchedUser.id) {
      showToast("Please click 'Send OTP' and enter the valid 6-digit OTP.");
      return;
    }
    completeLogin(matchedUser, "Mobile OTP");
  });

  // 2. Email & Password Login
  document.getElementById("emailLoginForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const email = document.getElementById("loginEmailInput").value.trim().toLowerCase();
    const password = document.getElementById("loginPasswordInput").value;
    const matchedUser = users.find(
      (u) => u.email.toLowerCase() === email && u.password === password
    );
    if (!matchedUser) {
      showToast("Invalid Email or Password. Sign up if you are a new member.");
      return;
    }
    completeLogin(matchedUser, "Email & Password");
  });

  // 3. Gmail Login
  document.getElementById("customGmailLoginBtn").addEventListener("click", () => {
    const email = document.getElementById("customGmailInput").value.trim().toLowerCase();
    if (!email.endsWith("@gmail.com")) {
      showToast("Please enter a valid @gmail.com address.");
      return;
    }
    const matchedUser = users.find((u) => u.email.toLowerCase() === email);
    if (!matchedUser) {
      showToast("Gmail address not registered. Please Sign Up first.");
      return;
    }
    completeLogin(matchedUser, "Gmail Sign-In");
  });

  // Sign Up New Member
  document.getElementById("signupForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("signupNameInput").value.trim();
    const email = document.getElementById("signupEmailInput").value.trim().toLowerCase();
    const mobile = document.getElementById("signupMobileInput").value.trim();
    const password = document.getElementById("signupPasswordInput").value;

    if (users.some((u) => u.email.toLowerCase() === email || u.mobile === mobile)) {
      showToast("An account with this Email or Mobile already exists. Please Login.");
      return;
    }

    const claimAdmin = !hasAnyAdmin() && document.getElementById("claimAdminCheckbox").checked;

    const newUser = {
      id: `USR-${String(users.length + 1).padStart(2, "0")}`,
      name,
      email,
      mobile,
      password,
      isAdmin: claimAdmin
    };

    users.push(newUser);
    saveState();
    refreshAuthViewState();

    const credsBox = document.getElementById("issuedCredentialsBox");
    credsBox.classList.remove("hidden");
    credsBox.innerHTML = `
      <strong>✓ Registration Successful! Your Login Credentials:</strong>
      <div>• <strong>Member ID:</strong> ${newUser.id} (${newUser.name})</div>
      <div>• <strong>Role:</strong> ${newUser.isAdmin ? "Web Administrator (All Rights)" : "Verified Member"}</div>
      <div>• <strong>Email / Gmail Login:</strong> ${newUser.email}</div>
      <div>• <strong>Mobile OTP Login:</strong> ${newUser.mobile}</div>
      <button type="button" class="btn btn-success btn-sm" id="proceedAfterSignupBtn">Continue to App Now</button>
    `;

    document.getElementById("proceedAfterSignupBtn").addEventListener("click", () => {
      completeLogin(newUser, "New Registration");
    });

    showToast(`Credentials generated for ${newUser.name}!`);
  });

  // Logout
  document.getElementById("logoutBtn").addEventListener("click", () => {
    currentUser = null;
    generatedOtp = null;
    document.getElementById("mainAppShell").classList.add("hidden");
    document.getElementById("authScreen").classList.remove("hidden");
    refreshAuthViewState();
    showToast("Logged out safely.");
  });
}

function renderGmailAccounts() {
  const list = document.getElementById("gmailAccountList");
  const gmailUsers = users.filter((u) => u.email.toLowerCase().endsWith("@gmail.com"));

  if (gmailUsers.length === 0) {
    list.innerHTML = `<p class="field-hint">No Gmail accounts registered on this browser yet. Register via New Member Sign Up to enable one-click Gmail login.</p>`;
    return;
  }

  list.innerHTML = gmailUsers
    .map(
      (u) => `
      <button type="button" class="gmail-account-btn" onclick="loginWithGmailId('${u.email}')">
        <div>
          <strong>${u.name}</strong>
          <div style="font-size:0.75rem;color:#94a3b8;">${u.email}</div>
        </div>
        <span class="role-pill ${isUserAdmin(u) ? "admin-pill" : ""}">
          ${isUserAdmin(u) ? "Web Admin" : "Member"} →
        </span>
      </button>
    `
    )
    .join("");
}

window.loginWithGmailId = function (email) {
  const user = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (user) {
    completeLogin(user, "Gmail Sign-In");
  }
};

function completeLogin(user, methodLabel) {
  currentUser = user;
  document.getElementById("authScreen").classList.add("hidden");
  document.getElementById("mainAppShell").classList.remove("hidden");

  const activeTrips = trips.filter((t) => !t.archived);
  if (activeTrips.length > 0 && !activeTrips.some((t) => t.id === selectedTripId)) {
    selectedTripId = activeTrips[0].id;
  }

  addIntimation(`${user.name} signed in via ${methodLabel}.`, "info");
  showToast(`Welcome, ${user.name}!`);
  renderAll();
}

// ==================== ADMIN CONSOLE LOGIC ====================
function bindAdminEvents() {
  document.querySelectorAll(".admin-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".admin-tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      const target = tab.dataset.adminTab;
      ["activeTripsAdmin", "archivedTripsAdmin", "membersAdmin"].forEach((paneId) => {
        document.getElementById(paneId).classList.toggle("hidden", paneId !== target);
      });
    });
  });

  document.getElementById("adminNewTripModalBtn").addEventListener("click", () => {
    openAdminEditor(null);
  });

  document.getElementById("closeAdminEditorBtn").addEventListener("click", () => {
    document.getElementById("adminEditorDrawer").classList.add("hidden");
  });

  document.getElementById("resetDemoDataBtn").addEventListener("click", () => {
    if (!isUserAdmin(currentUser)) return;
    trips = structuredClone(DEFAULT_TRIPS);
    selectedTripId = trips[0].id;
    saveState();
    addIntimation(`ADMIN (${currentUser.email}) reset sample trip and pricing records.`, "info");
    showToast("Sample trip data reset.");
    renderAll();
  });

  document.getElementById("adminTripEditForm").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!isUserAdmin(currentUser)) return;

    const existingId = document.getElementById("editTripIdHidden").value;
    const vType = document.getElementById("editVehicleTypeSelect").value;
    const maxSeats = vType === "car" ? 3 : 1;
    const waypoints = document
      .getElementById("editWaypointsInput")
      .value.split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      mainRider: document.getElementById("editMainRiderSelect").value,
      vehicleType: vType,
      maxSeats,
      vehicleModel: document.getElementById("editVehicleModelInput").value.trim(),
      start: document.getElementById("editStartInput").value.trim(),
      destination: document.getElementById("editDestInput").value.trim(),
      departure: document.getElementById("editDepartureInput").value.trim(),
      waypoints,
      grossFare: Math.max(0, parseFloat(document.getElementById("editGrossFareInput").value) || 0),
      adminFeePercent: Math.max(0, parseFloat(document.getElementById("editAdminPercentInput").value) || 0),
      status: document.getElementById("editStatusSelect").value
    };

    if (existingId) {
      const trip = trips.find((t) => t.id === existingId);
      if (trip) {
        Object.assign(trip, payload);
        if (trip.confirmedRiders.length > maxSeats) {
          trip.confirmedRiders = trip.confirmedRiders.slice(0, maxSeats);
        }
        addIntimation(
          `ADMIN UPDATE (${currentUser.email}): Modified ${trip.id} — Fare ₹${trip.grossFare}, Admin Fee ${trip.adminFeePercent}%, Status ${trip.status.toUpperCase()}.`,
          "info"
        );
        showToast(`Trip ${trip.id} updated by Admin.`);
      }
    } else {
      const newTrip = {
        id: `TRP-${101 + trips.length}`,
        ...payload,
        pricingMode: "fixed",
        ratePerKm: 10,
        distanceKm: 12,
        archived: false,
        archivedAt: null,
        confirmedRiders: [],
        proposals: [],
        priorProposers: []
      };
      trips.unshift(newTrip);
      selectedTripId = newTrip.id;
      addIntimation(`ADMIN CREATED (${currentUser.email}): Added trip ${newTrip.id}.`, "info");
      showToast(`Admin created trip ${newTrip.id}.`);
    }

    saveState();
    document.getElementById("adminEditorDrawer").classList.add("hidden");
    renderAll();
  });
}

window.openAdminEditor = function (tripId) {
  if (!isUserAdmin(currentUser)) return;
  const drawer = document.getElementById("adminEditorDrawer");
  drawer.classList.remove("hidden");

  const riderSelect = document.getElementById("editMainRiderSelect");
  const riderNames = new Set(users.map((u) => u.name));
  trips.forEach((t) => riderNames.add(t.mainRider));
  riderSelect.innerHTML = Array.from(riderNames)
    .map((name) => `<option value="${name}">${name}</option>`)
    .join("");

  if (tripId) {
    const t = trips.find((item) => item.id === tripId);
    if (!t) return;
    document.getElementById("adminEditorTitle").textContent = `Edit Trip & Pricing: ${t.id}`;
    document.getElementById("editTripIdHidden").value = t.id;
    riderSelect.value = t.mainRider;
    document.getElementById("editVehicleTypeSelect").value = t.vehicleType;
    document.getElementById("editVehicleModelInput").value = t.vehicleModel;
    document.getElementById("editStartInput").value = t.start;
    document.getElementById("editDestInput").value = t.destination;
    document.getElementById("editDepartureInput").value = t.departure;
    document.getElementById("editWaypointsInput").value = t.waypoints.join(", ");
    document.getElementById("editGrossFareInput").value = t.grossFare;
    document.getElementById("editAdminPercentInput").value = t.adminFeePercent ?? 10;
    document.getElementById("editStatusSelect").value = t.status;
  } else {
    document.getElementById("adminEditorTitle").textContent = "Admin Create New Trip Record";
    document.getElementById("editTripIdHidden").value = "";
    riderSelect.value = currentUser.name;
    document.getElementById("editVehicleTypeSelect").value = "car";
    document.getElementById("editVehicleModelInput").value = "Toyota Innova • TS 09Pool 01";
    document.getElementById("editStartInput").value = "Banjara Hills";
    document.getElementById("editDestInput").value = "RGIA Airport";
    document.getElementById("editDepartureInput").value = "Tomorrow, 08:00 AM";
    document.getElementById("editWaypointsInput").value = "Mehdipatnam, PVNR Expressway";
    document.getElementById("editGrossFareInput").value = 250;
    document.getElementById("editAdminPercentInput").value = 10;
    document.getElementById("editStatusSelect").value = "open";
  }
};

window.adminArchiveTrip = function (tripId) {
  if (!isUserAdmin(currentUser)) return;
  const trip = trips.find((t) => t.id === tripId);
  if (!trip) return;
  trip.archived = true;
  trip.archivedAt = new Date().toLocaleString();
  saveState();
  addIntimation(`ARCHIVED (${currentUser.email}): Trip ${trip.id} moved to Archived Trips Vault.`, "info");
  showToast(`Trip ${trip.id} archived.`);
  renderAll();
};

window.adminRestoreTrip = function (tripId) {
  if (!isUserAdmin(currentUser)) return;
  const trip = trips.find((t) => t.id === tripId);
  if (!trip) return;
  trip.archived = false;
  trip.archivedAt = null;
  saveState();
  addIntimation(`RESTORED (${currentUser.email}): Trip ${trip.id} restored to active trip board.`, "info");
  showToast(`Trip ${trip.id} restored.`);
  renderAll();
};

window.adminDeleteTrip = function (tripId) {
  if (!isUserAdmin(currentUser)) return;
  trips = trips.filter((t) => t.id !== tripId);
  saveState();
  addIntimation(`DELETED (${currentUser.email}): Trip ${tripId} permanently removed.`, "cancel");
  showToast(`Trip ${tripId} deleted.`);
  renderAll();
};

window.adminToggleRole = function (userId) {
  if (!isUserAdmin(currentUser)) return;
  const target = users.find((u) => u.id === userId);
  if (!target) return;
  if (target.id === currentUser.id) {
    showToast("You cannot remove your own active Web Administrator role.");
    return;
  }
  target.isAdmin = !target.isAdmin;
  saveState();
  showToast(`${target.name} is now ${target.isAdmin ? "a Web Administrator" : "a Regular Member"}.`);
  renderAll();
};

window.adminDeleteMember = function (userId) {
  if (!isUserAdmin(currentUser)) return;
  const target = users.find((u) => u.id === userId);
  if (!target || target.id === currentUser.id) {
    showToast("You cannot delete your own active session account.");
    return;
  }
  users = users.filter((u) => u.id !== userId);
  saveState();
  refreshAuthViewState();
  showToast(`Removed member ${target.name}.`);
  renderAll();
};

function renderAdminConsole() {
  const adminSection = document.getElementById("adminConsoleSection");
  if (!isUserAdmin(currentUser)) {
    adminSection.classList.add("hidden");
    return;
  }
  adminSection.classList.remove("hidden");
  document.getElementById("adminConsoleEyebrow").textContent =
    `WEB ADMINISTRATOR ALL-RIGHTS CONSOLE (${currentUser.email})`;

  const activeTrips = trips.filter((t) => !t.archived);
  const archivedTrips = trips.filter((t) => t.archived);

  document.getElementById("archiveCountBadge").textContent = archivedTrips.length;
  document.getElementById("memberCountBadge").textContent = users.length;

  document.getElementById("adminActiveTripsBody").innerHTML = activeTrips
    .map(
      (t) => `
      <tr>
        <td><strong>${t.id}</strong></td>
        <td>${t.mainRider}</td>
        <td>${t.vehicleType.toUpperCase()} (${t.confirmedRiders.length}/${t.maxSeats})</td>
        <td>${t.start} → ${t.destination}</td>
        <td>₹${t.grossFare.toFixed(2)}</td>
        <td>${t.adminFeePercent ?? 10}%</td>
        <td><span class="status-badge status-${t.status}">${t.status}</span></td>
        <td class="admin-actions-cell">
          <button type="button" class="btn btn-outline btn-sm" onclick="openAdminEditor('${t.id}')">Edit</button>
          <button type="button" class="btn btn-warning btn-sm" onclick="adminArchiveTrip('${t.id}')">Archive</button>
          <button type="button" class="btn btn-danger btn-sm" onclick="adminDeleteTrip('${t.id}')">Delete</button>
        </td>
      </tr>
    `
    )
    .join("");

  document.getElementById("adminArchivedTripsBody").innerHTML =
    archivedTrips.length === 0
      ? `<tr><td colspan="7" style="color:#94a3b8;">No archived trips in the vault.</td></tr>`
      : archivedTrips
          .map((t) => {
            const fee = ((t.grossFare * (t.adminFeePercent ?? 10)) / 100).toFixed(2);
            return `
            <tr>
              <td><strong>${t.id}</strong></td>
              <td>${t.mainRider}</td>
              <td>${t.vehicleType.toUpperCase()}</td>
              <td>${t.start} → ${t.destination}</td>
              <td>₹${t.grossFare.toFixed(2)} (Fee ₹${fee})</td>
              <td>${t.archivedAt || "—"}</td>
              <td class="admin-actions-cell">
                <button type="button" class="btn btn-success btn-sm" onclick="adminRestoreTrip('${t.id}')">Restore</button>
                <button type="button" class="btn btn-danger btn-sm" onclick="adminDeleteTrip('${t.id}')">Delete</button>
              </td>
            </tr>
          `;
          })
          .join("");

  document.getElementById("adminMembersBody").innerHTML = users
    .map(
      (u) => `
      <tr>
        <td><strong>${u.name}</strong></td>
        <td>${u.email}</td>
        <td>${u.mobile}</td>
        <td>${isUserAdmin(u) ? "Web Administrator" : "Verified Member"}</td>
        <td class="admin-actions-cell">
          ${
            u.id === currentUser.id
              ? `<span class="field-hint">Current Admin</span>`
              : `<button type="button" class="btn btn-outline btn-sm" onclick="adminToggleRole('${u.id}')">${
                  isUserAdmin(u) ? "Demote" : "Make Admin"
                }</button>
                 <button type="button" class="btn btn-danger btn-sm" onclick="adminDeleteMember('${u.id}')">Remove</button>`
          }
        </td>
      </tr>
    `
    )
    .join("");
}

// ==================== CREATE TRIP & PRICING LOGIC ====================
function bindCreateFormEvents() {
  const toggleBtn = document.getElementById("toggleCreateFormBtn");
  const form = document.getElementById("newTripForm");

  toggleBtn.addEventListener("click", () => {
    form.classList.toggle("collapsed");
    toggleBtn.textContent = form.classList.contains("collapsed") ? "Show Form" : "Hide Form";
  });

  document.querySelectorAll("[data-vehicle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-vehicle]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const vType = btn.dataset.vehicle;
      document.getElementById("tripVehicleType").value = vType;
      document.getElementById("tripVehicleModel").value =
        vType === "car"
          ? "Maruti Swift Dzire • TS 09 GH 3104"
          : "Royal Enfield Classic 350 • TS 09 EX 4821";
    });
  });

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
    if (!currentUser) return;

    const vehicleType = document.getElementById("tripVehicleType").value;
    const maxSeats = vehicleType === "car" ? 3 : 1;
    const grossFare = calculateGrossFare();
    const waypoints = document
      .getElementById("tripWaypointsInput")
      .value.split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const newTrip = {
      id: `TRP-${101 + trips.length}`,
      mainRider: currentUser.name,
      vehicleType,
      maxSeats,
      vehicleModel: document.getElementById("tripVehicleModel").value.trim(),
      start: document.getElementById("tripStartInput").value.trim(),
      destination: document.getElementById("tripDestInput").value.trim(),
      waypoints,
      departure: document.getElementById("tripDepartureInput").value.trim(),
      pricingMode: document.getElementById("pricingModeInput").value,
      grossFare,
      adminFeePercent: 10,
      ratePerKm: parseFloat(document.getElementById("perKmRateInput").value) || 0,
      distanceKm: parseFloat(document.getElementById("distanceKmInput").value) || 0,
      status: "open",
      archived: false,
      archivedAt: null,
      confirmedRiders: [],
      proposals: [],
      priorProposers: []
    };

    trips.unshift(newTrip);
    selectedTripId = newTrip.id;
    saveState();

    const adminFee = (grossFare * 0.1).toFixed(2);
    const netPayout = (grossFare * 0.9).toFixed(2);
    addIntimation(
      `New ${vehicleType.toUpperCase()} trip ${newTrip.id} published by ${currentUser.name} (${newTrip.start} → ${newTrip.destination}, Fare ₹${grossFare.toFixed(2)} | 10% Admin Fee ₹${adminFee} | Net ₹${netPayout}).`,
      "info"
    );
    showToast(`Trip ${newTrip.id} published!`);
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

// ==================== RENDERING & POOLING WORKFLOW ====================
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

function getSelectedTrip() {
  const activeTrips = trips.filter((t) => !t.archived);
  return activeTrips.find((t) => t.id === selectedTripId) || activeTrips[0];
}

function renderAll() {
  if (!currentUser) return;

  document.getElementById("loggedUserDisplayName").textContent = currentUser.name;
  document.getElementById("loggedUserEmailText").textContent = `${currentUser.email} • ${currentUser.mobile}`;
  document.getElementById("tripMainRiderDisplay").value = `${currentUser.name} (Self)`;

  const roleBadge = document.getElementById("activeRoleBadge");
  if (isUserAdmin(currentUser)) {
    roleBadge.textContent = "Web Administrator (All Rights)";
    roleBadge.classList.add("admin-pill");
  } else {
    roleBadge.textContent = "Verified Member";
    roleBadge.classList.remove("admin-pill");
  }

  renderAdminConsole();
  renderOnRoadBanner();
  renderAllTripsBoard();
  renderSelectedTripDetails();
  renderMemberActionPanel();
  renderProposalsPanel();
  renderIntimationFeed();
}

function renderOnRoadBanner() {
  const activeTrips = trips.filter((t) => !t.archived && t.status === "in_progress");
  const banner = document.getElementById("onRoadBanner");
  if (activeTrips.length === 0) {
    banner.innerHTML = `
      <div><strong>On the Road:</strong> No trips actively on the road right now.</div>
      <span class="trip-id-pill">${trips.filter((t) => !t.archived).length} Active Trips Listed</span>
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

  banner.innerHTML = `
    <div><span class="pulse-dot"></span><strong>ON THE ROAD (${activeTrips.length}):</strong> ${summary}</div>
    <span class="status-badge status-in_progress">LIVE TRACKING</span>
  `;
}

function renderAllTripsBoard() {
  const grid = document.getElementById("allTripsGrid");
  const visibleTrips = trips.filter((t) => {
    if (t.archived) return false;
    if (activeFilter === "all") return true;
    return t.status === activeFilter;
  });

  if (visibleTrips.length === 0) {
    grid.innerHTML = `<p class="helper-text">No active trips match this filter.</p>`;
    return;
  }

  grid.innerHTML = visibleTrips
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

      const pct = trip.adminFeePercent ?? 10;
      const adminFee = ((trip.grossFare * pct) / 100).toFixed(0);
      const netFare = (trip.grossFare - adminFee).toFixed(0);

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
            <div><strong>Fare:</strong> ₹${trip.grossFare} (${pct}% Admin: ₹${adminFee} • Net: ₹${netFare})</div>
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

  const pct = trip.adminFeePercent ?? 10;
  const adminFee = ((trip.grossFare * pct) / 100).toFixed(2);
  const netPayout = (trip.grossFare - parseFloat(adminFee)).toFixed(2);

  document.getElementById("detailMainRider").textContent = `${trip.mainRider} (${trip.vehicleModel})`;
  document.getElementById("detailDeparture").textContent = trip.departure;
  document.getElementById("detailFareInfo").textContent = `₹${trip.grossFare.toFixed(2)} (Admin -₹${adminFee} | Net ₹${netPayout})`;
  document.getElementById("detailOccupancy").textContent = `${occupied} / ${trip.maxSeats} Occupied (${isFull ? "Full" : `${remaining} Open`})`;

  const slotsGrid = document.getElementById("seatSlotsGrid");
  let slotsHtml = "";
  for (let i = 0; i < trip.maxSeats; i++) {
    const occupant = trip.confirmedRiders[i];
    const seatLabel = trip.vehicleType === "car" ? `Passenger Seat #${i + 1}` : "Pillion Seat #1";
    if (occupant) {
      const canCancel =
        (currentUser.name === trip.mainRider ||
          currentUser.name === occupant.name ||
          isUserAdmin(currentUser)) &&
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

  const controls = document.getElementById("riderLifecycleControls");
  if ((currentUser.name === trip.mainRider || isUserAdmin(currentUser)) && trip.status !== "completed") {
    controls.innerHTML = `
      ${
        trip.status !== "in_progress"
          ? `<button type="button" class="btn btn-warning btn-sm" onclick="updateTripLifecycle('in_progress')">Start Trip (Mark In Progress)</button>`
          : ""
      }
      <button type="button" class="btn btn-success btn-sm" onclick="updateTripLifecycle('completed')">Mark Trip Completed</button>
    `;
  } else {
    controls.innerHTML = `<span class="field-hint">Main Rider (${trip.mainRider}) or Web Admin controls trip status.</span>`;
  }
}

function renderMemberActionPanel() {
  const trip = getSelectedTrip();
  const body = document.getElementById("memberActionBody");
  if (!trip) return;

  const isMainRider = currentUser.name === trip.mainRider;
  const alreadyConfirmed = trip.confirmedRiders.some((r) => r.name === currentUser.name);
  const alreadyPending = trip.proposals.some((p) => p.name === currentUser.name && p.status === "pending");
  const isFull = trip.confirmedRiders.length >= trip.maxSeats || trip.status === "full";

  if (trip.status === "completed") {
    body.innerHTML = `<div class="info-notice">This trip is already <strong>COMPLETED</strong>.</div>`;
    return;
  }

  if (isMainRider) {
    body.innerHTML = `<div class="info-notice">You are the <strong>Main Rider</strong> for ${trip.id}. Review member seat requests below.</div>`;
    return;
  }

  if (alreadyConfirmed) {
    body.innerHTML = `
      <div class="info-notice">
        <strong>Your seat is CONFIRMED &amp; BLOCKED!</strong> Joining at <strong>${
          trip.confirmedRiders.find((r) => r.name === currentUser.name).pickup
        }</strong>.
        <div style="margin-top:10px;">
          <button type="button" class="btn btn-danger btn-sm" onclick="cancelConfirmedSeat('${currentUser.name}')">Cancel My Seat</button>
        </div>
      </div>
    `;
    return;
  }

  if (isFull) {
    body.innerHTML = `
      <div class="lock-notice">
        <strong>${trip.vehicleType === "car" ? "Car Full (3/3 Seats Occupied)" : "Seat Already Blocked"}:</strong>
        All seats on ${trip.id} are occupied. Further seat selection is blocked unless a passenger cancels.
      </div>
    `;
    return;
  }

  if (alreadyPending) {
    body.innerHTML = `<div class="info-notice">Your seat request for ${trip.id} is pending approval by ${trip.mainRider}.</div>`;
    return;
  }

  const stops = [trip.start, ...trip.waypoints];
  const wasPriorProposer = trip.priorProposers.includes(currentUser.name);

  body.innerHTML = `
    ${
      wasPriorProposer
        ? `<div class="info-notice" style="margin-bottom:10px;">Seat re-opened! As an earlier proposer, you have priority to opt in again.</div>`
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
    trip.proposals.push({ name: currentUser.name, pickup, status: "pending" });
    if (!trip.priorProposers.includes(currentUser.name)) {
      trip.priorProposers.push(currentUser.name);
    }
    saveState();
    addIntimation(
      `${currentUser.name} proposed interest for ${trip.id} joining at "${pickup}".`,
      "info"
    );
    showToast(`Seat proposal sent to ${trip.mainRider}!`);
    renderAll();
  });
}

function renderProposalsPanel() {
  const trip = getSelectedTrip();
  if (!trip) return;
  const list = document.getElementById("proposalsList");
  const pending = trip.proposals.filter((p) => p.status === "pending");
  document.getElementById("pendingCountPill").textContent = `${pending.length} Pending`;

  if (pending.length === 0) {
    list.innerHTML = `<p class="helper-text">No pending seat requests for ${trip.id}.</p>`;
    return;
  }

  const canApprove = currentUser.name === trip.mainRider || isUserAdmin(currentUser);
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
            canApprove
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
  if (currentUser.name !== trip.mainRider && !isUserAdmin(currentUser)) return;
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

  saveState();
  addIntimation(
    `APPROVED: ${currentUser.name} confirmed ${proposal.name} (Join: ${proposal.pickup}) on ${trip.id}. Occupancy: ${trip.confirmedRiders.length}/${trip.maxSeats}.${
      nowFull ? " ALL SEATS FULL — Further seat selection blocked." : ""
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
  saveState();

  const otherPriorProposers = trip.priorProposers.filter((n) => n !== removed.name);
  const notifyTarget =
    otherPriorProposers.length > 0
      ? `Priority alert shared with earlier proposers: ${otherPriorProposers.join(", ")}.`
      : "Seat is now open for all members.";

  addIntimation(
    `CANCELLATION (${trip.id}): ${removed.name}'s seat (Join: ${removed.pickup}) was cancelled. 1 seat re-opened (${trip.confirmedRiders.length}/${trip.maxSeats} occupied). ${notifyTarget}`,
    "cancel"
  );
  showToast(`Seat cancelled & re-opened!`);
  renderAll();
};

window.updateTripLifecycle = function (newStatus) {
  const trip = getSelectedTrip();
  if (currentUser.name !== trip.mainRider && !isUserAdmin(currentUser)) return;
  trip.status = newStatus;
  saveState();

  const label = newStatus === "in_progress" ? "IN PROGRESS (On the Road)" : "COMPLETED";
  addIntimation(`STATUS UPDATE (${trip.id}): ${currentUser.name} marked trip as ${label}.`, "info");
  showToast(`Trip ${trip.id} marked as ${label}`);
  renderAll();
};

function renderIntimationFeed() {
  document.getElementById("intimationFeed").innerHTML = intimations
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
  document.getElementById("toastContainer").appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

init();
