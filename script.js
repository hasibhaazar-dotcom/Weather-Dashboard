const loader = document.getElementById("loader");
const currentWeather = document.getElementById("currentWeather");
const forecastGrid = document.getElementById("forecastGrid");
const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const canvas = document.getElementById("tempChart");
const ctx = canvas.getContext("2d");

const weatherIcons = {
    0: "☀",
    1: "🌤",
    2: "⛅",
    3: "☁",
    45: "🌫",
    61: "🌧",
    63: "🌦",
    65: "🌧",
    71: "❄",
    95: "⛈"
};

function showLoader(show) {
    loader.style.display = show ? "block" : "none";
}

function getWeatherIcon(code) {
    return weatherIcons[code] || "☁";
}

async function getCoordinates(city) {
    const res = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${city}`
    );
    const data = await res.json();
    return data.results[0];
}

async function fetchWeather(lat, lon, cityName = "Your Location") {
    showLoader(true);

    const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&hourly=temperature_2m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=7`;

    const res = await fetch(url);
    const data = await res.json();

    showLoader(false);

    renderCurrentWeather(data, cityName);
    renderChart(data.hourly.temperature_2m);
    renderForecast(data.daily);
}

function renderCurrentWeather(data, cityName) {
    const current = data.current;

    currentWeather.innerHTML = `
        <div class="weather-main">
            <div class="weather-icon">${getWeatherIcon(current.weather_code)}</div>
            <div>
                <h1>${cityName}</h1>
                <p>${current.temperature_2m}°C</p>
            </div>
        </div>

        <div class="weather-details">
            <div class="card">
                <h2>${current.temperature_2m}</h2>
                <p>Temp</p>
            </div>

            <div class="card">
                <h2>${current.wind_speed_10m}</h2>
                <p>Wind</p>
            </div>

            <div class="card">
                <h2>${current.relative_humidity_2m}</h2>
                <p>Humidity</p>
            </div>
        </div>
    `;
}

function renderForecast(daily) {
    forecastGrid.innerHTML = "";

    daily.time.forEach((day, index) => {
        const card = document.createElement("div");
        card.className = "forecast-card";

        card.innerHTML = `
            <h4>${new Date(day).toLocaleDateString("en-US", { weekday: "short" })}</h4>
            <div style="font-size:40px">${getWeatherIcon(daily.weather_code[index])}</div>
            <p>${daily.temperature_2m_max[index]}° / ${daily.temperature_2m_min[index]}°</p>
            <p>💧 ${daily.precipitation_probability_max[index]}%</p>
        `;

        forecastGrid.appendChild(card);
    });
}

function renderChart(temps) {
    canvas.width = canvas.offsetWidth;
    canvas.height = 300;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const next24 = temps.slice(0, 24);
    const maxTemp = Math.max(...next24);
    const minTemp = Math.min(...next24);

    const stepX = canvas.width / 23;

    ctx.beginPath();
    ctx.strokeStyle = "#4c8cff";
    ctx.lineWidth = 3;

    next24.forEach((temp, i) => {
        const x = i * stepX;
        const y =
            canvas.height -
            ((temp - minTemp) / (maxTemp - minTemp)) * 200 -
            50;

        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    });

    ctx.stroke();

    next24.forEach((temp, i) => {
        const x = i * stepX;
        const y =
            canvas.height -
            ((temp - minTemp) / (maxTemp - minTemp)) * 200 -
            50;

        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fillStyle = "#4c8cff";
        ctx.fill();
    });
}

function detectLocation() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            async position => {
                fetchWeather(
                    position.coords.latitude,
                    position.coords.longitude
                );
            },
            () => {
                searchCity("Mumbai");
            }
        );
    } else {
        searchCity("Mumbai");
    }
}

async function searchCity(city) {
    const location = await getCoordinates(city);
    fetchWeather(location.latitude, location.longitude, location.name);
}

searchBtn.addEventListener("click", () => {
    searchCity(cityInput.value);
});

let debounce;
cityInput.addEventListener("input", () => {
    clearTimeout(debounce);

    debounce = setTimeout(() => {
        if (cityInput.value.length > 2) {
            searchCity(cityInput.value);
        }
    }, 800);
});

window.addEventListener("resize", () => {
    detectLocation();
});

detectLocation();
