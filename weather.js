
async function getWeather() {

  const cityInput = document.getElementById("cityInput");

  if (!cityInput) {
    console.error("ERROR: No element with id='cityInput' found in HTML.");
    return;
  }

  const city = cityInput.value.trim();

  if (!city) {
    alert("Please enter a city name.");
    return;
  }

  const loadingEl = document.getElementById("loading");
  const resultEl  = document.getElementById("result");
  const errorEl   = document.getElementById("error-msg");

  if (loadingEl) loadingEl.style.display = "block";
  if (resultEl)  resultEl.style.display  = "none";
  if (errorEl)   errorEl.style.display   = "none";

  try {

    const geoURL      = "https://geocoding-api.open-meteo.com/v1/search?name="
                        + encodeURIComponent(city)
                        + "&count=1&language=en&format=json";

    const geoResponse = await fetch(geoURL);

    if (!geoResponse.ok) {
      throw new Error("Geocoding API failed. Status: " + geoResponse.status);
    }

    const geoData = await geoResponse.json();

    console.log("API 1 — Geocoding result:", geoData); // debug

    if (!geoData.results || geoData.results.length === 0) {
      alert("City not found. Check spelling and try again.");
      return;
    }

    const latitude  = geoData.results[0].latitude;
    const longitude = geoData.results[0].longitude;
    const timezone  = geoData.results[0].timezone  || "auto";
    const cityName  = geoData.results[0].name       || city;
    const country   = geoData.results[0].country    || "";
    const region    = geoData.results[0].admin1      || "";

    const weatherURL = "https://api.open-meteo.com/v1/forecast"
                     + "?latitude="  + latitude
                     + "&longitude=" + longitude
                     + "&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,is_day"
                     + "&timezone="  + encodeURIComponent(timezone)
                     + "&wind_speed_unit=kmh";

    const weatherResponse = await fetch(weatherURL);

    if (!weatherResponse.ok) {
      throw new Error("Weather API failed. Status: " + weatherResponse.status);
    }

    const data = await weatherResponse.json();

    console.log("API 2 — Weather result:", data); // debug

    if (!data.current) {
      throw new Error("Weather data missing from API response.");
    }

    const cur = data.current;

    function weatherDesc(code) {
      var map = {
        0: "Clear sky",       1: "Mainly clear",     2: "Partly cloudy",  3: "Overcast",
        45: "Fog",            48: "Icy fog",
        51: "Light drizzle",  53: "Moderate drizzle", 55: "Heavy drizzle",
        61: "Slight rain",    63: "Moderate rain",    65: "Heavy rain",
        71: "Slight snow",    73: "Moderate snow",    75: "Heavy snow",    77: "Snow grains",
        80: "Rain showers",   81: "Moderate showers", 82: "Violent showers",
        85: "Snow showers",   86: "Heavy snow showers",
        95: "Thunderstorm",   96: "Thunderstorm + hail", 99: "Thunderstorm + hail"
      };
      return map[code] || "Unknown";
    }

    function weatherEmoji(code, isDay) {
      var map = {
        0: isDay ? "☀️" : "🌙",   1: isDay ? "🌤️" : "🌙",
        2: "⛅",  3: "☁️",
        45: "🌫️", 48: "🌫️",
        51: "🌦️", 53: "🌦️", 55: "🌧️",
        61: "🌧️", 63: "🌧️", 65: "🌧️",
        71: "🌨️", 73: "❄️",  75: "❄️", 77: "🌨️",
        80: "🌦️", 81: "🌧️", 82: "⛈️",
        85: "🌨️", 86: "❄️",
        95: "⛈️", 96: "⛈️", 99: "⛈️"
      };
      return map[code] || "🌡️";
    }

    function toCompass(deg) {
      var dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
      return dirs[Math.round(deg / 45) % 8];
    }

    function localTime(tz) {
      try {
        return new Date().toLocaleString("en-GB", {
          timeZone: tz,
          weekday: "short",
          hour: "2-digit",
          minute: "2-digit"
        });
      } catch (e) {
        return "";
      }
    }

    function set(id, value) {
      var el = document.getElementById(id);
      if (el) el.innerText = value;
    }

    function setHTML(id, value) {
      var el = document.getElementById(id);
      if (el) el.innerHTML = value;
    }

    set("city",       cityName);
    set("country",    [region, country].filter(Boolean).join(", "));
    set("local-time", localTime(timezone));
    set("desc",       weatherDesc(cur.weather_code));
    set("emoji",      weatherEmoji(cur.weather_code, cur.is_day));
    set("humidity",   cur.relative_humidity_2m + "%");
    set("wind",       cur.wind_speed_10m + " km/h");
    set("feels",      Math.round(cur.apparent_temperature) + "°C");
    set("winddir",    toCompass(cur.wind_direction_10m));
    set("precip",     cur.precipitation + " mm");
    set("clouds",     cur.cloud_cover + "%");

    setHTML("temp", Math.round(cur.temperature_2m) + "°C");

    if (resultEl) resultEl.style.display = "block";

  } catch (error) {
    alert("Something went wrong: " + error.message);
    console.error("Weather app error:", error);

    if (errorEl) {
      errorEl.innerText      = "⚠ " + error.message;
      errorEl.style.display  = "block";
    }

  } finally {
    if (loadingEl) loadingEl.style.display = "none";
  }

}

document.addEventListener("DOMContentLoaded", function () {
  var input = document.getElementById("cityInput");
  if (input) {
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter") getWeather();
    });
  }
});
