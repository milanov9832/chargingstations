let chargers = [];
let userPosition = null;

const list = document.getElementById("list");
const input = document.getElementById("minPower");
const sortSelect = document.getElementById("sortBy");

function getDistance(lat1, lng1, lat2, lng2) {
    const toRad = (deg) => deg * Math.PI / 180;
    const a =
        Math.sin(toRad(lat2 - lat1) / 2) ** 2 +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
        Math.sin(toRad(lng2 - lng1) / 2) ** 2;
    return 2 * 6371 * Math.asin(Math.sqrt(a));
}

function addCell(row, value) {
    const cell = document.createElement("td");
    cell.textContent = value;
    row.appendChild(cell);
}

function showChargers() {
    const minPower = Number(input.value);
    list.innerHTML = "";

    for (const charger of chargers) {
        charger.distance = getDistance(userPosition.latitude, userPosition.longitude, charger.lat, charger.lng);
    }
    if (sortSelect.value === "name") {
        chargers.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortSelect.value === "power") {
        chargers.sort((a, b) => b.power - a.power);
    } else {
        chargers.sort((a, b) => a.distance - b.distance);
    }

    for (const charger of chargers) {
        if (charger.power < minPower) {
            continue;
        }

        const row = document.createElement("tr");
        const nameCell = document.createElement("td");
        const link = document.createElement("a");
        link.textContent = charger.name;
        link.href = `https://www.google.com/maps/dir/?api=1&destination=${charger.lat},${charger.lng}`;
        link.target = "_blank"; // open in a new tab
        nameCell.appendChild(link);
        row.appendChild(nameCell);
        addCell(row, charger.power || "unknown");
        addCell(row, charger.distance.toFixed(1));
        list.appendChild(row);
    }

    if (list.children.length === 0) {
        const row = document.createElement("tr");
        addCell(row, "No chargers found");
        row.firstChild.colSpan = 3;
        list.appendChild(row);
    }
}

async function loadChargers() {
    const url = `https://api.openchargemap.io/v3/poi/?output=json&latitude=${userPosition.latitude}&longitude=${userPosition.longitude}&distance=20&distanceunit=KM&maxresults=50&key=${OCM_KEY}`;

    const response = await fetch(url);
    const data = await response.json();

    chargers = [];

    for (const station of data) {
        let power = 0; // 0 means unknown
        for (const connection of station.Connections || []) {
            power = Math.max(power, connection.PowerKW || 0);
        }

        chargers.push({
            name: station.AddressInfo.Title,
            power: power,
            lat: station.AddressInfo.Latitude,
            lng: station.AddressInfo.Longitude,
        });
    }

    showChargers();
}

function onLocation(position) {
    userPosition = position.coords;
    loadChargers();
    console.log("Accurate to about", position.coords.accuracy, "metres");
}

function onLocationError(error) {
    console.log("Could not get location:", error.message);
}

input.addEventListener("input", () => {
    if (userPosition !== null) {
        showChargers();
    }
});

sortSelect.addEventListener("change", () => {
  if (userPosition !== null) {
    showChargers();
  }
});

navigator.geolocation.getCurrentPosition(onLocation, onLocationError, {
  enableHighAccuracy: true,
  timeout: 10000,
  maximumAge: 0,
});