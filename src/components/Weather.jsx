import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Cloud, Compass, Droplets, Navigation, Search, Sun, Wind } from "lucide-react";
import { getWeather, searchPlaces, syncNotifications } from "../api.js";
import { useI18n } from "../i18n/LanguageContext.jsx";

const weatherEmoji = (code) => {
  if (code === 0) return "☀️";
  if ([1, 2, 3].includes(code)) return "⛅";
  if ([45, 48].includes(code)) return "🌫️";
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "🌧️";
  if ([95, 96, 99].includes(code)) return "⛈️";
  return "🌤️";
};

function compassDirection(deg) {
  if (deg === undefined || deg === null || Number.isNaN(Number(deg))) return "";
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return dirs[Math.round(((Number(deg) % 360) / 45)) % 8];
}

export default function Weather() {
  const { t, locale } = useI18n();
  const [weather, setWeather] = useState(null);
  const [placeName, setPlaceName] = useState("");
  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem("khetoraWeatherPlace");
    if (saved) {
      try {
        const place = JSON.parse(saved);
        loadWeather(place.latitude, place.longitude, place.name, false);
      } catch {
        localStorage.removeItem("khetoraWeatherPlace");
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function weatherText(code) {
    const label = t(`weather.conditions.${code}`);
    if (!label || label.startsWith("weather.conditions.")) {
      return t("weather.conditions.unknown");
    }
    return label;
  }

  function dayName(date, index) {
    if (index === 0) return t("weather.today");
    return new Date(`${date}T12:00:00`).toLocaleDateString(locale, { weekday: "short" });
  }

  async function loadWeather(latitude, longitude, name, save = true) {
    setLoading(true);
    setError("");
    try {
      const result = await getWeather(latitude, longitude, name);
      setWeather(result);
      setPlaceName(name);
      if (save) {
        localStorage.setItem("khetoraWeatherPlace", JSON.stringify({ latitude, longitude, name }));
      }
      setPlaces([]);
      if (Array.isArray(result.advisories) && result.advisories.length) {
        syncNotifications(result.advisories).catch(() => {});
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSearch(event) {
    event.preventDefault();
    if (query.trim().length < 2) {
      setError(t("weather.enterTwoLetters"));
      return;
    }
    setSearching(true);
    setError("");
    try {
      const matches = await searchPlaces(query.trim());
      setPlaces(matches);
      if (!matches.length) setError(t("weather.noMatches"));
    } catch (err) {
      setError(err.message);
    } finally {
      setSearching(false);
    }
  }

  function detectLocation() {
    setError("");
    if (!navigator.geolocation) {
      setError(t("common.locationNotSupported"));
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) =>
        loadWeather(position.coords.latitude, position.coords.longitude, t("common.selectedLocation")),
      (geoError) => {
        setLoading(false);
        setError(geoError.code === 1 ? t("common.locationDenied") : t("common.locationUnavailable"));
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 300000 }
    );
  }

  const current = weather?.current;
  const daily = weather?.daily;
  const hourly = weather?.hourly;
  const soil = weather?.soilMoisture;
  const advisories = weather?.advisories || [];

  return (
    <div className="page-stack">
      <section className="page-intro">
        <div>
          <p className="section-kicker">{t("weather.kicker")}</p>
          <h1>{t("weather.title")}</h1>
          <p>{t("weather.subtitle")}</p>
        </div>
        <div className="weather-source-pill">{t("weather.sourcePill")}</div>
      </section>

      <section className="panel weather-search-panel">
        <div className="weather-search-copy">
          <h2>{t("weather.searchHeading")}</h2>
          <p>{t("weather.searchSub")}</p>
        </div>
        <div className="weather-actions">
          <form className="city-search" onSubmit={handleSearch}>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("weather.searchPlaceholder")}
              aria-label={t("weather.searchPlaceholder")}
            />
            <button className="btn btn-forest touch-btn" disabled={searching}>
              <Search size={15} aria-hidden="true" /> {searching ? t("common.searching") : t("common.search")}
            </button>
          </form>
          <button className="btn btn-clay touch-btn" onClick={detectLocation} disabled={loading}>
            <Navigation size={15} aria-hidden="true" /> {t("common.detectLocation")}
          </button>
        </div>

        {places.length > 0 && (
          <div className="place-results" role="listbox" aria-label={t("weather.searchHeading")}>
            {places.map((place) => (
              <button
                key={place.id}
                className="place-result"
                onClick={() =>
                  loadWeather(
                    place.latitude,
                    place.longitude,
                    [place.name, place.admin1, place.country].filter(Boolean).join(", ")
                  )
                }
              >
                <strong>{place.name}</strong>
                <span>{[place.admin1, place.country].filter(Boolean).join(", ")}</span>
              </button>
            ))}
          </div>
        )}
        {error && <p className="error-message" role="alert">{error}</p>}
      </section>

      {loading && <div className="panel loading-panel">{t("common.loading")}</div>}

      {!weather && !loading && (
        <section className="weather-empty panel">
          <div className="empty-sun"><Sun size={30} /></div>
          <h2>{t("weather.emptyTitle")}</h2>
          <p>{t("weather.emptyDesc")}</p>
        </section>
      )}

      {weather && current && daily && (
        <>
          <section className="weather-current panel">
            <div className="current-main">
              <div className="current-location">
                <span className="section-kicker">{t("weather.currentConditions")}</span>
                <h2>{placeName}</h2>
                <p>
                  {new Date(current.time).toLocaleString(locale, {
                    weekday: "long",
                    hour: "numeric",
                    minute: "2-digit"
                  })}
                </p>
              </div>
              <div className="current-temp">
                <span className="weather-big-icon">{weatherEmoji(current.weather_code)}</span>
                <strong>{Math.round(current.temperature_2m)}°C</strong>
                <span>{weatherText(current.weather_code)}</span>
              </div>
            </div>

            <div className="weather-metrics">
              <div>
                <span>{t("weather.feelsLike")}</span>
                <strong>{Math.round(current.apparent_temperature)}°C</strong>
              </div>
              <div>
                <span>{t("weather.humidity")}</span>
                <strong>{current.relative_humidity_2m}%</strong>
              </div>
              <div>
                <span><Wind size={12} aria-hidden="true" /> {t("weather.wind")}</span>
                <strong>
                  {Math.round(current.wind_speed_10m)} km/h {compassDirection(current.wind_direction_10m)}
                </strong>
              </div>
              <div>
                <span>{t("weather.rainNow")}</span>
                <strong>{Number(current.precipitation ?? 0).toFixed(1)} mm</strong>
              </div>
              <div>
                <span><Cloud size={12} aria-hidden="true" /> {t("weather.cloudCover")}</span>
                <strong>{current.cloud_cover ?? 0}%</strong>
              </div>
              <div>
                <span>{t("weather.past7dRain")}</span>
                <strong>{weather.past7Days?.rainfallMm ?? 0} mm</strong>
              </div>
              <div>
                <span>{t("weather.next48hRain")}</span>
                <strong>{weather.next48Hours?.rainfallMm ?? 0} mm</strong>
              </div>
              <div>
                <span>{t("weather.et0Today")}</span>
                <strong>{weather.et0DailyMm ?? "—"} mm</strong>
              </div>
            </div>
          </section>

          {soil && (
            <section className="panel module-card">
              <div className="panel-heading">
                <div>
                  <p className="section-kicker"><Droplets size={13} aria-hidden="true" /> {t("weather.modelledSoilBadge")}</p>
                  <h2>{t("weather.modelledSoilTitle")}</h2>
                </div>
                <span className="weather-source-pill">{soil.estimatedRelativeMoisturePct}%</span>
              </div>
              <div className="cv-bars-grid">
                <div><span>0–1 cm</span><strong>{soil.surface0to1cmVwc} m³/m³</strong></div>
                <div><span>1–3 cm</span><strong>{soil.layer1to3cmVwc} m³/m³</strong></div>
                <div><span>3–9 cm</span><strong>{soil.layer3to9cmVwc} m³/m³</strong></div>
                <div><span>9–27 cm</span><strong>{soil.root9to27cmVwc} m³/m³</strong></div>
              </div>
              <p className="helper-text">{t("weather.modelledSoilNote")}</p>
            </section>
          )}

          {advisories.length > 0 && (
            <section className="panel module-card">
              <div className="panel-heading">
                <div>
                  <p className="section-kicker">{t("weather.advisoriesDisclaimer")}</p>
                  <h2>{t("weather.advisoriesTitle")}</h2>
                </div>
              </div>
              <div className="advisories-grid">
                {advisories.map((adv, idx) => (
                  <article key={idx} className={`advisory-card adv-${adv.severity}`}>
                    <div className="advisory-head">
                      {adv.severity === "good" ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
                      <strong>{t(`weather.advisoryMessages.${adv.code}.title`)}</strong>
                      <span>{adv.metricValue}</span>
                    </div>
                    <p>{t(`weather.advisoryMessages.${adv.code}.action`)}</p>
                  </article>
                ))}
              </div>
            </section>
          )}

          {hourly?.time?.length > 0 && (
            <section className="panel module-card">
              <h2>{t("weather.hourlyTitle")}</h2>
              <div className="hourly-scroll-strip">
                {hourly.time.slice(0, 12).map((ts, idx) => (
                  <div className="hourly-chip" key={ts}>
                    <small>{new Date(ts).toLocaleTimeString(locale, { hour: "numeric" })}</small>
                    <span>{weatherEmoji(hourly.weather_code?.[idx])}</span>
                    <strong>{Math.round(hourly.temperature_2m?.[idx] ?? 0)}°</strong>
                    <small>{hourly.precipitation_probability?.[idx] ?? 0}%</small>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="panel forecast-panel">
            <div className="panel-heading">
              <div>
                <p className="section-kicker">{t("weather.forecastKicker")}</p>
                <h2>{t("weather.forecastTitle")}</h2>
              </div>
              <span className="forecast-location">
                <Compass size={12} aria-hidden="true" /> {weather.location.timezone}
              </span>
            </div>
            <div className="forecast-grid">
              {daily.time.map((date, index) => (
                <article className="forecast-card" key={date}>
                  <strong>{dayName(date, index)}</strong>
                  <span className="forecast-icon">{weatherEmoji(daily.weather_code[index])}</span>
                  <span className="forecast-condition">{weatherText(daily.weather_code[index])}</span>
                  <div className="forecast-temperatures">
                    <strong>{Math.round(daily.temperature_2m_max[index])}°</strong>
                    <span>{Math.round(daily.temperature_2m_min[index])}°</span>
                  </div>
                  <span className="forecast-detail">
                    {t("weather.rainChance")}: {daily.precipitation_probability_max?.[index] ?? "—"}%
                  </span>
                  <span className="forecast-detail">
                    {t("weather.rainSum")}: {Number(daily.precipitation_sum?.[index] ?? 0).toFixed(1)} mm
                  </span>
                </article>
              ))}
            </div>
          </section>

          <p className="weather-attribution">
            {t("weather.attribution")}{" "}
            <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">
              Open-Meteo
            </a>
          </p>
        </>
      )}
    </div>
  );
}
