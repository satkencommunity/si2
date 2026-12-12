(function () {
    "use strict";

    /* ==========================================
       DEBUG
       Poné DEBUG = false cuando ya ande todo.
       Con DEBUG = true:
         - loguea los eventos del audio en la consola
         - al cargar la página corre un diagnóstico que revisa
           si existen todos los audios y portadas
         - podés correrlo a mano en la consola con:
           playerDebug.runDiagnostics()
    ========================================== */

    const DEBUG = true;

    const log = (...args) => {
        if (DEBUG) console.log("[player]", ...args);
    };
    const warn = (...args) => console.warn("[player]", ...args);


    /* ==========================================
       AVISOS EN PANTALLA (toast)
       Estilos inline para que funcione sin tocar el CSS.
    ========================================== */

    let statusTimer = null;

    function showStatus(message, isError = true) {
        let box = document.getElementById("player-status");

        if (!box) {
            box = document.createElement("div");
            box.id = "player-status";
            box.setAttribute("role", "status");

            Object.assign(box.style, {
                position: "fixed",
                top: "16px",
                left: "50%",
                transform: "translateX(-50%)",
                maxWidth: "90vw",
                padding: "10px 16px",
                borderRadius: "10px",
                font: "14px/1.4 system-ui, sans-serif",
                color: "#fff",
                zIndex: "99999",
                boxShadow: "0 4px 20px rgba(0,0,0,.5)",
                pointerEvents: "none"
            });

            document.body.appendChild(box);
        }

        box.style.background = isError ? "#b3261e" : "#1e7a3c";
        box.textContent = message;
        box.style.display = "block";

        clearTimeout(statusTimer);
        statusTimer = setTimeout(() => {
            box.style.display = "none";
        }, 7000);
    }


    /* ==========================================
       LOG DE ERRORES GLOBALES
       (con capture = true también agarra imágenes/audios que no cargan)
    ========================================== */

    window.addEventListener("error", (event) => {
        const target = event.target;

        if (target && target !== window && (target.src || target.href)) {
            warn("No cargó el recurso:", target.src || target.href);
        } else {
            warn("Error de JavaScript:", event.message, event.filename, event.lineno);
        }
    }, true);


    /* ==========================================
       ELEMENTOS DEL HTML
    ========================================== */

    const intro = document.getElementById("intro");
    const content = document.getElementById("content");
    const slides = document.querySelectorAll(".slide");

    const audio = document.getElementById("audio");

    const coverImage = document.getElementById("cover-image");
    const musicTitle = document.getElementById("music-title");
    const musicArtist = document.getElementById("music-artist");

    const playBtn = document.getElementById("play-btn");
    const playIcon = document.getElementById("play-icon");

    const prevBtn = document.getElementById("prev-btn");
    const nextBtn = document.getElementById("next-btn");

    const shuffleBtn = document.getElementById("shuffle-btn");
    const repeatBtn = document.getElementById("repeat-btn");
    const likeBtn = document.getElementById("like-btn");

    const progressBar = document.getElementById("progress-bar");
    const currentTimeText = document.getElementById("current-time");
    const durationText = document.getElementById("duration");

    const volumeBar = document.getElementById("volume-bar");
    const muteBtn = document.getElementById("mute-btn");
    const volumeIcon = document.getElementById("volume-icon");


    /* ==========================================
       INTRO ANIMADA
       CORREGIDO: además de la clase "hide", se anulan los clicks
       de la intro por JS, así no tapa el reproductor aunque el CSS
       no lo haga. Además hay un "seguro" por si el evento load
       tarda demasiado, y se puede saltar con un click.
    ========================================== */

    let introHidden = false;

    function hideIntro() {
        if (introHidden) return;
        introHidden = true;

        if (intro) {
            intro.classList.add("hide");
            intro.style.pointerEvents = "none";

            setTimeout(() => {
                intro.style.display = "none";
            }, 2000);
        }

        if (content) {
            content.style.opacity = "1";
        }

        document.body.style.overflow = "auto";

        log("Intro oculta");
    }

    window.addEventListener("load", () => {
        setTimeout(hideIntro, 5200);
    });

    // Seguro: pase lo que pase, a los 9 segundos la intro se va.
    setTimeout(hideIntro, 9000);

    // Click en la intro para saltarla.
    if (intro) {
        intro.addEventListener("click", hideIntro);
    }


    /* ==========================================
       SLIDESHOW
    ========================================== */

    let currentSlide = 0;

    if (slides.length > 1) {
        setInterval(() => {
            slides[currentSlide].classList.remove("active");

            currentSlide++;

            if (currentSlide >= slides.length) {
                currentSlide = 0;
            }

            slides[currentSlide].classList.add("active");
        }, 8000);
    }


    /* ==========================================
       PLAYLIST
       Las rutas parten desde la carpeta donde está index.html.
    ========================================== */

    const playlist = [
        {
            name: "READY FOR RUMBLES",
            artist: "PH0NK1DD",
            src: "src/audios/AudioTranscriberAI_READY FOR RUMBLES - PH0NK1DD Chase Theme Forsaken OST.mp3",
            cover: null
        },
        {
            name: "Algo que quemar",
            artist: "Perfecto Miserable",
            src: "src/audios/depresion sonora/AudioTranscriberAI_Perfecto Miserable - Algo que quemar.mp3",
            cover: "src/audios/perfecto miserable/6d250f2b2c1968c8e264863a3dd18e49.png"
        },
        {
            name: "Como Todo el Mundo",
            artist: "Depresión Sonora",
            src: "src/audios/depresion sonora/Depresión Sonora Como Todo el Mundo Letra.mp3",
            cover: "src/audios/depresion sonora/a9bc5ef25d3bf1cf6799f3b5d011c4b5.png"
        },
        {
            name: "Late Night Talking",
            artist: "Harry Styles",
            src: "src/audios/harry styles/vidssave.com Harry Styles - Late Night Talking (Official Video) 256KBPS.mp3",
            cover: "src/audios/harry styles/6182735ffa1964674c9e2c523067dd7a.png"
        },
        {
            name: "Madwoman",
            artist: "Laufey",
            src: "src/audios/laufey/AudioTranscriberAI_Laufey - Madwoman (Official Music Video).mp3",
            cover: "src/audios/laufey/a2060062597ef0db88cf9eee917f3352.png"
        },
        {
            name: "LEMON MELON COOKIE",
            artist: "Hatsune Miku",
            src: "src/audios/miku/AudioTranscriberAI_[MV] TAK - ‘LEMON MELON COOKIE’ feat. 初音ミク.mp3",
            cover: "src/audios/miku/4d7e13a5ddb2f75a054be098579f03de.png"
        },
        {
            name: "Song About Me",
            artist: "TV Girl",
            src: "src/audios/tv girl/AudioTranscriberAI_Tv Girl - Song About Me Español.mp3",
            cover: "src/audios/tv girl/02003edb1597de8369e0209cd6721628.png"
        }
    ];


    /* ==========================================
       CHEQUEO DE ELEMENTOS
       Si falta algún id en el HTML, avisa cuál en vez de romper todo
       con un "Cannot read properties of null".
    ========================================== */

    const requiredElements = {
        audio, coverImage, musicTitle, musicArtist,
        playBtn, playIcon, prevBtn, nextBtn,
        shuffleBtn, repeatBtn, likeBtn,
        progressBar, currentTimeText, durationText,
        volumeBar, muteBtn, volumeIcon
    };

    const missingElements = Object.entries(requiredElements)
        .filter(([, element]) => !element)
        .map(([name]) => name);

    if (missingElements.length > 0) {
        console.error(
            "[player] Faltan elementos en el HTML (revisá los id):",
            missingElements.join(", ")
        );
        showStatus("Faltan elementos en el HTML: " + missingElements.join(", "));
        return;
    }


    /* ==========================================
       ESTADOS
    ========================================== */

    let currentSong = 0;

    let isShuffle = false;
    let repeatMode = 0; // 0 = desactivado, 1 = repetir playlist, 2 = repetir canción

    let isSeeking = false;
    let previousVolume = 0.7;

    let candidates = [];
    let candidateIndex = 0;
    let autoplayOnLoad = false;


    /* ==========================================
       UTILIDADES
    ========================================== */

    function formatTime(seconds) {
        if (!Number.isFinite(seconds)) {
            return "0:00";
        }

        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = Math.floor(seconds % 60);

        return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
    }

    function setRangeProgress(element, percentage) {
        const value = Math.min(100, Math.max(0, percentage));

        element.style.background =
            `linear-gradient(to right, #1ed760 ${value}%, #535353 ${value}%)`;
    }

    function toUrl(path) {
        // new URL codifica espacios, tildes, comillas curvas, kanji, etc.
        return new URL(path, document.baseURI).href;
    }

    // Una misma tilde puede estar guardada de dos formas en el nombre del archivo
    // (NFC: "ó" en un solo carácter / NFD: "o" + tilde suelta).
    // Se prueban las dos para que no falle por eso.
    function buildCandidates(path) {
        const variants = [
            path,
            path.normalize("NFC"),
            path.normalize("NFD")
        ];

        return [...new Set(variants)].map(toUrl);
    }

    async function safePlay() {
        try {
            await audio.play();
        } catch (error) {
            // AbortError pasa cuando se carga otra canción justo antes de que arranque. Es normal.
            if (error.name === "AbortError") return;

            warn("play() falló:", error.name, error.message);

            if (error.name === "NotAllowedError") {
                showStatus("El navegador bloqueó la reproducción. Tocá el botón de play.");
            }
        }
    }


    /* ==========================================
       CARGAR CANCIÓN
    ========================================== */

    function loadSong(index, autoplay = false) {
        currentSong = (index + playlist.length) % playlist.length;

        const song = playlist[currentSong];

        autoplayOnLoad = autoplay;
        candidates = buildCandidates(song.src);
        candidateIndex = 0;

        log("Cargando:", song.name, "→", candidates[0]);

        audio.pause();
        audio.src = candidates[0];
        audio.load();

        musicTitle.textContent = song.name;
        musicArtist.textContent = song.artist;

        if (song.cover) {
            coverImage.src = toUrl(song.cover);
            coverImage.style.visibility = "visible";
            coverImage.alt = `Portada de ${song.artist}`;
        } else {
            coverImage.removeAttribute("src");
            coverImage.style.visibility = "hidden";
            coverImage.alt = "Sin portada disponible";
        }

        currentTimeText.textContent = "0:00";
        durationText.textContent = "0:00";

        progressBar.value = 0;
        setRangeProgress(progressBar, 0);

        likeBtn.classList.remove("active");

        if (autoplay) {
            safePlay();
        }
    }

    // Si la portada no carga, se oculta en vez de mostrar el ícono de imagen rota.
    coverImage.addEventListener("error", () => {
        if (!coverImage.getAttribute("src")) return;

        warn("No se pudo cargar la portada:", coverImage.src);
        coverImage.style.visibility = "hidden";
    });


    /* ==========================================
       ERRORES DEL AUDIO
       Si la ruta falla, prueba las variantes de normalización.
       Si fallan todas, avisa qué pasó.
    ========================================== */

    const audioErrorNames = {
        1: "carga abortada",
        2: "error de red",
        3: "error al decodificar el archivo",
        4: "archivo no encontrado o formato no soportado"
    };

    audio.addEventListener("error", () => {
        // Ignora el error "fantasma" que algunos navegadores tiran cuando no hay src.
        if (!audio.getAttribute("src")) return;

        const code = audio.error ? audio.error.code : 0;
        const reason = audioErrorNames[code] || "error desconocido";

        warn(`Error de audio (código ${code}: ${reason})`, audio.src);

        if (candidateIndex < candidates.length - 1) {
            candidateIndex++;

            log("Probando variante de la ruta:", candidates[candidateIndex]);

            audio.src = candidates[candidateIndex];
            audio.load();

            if (autoplayOnLoad) {
                safePlay();
            }

            return;
        }

        showStatus(`No se pudo cargar "${playlist[currentSong].name}": ${reason}. Mirá la consola (F12).`);
        updatePlayButton();
    });


    /* ==========================================
       LOG DE EVENTOS DEL AUDIO (solo con DEBUG)
    ========================================== */

    if (DEBUG) {
        [
            "loadstart", "loadedmetadata", "canplay", "playing",
            "pause", "waiting", "stalled", "ended"
        ].forEach((eventName) => {
            audio.addEventListener(eventName, () => {
                log(`evento: ${eventName}`, `t=${audio.currentTime.toFixed(1)}s`);
            });
        });
    }


    /* ==========================================
       PLAY / PAUSE
    ========================================== */

    function updatePlayButton() {
        if (audio.paused) {
            playIcon.innerHTML = '<path d="M7 4v16l13-8z"/>';

            playBtn.setAttribute("aria-label", "Reproducir");
            playBtn.title = "Reproducir";
        } else {
            playIcon.innerHTML =
                '<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>';

            playBtn.setAttribute("aria-label", "Pausar");
            playBtn.title = "Pausar";
        }
    }

    async function toggleMusic() {
        if (audio.paused) {
            autoplayOnLoad = true;
            await safePlay();
        } else {
            autoplayOnLoad = false;
            audio.pause();
        }
    }

    audio.addEventListener("play", updatePlayButton);
    audio.addEventListener("pause", updatePlayButton);


    /* ==========================================
       SIGUIENTE CANCIÓN
    ========================================== */

    function nextSong() {
        let nextIndex;

        if (isShuffle && playlist.length > 1) {
            do {
                nextIndex = Math.floor(Math.random() * playlist.length);
            } while (nextIndex === currentSong);
        } else {
            nextIndex = (currentSong + 1) % playlist.length;
        }

        loadSong(nextIndex, true);
    }


    /* ==========================================
       CANCIÓN ANTERIOR
    ========================================== */

    function previousSong() {
        if (audio.currentTime > 3) {
            audio.currentTime = 0;
            return;
        }

        loadSong(currentSong - 1, true);
    }


    /* ==========================================
       ALEATORIO
    ========================================== */

    shuffleBtn.addEventListener("click", () => {
        isShuffle = !isShuffle;

        shuffleBtn.classList.toggle("active", isShuffle);
    });


    /* ==========================================
       REPETICIÓN
    ========================================== */

    repeatBtn.addEventListener("click", () => {
        repeatMode++;

        if (repeatMode > 2) {
            repeatMode = 0;
        }

        repeatBtn.classList.toggle("active", repeatMode !== 0);

        if (repeatMode === 0) {
            repeatBtn.title = "Repetición desactivada";
        } else if (repeatMode === 1) {
            repeatBtn.title = "Repetir playlist";
        } else {
            repeatBtn.title = "Repetir canción";
        }
    });


    /* ==========================================
       FIN DE CANCIÓN
    ========================================== */

    audio.addEventListener("ended", () => {
        if (repeatMode === 2) {
            audio.currentTime = 0;
            safePlay();
            return;
        }

        if (isShuffle) {
            nextSong();
            return;
        }

        if (currentSong < playlist.length - 1) {
            nextSong();
        } else if (repeatMode === 1) {
            loadSong(0, true);
        } else {
            updatePlayButton();
        }
    });


    /* ==========================================
       PROGRESO DE LA CANCIÓN
    ========================================== */

    audio.addEventListener("loadedmetadata", () => {
        durationText.textContent = formatTime(audio.duration);
    });

    audio.addEventListener("timeupdate", () => {
        if (isSeeking) return;

        if (!Number.isFinite(audio.duration) || audio.duration === 0) {
            return;
        }

        const percentage =
            (audio.currentTime / audio.duration) * 100;

        progressBar.value = percentage;

        currentTimeText.textContent = formatTime(audio.currentTime);

        setRangeProgress(progressBar, percentage);
    });


    /* ==========================================
       MOVERSE EN LA CANCIÓN
    ========================================== */

    progressBar.addEventListener("input", () => {
        isSeeking = true;

        const percentage = Number(progressBar.value);

        const newTime = (percentage / 100) * audio.duration;

        currentTimeText.textContent = formatTime(newTime);

        setRangeProgress(progressBar, percentage);
    });

    progressBar.addEventListener("change", () => {
        if (Number.isFinite(audio.duration)) {
            const percentage = Number(progressBar.value);

            audio.currentTime =
                (percentage / 100) * audio.duration;
        }

        isSeeking = false;
    });


    /* ==========================================
       VOLUMEN
    ========================================== */

    function updateVolumeIcon() {
        if (audio.muted || audio.volume === 0) {
            volumeIcon.innerHTML = `
                <path d="M11 5 6 9H2v6h4l5 4V5Z"/>
                <path d="m16 9 5 6m0-6-5 6"/>
            `;
        } else if (audio.volume < 0.5) {
            volumeIcon.innerHTML = `
                <path d="M11 5 6 9H2v6h4l5 4V5Z"/>
                <path d="M15 9a5 5 0 0 1 0 6"/>
            `;
        } else {
            volumeIcon.innerHTML = `
                <path d="M11 5 6 9H2v6h4l5 4V5Z"/>
                <path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>
            `;
        }
    }

    // La barra se ve en 0 cuando está silenciado y vuelve a su valor al reactivar.
    function syncVolumeBar() {
        const visibleVolume = audio.muted ? 0 : audio.volume;

        volumeBar.value = visibleVolume;
        setRangeProgress(volumeBar, visibleVolume * 100);
    }

    audio.volume = 0.7;
    syncVolumeBar();

    volumeBar.addEventListener("input", () => {
        audio.volume = Number(volumeBar.value);
        audio.muted = false;

        if (audio.volume > 0) {
            previousVolume = audio.volume;
        }

        updateVolumeIcon();
        syncVolumeBar();
    });


    /* ==========================================
       SILENCIAR
    ========================================== */

    muteBtn.addEventListener("click", () => {
        if (audio.muted || audio.volume === 0) {
            audio.muted = false;

            if (audio.volume === 0) {
                audio.volume = previousVolume || 0.7;
            }
        } else {
            previousVolume = audio.volume;

            audio.muted = true;
        }

        updateVolumeIcon();
        syncVolumeBar();
    });


    /* ==========================================
       FAVORITOS
    ========================================== */

    likeBtn.addEventListener("click", () => {
        likeBtn.classList.toggle("active");
    });


    /* ==========================================
       EVENTOS DE LOS BOTONES
    ========================================== */

    playBtn.addEventListener("click", toggleMusic);

    nextBtn.addEventListener("click", nextSong);

    prevBtn.addEventListener("click", previousSong);


    /* ==========================================
       DIAGNÓSTICO
       Revisa todo lo que suele romper el reproductor y
       muestra una tabla en la consola.
    ========================================== */

    async function urlExists(url) {
        try {
            const response = await fetch(url, { method: "HEAD" });
            return response.ok;
        } catch (error) {
            return false;
        }
    }

    async function runDiagnostics() {
        console.group("[player] Diagnóstico");

        console.log("Protocolo:", location.protocol);

        if (location.protocol === "file:") {
            warn(
                "Estás abriendo la página con file://. " +
                "Levantá un servidor local con: python -m http.server 8000 " +
                "y entrá a http://localhost:8000"
            );

            showStatus(
                "Estás usando file://. Abrilo con: python -m http.server 8000 (http://localhost:8000)"
            );

            console.groupEnd();
            return [];
        }

        console.log("Soporte mp3 del navegador:", audio.canPlayType("audio/mpeg") || "NO");

        const rows = [];
        let problems = 0;

        for (const song of playlist) {
            const row = {
                cancion: song.name,
                audio: "NO ENCONTRADO",
                variante: "-",
                portada: song.cover ? "NO ENCONTRADA" : "(sin portada)"
            };

            const audioCandidates = buildCandidates(song.src);

            for (let i = 0; i < audioCandidates.length; i++) {
                if (await urlExists(audioCandidates[i])) {
                    row.audio = "OK";
                    row.variante = i === 0 ? "original" : "normalizada";
                    break;
                }
            }

            if (song.cover && await urlExists(toUrl(song.cover))) {
                row.portada = "OK";
            }

            if (row.audio !== "OK" || row.portada === "NO ENCONTRADA") {
                problems++;
            }

            rows.push(row);
        }

        console.table(rows);

        const brokenSlides = [...document.querySelectorAll(".slide img")]
            .filter((img) => img.complete && img.naturalWidth === 0)
            .map((img) => img.getAttribute("src"));

        if (brokenSlides.length > 0) {
            warn("Imágenes del slideshow que no cargan:", brokenSlides);
            problems += brokenSlides.length;
        } else {
            console.log("Slideshow: OK");
        }

        if (problems > 0) {
            showStatus(`Diagnóstico: ${problems} archivo(s) con problemas. Mirá la consola (F12).`);
        } else {
            console.log("Todo OK ✅");
        }

        console.groupEnd();
        return rows;
    }

    if (DEBUG) {
        window.addEventListener("load", () => {
            runDiagnostics();
        });
    }

    // Para usar desde la consola del navegador.
    window.playerDebug = {
        playlist,
        audio,
        loadSong,
        runDiagnostics
    };


    /* ==========================================
       INICIALIZACIÓN
    ========================================== */

    loadSong(0);

    updatePlayButton();

    updateVolumeIcon();

})();
