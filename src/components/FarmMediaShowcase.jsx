import { useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "../i18n/LanguageContext.jsx";

const clips = [
  {
    title: "A day in the paddy fields",
    description: "Farmers cultivating rice together in a bright green field.",
    source: "https://videos.pexels.com/video-files/5636708/5636708-hd_1920_1080_30fps.mp4",
    credit: "Suresh Boddu · Pexels",
    page: "https://www.pexels.com/video/farmers-harvesting-the-rice-field-5636708/"
  },
  {
    title: "Planting the next season",
    description: "Planting rice seedlings in a rural paddy field.",
    source: "https://videos.pexels.com/video-files/32312326/13780879_3840_2160_24fps.mp4",
    credit: "Riaz Uddin · Pexels",
    page: "https://www.pexels.com/video/traditional-rice-planting-in-rural-paddy-field-32312330/"
  },
  {
    title: "Harvest in the open fields",
    description: "Harvesting rice across a lush green landscape.",
    source: "https://videos.pexels.com/video-files/34523441/14627084_1920_1080_60fps.mp4",
    credit: "Thanh Uyen · Pexels",
    page: "https://www.pexels.com/video/tractor-harvesting-in-lush-rice-field-landscape-34523441/"
  },
  {
    title: "The craft of the harvest",
    description: "Hand-harvesting rice in a rural field.",
    source: "https://videos.pexels.com/video-files/34842121/14769591_1920_1080_30fps.mp4",
    credit: "Panya Niyomtham · Pexels",
    page: "https://www.pexels.com/video/rural-farmer-harvesting-rice-in-field-34842121/"
  },
  {
    title: "Traditional rice harvesting",
    description: "Threshing rice carefully beneath field shade.",
    source: "https://videos.pexels.com/video-files/34771598/14741946_1080_1920_30fps.mp4",
    credit: "Panya Niyomtham · Pexels",
    page: "https://www.pexels.com/video/farmer-harvesting-rice-in-rural-field-34771598/"
  }
];

function shuffled(items) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy;
}

export default function FarmMediaShowcase() {
  const { t } = useI18n();
  const [playlist, setPlaylist] = useState(() => shuffled(clips));
  const [active, setActive] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const videoRef = useRef(null);
  const audioRef = useRef(null);
  const currentClip = playlist[active];
  const countLabel = useMemo(
    () => `${String(active + 1).padStart(2, "0")} / ${String(playlist.length).padStart(2, "0")}`,
    [active, playlist.length]
  );

  function nextStory() {
    setVideoError(false);
    setVideoReady(false);
    if (active < playlist.length - 1) setActive((value) => value + 1);
    else {
      setPlaylist(shuffled(clips));
      setActive(0);
    }
  }

  function chooseStory(index) {
    setVideoError(false);
    setVideoReady(false);
    setActive(index);
  }

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !soundOn;
    if (isPaused) video.pause();
    else video.play().catch(() => setIsPaused(true));
  }, [active, soundOn, isPaused, playlist]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = 0.22;
    audio.loop = true;
    return () => audio.pause();
  }, []);

  function toggleSound() {
    const next = !soundOn;
    const audio = audioRef.current;
    const video = videoRef.current;
    if (next) {
      if (audio) audio.play().catch(() => {});
      if (video) {
        video.muted = false;
        video.volume = 0.72;
        video.play().catch(() => {});
      }
    } else {
      if (audio) audio.pause();
      if (video) video.muted = true;
    }
    setSoundOn(next);
  }

  function togglePlayback() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().then(() => setIsPaused(false)).catch(() => setIsPaused(true));
    } else {
      video.pause();
      setIsPaused(true);
    }
  }

  return (
    <section className="farm-film-section premium-film-section">
      <audio
        ref={audioRef}
        src="https://upload.wikimedia.org/wikipedia/commons/7/75/Birdsong_mild_sunny_day.ogg"
        preload="none"
        aria-label={t("home.mediaSoundOff")}
      />
      <div className="film-heading premium-film-heading">
        <div>
          <p className="film-kicker">{t("home.mediaKicker")}</p>
          <h2>{t("home.mediaTitle")}</h2>
          <p>{t("home.mediaSub")}</p>
        </div>
        <div className="film-actions premium-film-actions">
          <button className={`sound-toggle ${soundOn ? "is-on" : ""}`} onClick={toggleSound} aria-pressed={soundOn}>
            <span aria-hidden="true">{soundOn ? "♫" : "♪"}</span>{" "}
            {soundOn ? t("home.mediaSoundOn") : t("home.mediaSoundOff")}
          </button>
          <button className="rotation-toggle" onClick={togglePlayback}>
            {isPaused ? `▶ ${t("home.mediaPlay")}` : `Ⅱ ${t("home.mediaPause")}`}
          </button>
          <button className="rotation-toggle" onClick={nextStory}>
            {t("home.mediaNext")} ↗
          </button>
        </div>
      </div>

      <div className="film-layout premium-film-layout">
        <div className="film-screen premium-film-screen">
          {!videoError ? (
            <video
              key={currentClip.source}
              ref={videoRef}
              className="farm-video"
              src={currentClip.source}
              autoPlay
              muted={!soundOn}
              playsInline
              preload="metadata"
              poster="/khetora-farm-hero.webp"
              onCanPlay={() => {
                setVideoReady(true);
                if (!isPaused) videoRef.current?.play().catch(() => {});
              }}
              onEnded={nextStory}
              onError={() => setVideoError(true)}
            />
          ) : (
            <div className="film-fallback" style={{ backgroundImage: "url('/khetora-farm-hero.webp')" }}>
              <div>
                <strong>{t("home.mediaUnavailable")}</strong>
                <a href={currentClip.page} target="_blank" rel="noreferrer">{t("home.mediaSourceLink")} ↗</a>
              </div>
            </div>
          )}
          {!videoReady && !videoError && <div className="film-loading-label">{t("home.mediaPreparing")}</div>}
          <div className="film-live-label"><i /> {countLabel}</div>
          <div className="film-screen-controls">
            <button onClick={togglePlayback} aria-label={t("home.mediaPlay")}>{isPaused ? "▶" : "Ⅱ"}</button>
            <button onClick={toggleSound} aria-label={t("home.mediaSoundOff")}>{soundOn ? "♫" : "♪"}</button>
            <button onClick={nextStory} aria-label={t("home.mediaNext")}>↗</button>
          </div>
        </div>
        <div className="film-details premium-film-details">
          <p className="film-count">{countLabel}</p>
          <h3>{currentClip.title}</h3>
          <p>{currentClip.description}</p>
          <div className="film-progress"><span style={{ width: `${((active + 1) / playlist.length) * 100}%` }} /></div>
          <div className="film-nav">
            {playlist.map((clip, index) => (
              <button
                key={clip.source}
                className={active === index ? "active" : ""}
                onClick={() => chooseStory(index)}
                aria-label={`${index + 1}: ${clip.title}`}
              >
                <span>{String(index + 1).padStart(2, "0")}</span>
                <small>{clip.title}</small>
              </button>
            ))}
          </div>
          <a className="film-credit" href={currentClip.page} target="_blank" rel="noreferrer">
            {currentClip.credit} · {t("home.mediaSourceLink")} ↗
          </a>
        </div>
      </div>
      <p className="film-note premium-film-note">{t("home.mediaNote")}</p>
    </section>
  );
}
