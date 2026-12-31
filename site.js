const { esc, obterDataLocal, formatarData } = IBG;
IBG.configurarPix(document);

(() => {
    const home = document.getElementById("ibg-home-site");
    const porId = id => home.querySelector("#" + id);



        const marca = valor => String(valor ?? "").trim().toUpperCase();
        const publicadoNoSite = item => marca(item.site) === "SIM";

        function tratarUrl(valor) {
            const texto = String(valor ?? "").trim();
            if (!texto) return "";
            try {
                const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(texto) ? texto : "https://" + texto);
                return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
            } catch {
                return "";
            }
        }

        /* SLIDER API */
        (function(){

            const slidesWrap = porId("heroSlides");
            const dotsWrap = porId("heroDots");
            const loading = porId("heroLoading");

            if(!slidesWrap) return;

            IBG.carregar("slider", slidesData => {
                    const slides = (slidesData || [])
                        .filter(publicadoNoSite)
                        .filter(s => tratarUrl(s["url da imagem"]))
                        .sort((a,b) => Number(a.ordem || 9999) - Number(b.ordem || 9999));

                    if(!slides.length){
                        slidesWrap.closest(".hero-slider").hidden = true;
                        return;
                    }

                    slidesWrap.innerHTML = "";
                    slides.forEach((slide, index) => {
                        const link = tratarUrl(slide.link);
                        const a = document.createElement(link ? "a" : "div");
                        a.className = `hero-slide ${index === 0 ? "is-active" : ""}`;
                        if (link) a.href = link;
                        a.inert = index !== 0;
                        const img = document.createElement("img");
                        img.fetchPriority = index === 0 ? "high" : "low";
                        img.src = tratarUrl(slide["url da imagem"]);
                        img.alt = slide.nome || "Destaque";
                        a.appendChild(img);
                        slidesWrap.appendChild(a);
                    });

                    dotsWrap.innerHTML = slides.map((_, index) => `
                        <button class="hero-dot ${index === 0 ? "is-active" : ""}" type="button" aria-label="Ir para o destaque ${index + 1}"></button>
                    `).join("");
                    if(loading) loading.remove();

                    const renderedSlides = Array.from(slidesWrap.querySelectorAll(".hero-slide"));
                    const dots = Array.from(dotsWrap.querySelectorAll(".hero-dot"));
                    const prevButton = porId("heroPrev");
                    const nextButton = porId("heroNext");
                    let current = 0;
                    let animating = false;

                    function setActive(index, direction){
                        if(animating || index === current || index < 0 || index >= renderedSlides.length) return;
                        animating = true;
                        const previous = renderedSlides[current];
                        const next = renderedSlides[index];
                        previous.inert = true;
                        next.inert = false;
                        const sign = direction || (index > current ? 1 : -1);
                        next.classList.remove("is-active", "is-entering", "is-leaving");
                        next.style.transform = `translateX(${sign * 100}%)`;
                        next.style.visibility = "visible";
                        next.style.zIndex = "3";
                        void next.offsetWidth;
                        next.classList.add("is-entering");
                        next.style.transform = "translateX(0)";
                        previous.classList.remove("is-active", "is-entering");
                        previous.classList.add("is-leaving");
                        previous.style.transform = `translateX(${-sign * 100}%)`;
                        previous.style.zIndex = "2";
                        dots.forEach((dot, i) => dot.classList.toggle("is-active", i === index));
                        current = index;
                        window.setTimeout(() => {
                            previous.classList.remove("is-leaving");
                            previous.style.visibility = "hidden";
                            previous.style.transform = "";
                            previous.style.zIndex = "";
                            next.classList.remove("is-entering");
                            next.classList.add("is-active");
                            next.style.visibility = "";
                            next.style.transform = "";
                            next.style.zIndex = "";
                            animating = false;
                        }, 580);
                    }
                    dots.forEach((dot, index) => dot.addEventListener("click", () => setActive(index)));
                    if(prevButton) prevButton.addEventListener("click", () => setActive((current - 1 + renderedSlides.length) % renderedSlides.length, -1));
                    if(nextButton) nextButton.addEventListener("click", () => setActive((current + 1) % renderedSlides.length, 1));
                    if(renderedSlides.length > 1){
                        dotsWrap.hidden = false;
                        if(prevButton) prevButton.hidden = false;
                        if(nextButton) nextButton.hidden = false;
                        const slider = slidesWrap.closest(".hero-slider");
                        if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
                            setInterval(() => {
                                if (!document.hidden && !slider.matches(":hover, :focus-within")) {
                                    setActive((current + 1) % renderedSlides.length, 1);
                                }
                            }, 5000);
                        }
                    } else {
                        if(prevButton) prevButton.hidden = true;
                        if(nextButton) nextButton.hidden = true;
                    }

                }, () => { if(loading) loading.textContent = "Não foi possível carregar os destaques."; });
        })();

        /* BOTÕES DA HOME */
        (() => {

            const section = porId("inscricoes-site");
            const rail = porId("teste-links");
            const prev = porId("inscricoes-prev");
            const next = porId("inscricoes-next");
            const nav = prev.parentElement;

            function atualizarSetas() {
                const max = rail.scrollWidth - rail.clientWidth;
                nav.hidden = max <= 2;
                prev.disabled = rail.scrollLeft <= 2;
                next.disabled = rail.scrollLeft >= max - 2;
            }

            function mover(direcao) {
                const behavior = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
                rail.scrollBy({ left: direcao * rail.clientWidth, behavior });
            }

            prev.addEventListener("click", () => mover(-1));
            next.addEventListener("click", () => mover(1));
            rail.addEventListener("scroll", atualizarSetas, { passive: true });
            window.addEventListener("resize", atualizarSetas);

            IBG.carregar("inscricoes", links => {
                links.filter(publicadoNoSite)
                    .sort((a, b) => Number(a.ordem || 9999) - Number(b.ordem || 9999))
                    .forEach(link => {
                        const url = tratarUrl(link.url);
                        const nome = String(link.nome || "").trim();
                        if (!url || !nome) return;
                        const botao = document.createElement("a");
                        botao.className = "pill-button";
                        botao.href = url;
                        botao.target = "_blank";
                        botao.rel = "noopener noreferrer";

                        const icone = document.createElement("span");
                        icone.className = "pill-button-icon";
                        icone.setAttribute("aria-hidden", "true");
                        icone.textContent = String(link.icone || "").trim() || "↗";

                        const rotulo = document.createElement("span");
                        rotulo.textContent = nome;
                        const nome2 = String(link.nome2 || "").trim();
                        if (nome2) rotulo.append(document.createElement("br"), nome2);
                        botao.append(icone, rotulo);
                        rail.append(botao);
                    });
                section.hidden = !rail.childElementCount;
                atualizarSetas();
            }, () => { section.hidden = true; });
        })();

        /* EVENTOS API */
        (function(){

            const container = porId("eventos-container");
            const toggle = porId("eventos-toggle");
            if(!container) return;

            const LIMITE_EVENTOS = 8;
            let todosOsEventos = [];
            let expandido = false;

            function ehHoje(data){
                const partes = obterDataLocal(data);
                if(!partes) return false;
                const agora = new Intl.DateTimeFormat("pt-BR", {
                    timeZone: "America/Sao_Paulo", day: "numeric", month: "numeric", year: "numeric"
                }).format(new Date()).split("/").map(Number);
                return partes.dia === agora[0] && partes.mes === agora[1] && partes.ano === agora[2];
            }

            function renderizarEventos(){
                container.innerHTML = "";
                const eventosVisiveis = expandido
                    ? todosOsEventos
                    : todosOsEventos.filter((evento, indice) => indice < LIMITE_EVENTOS || evento.temInscricao);

                eventosVisiveis.forEach(evento => {
                    const article = document.createElement("article");
                    article.className = "eks-event" + (evento.hoje ? " eks-event--today" : "");
                    if(evento.hoje) article.setAttribute("aria-label", "Evento de hoje");
                    const btnHtml = evento.temInscricao
                        ? `<a class="eks-event-button"
                             href="${esc(evento.linkRaw)}"
                             target="_blank"
                             rel="noopener noreferrer">Inscreva-se</a>`
                        : "";
                    article.innerHTML = `
                        <div class="eks-event-info">
                            <div class="eks-event-date">
                                <div class="eks-event-date-line"><span class="eks-event-icon">📅</span><strong>${esc(evento.dataFormatada)}</strong></div>
                                <div class="eks-event-date-line"><span class="eks-event-icon">⏰</span><span>${esc(evento.hora)}</span></div>
                            </div>
                            <div class="eks-event-divider"></div>
                            <div class="eks-event-name">
                                <div class="eks-event-title-row">
                                    <span class="eks-event-title"></span>
                                    ${evento.explicacao ? '<button class="eks-event-expand" type="button" aria-expanded="false" aria-label="Mostrar explicação do evento">🔽</button>' : ''}
                                </div>
                                ${btnHtml ? "" + btnHtml : ""}
                                ${evento.explicacao ? '<div class="eks-event-description" hidden></div>' : ''}
                            </div>
                        </div>`;
                    const [titulo, ...linhasAdicionais] = evento.nome.split(/\r\n?|\n/);
                    const title = article.querySelector(".eks-event-title");
                    title.textContent = titulo.trim();
                    const complemento = linhasAdicionais.map(linha => linha.trim()).filter(Boolean).join("\n");
                    if (complemento) {
                        const nota = document.createElement("p");
                        nota.className = "eks-event-note";
                        nota.textContent = complemento;
                        title.closest(".eks-event-title-row").after(nota);
                    }
                    if(evento.explicacao){
                        const expandButton = article.querySelector(".eks-event-expand");
                        const description = article.querySelector(".eks-event-description");
                        description.textContent = evento.explicacao;
                        expandButton.addEventListener("click", () => {
                            const open = expandButton.getAttribute("aria-expanded") !== "true";
                            expandButton.setAttribute("aria-expanded", String(open));
                            expandButton.textContent = open ? "🔼" : "🔽";
                            expandButton.setAttribute("aria-label", open ? "Ocultar explicação do evento" : "Mostrar explicação do evento");
                            description.hidden = !open;
                        });
                    }
                    container.appendChild(article);
                });

                if(toggle){
                    const precisaControle = todosOsEventos.some((evento, indice) => indice >= LIMITE_EVENTOS && !evento.temInscricao);
                    toggle.hidden = !precisaControle;
                    toggle.setAttribute("aria-expanded", expandido ? "true" : "false");
                    const label = toggle.querySelector(".events-toggle-label");
                    const arrow = toggle.querySelector(".events-toggle-arrow");
                    if(label) label.textContent = expandido ? "Mostrar menos eventos" : "Ver todos os eventos";
                    if(arrow) arrow.textContent = expandido ? "🔼" : "🔽";
                }
            }

            if(toggle){
                toggle.addEventListener("click", () => {
                    expandido = !expandido;
                    renderizarEventos();
                });
            }

            IBG.carregar("eventos", eventos => {
                    const eventosSite = (eventos || []).filter(publicadoNoSite);
                    if(!eventosSite.length){
                        container.innerHTML = `<div class="eks-events-empty">Nenhum evento disponível no momento.</div>`;
                        if(toggle) toggle.hidden = true;
                        return;
                    }

                    todosOsEventos = eventosSite.map(evento => {
                        const linkRaw = tratarUrl(evento.link);
                        const botao = String(evento["botão"] || evento.botao || "").trim().toUpperCase();
                        const temInscricao = botao === "SIM" && linkRaw !== "";
                        return {
                            dataFormatada: formatarData(evento.data),
                            hora: String(evento.hora || "").trim(),
                            nome: String(evento.nome || "").trim(),
                            explicacao: String(evento.explicação || evento.explicacao || evento["texto explicativo"] || "").trim(),
                            linkRaw,
                            temInscricao,
                            hoje: ehHoje(evento.data)
                        };
                    });
                    renderizarEventos();
                }, () => {
                    container.innerHTML = `<div class="eks-events-error">Não foi possível carregar os próximos eventos.</div>`;
                    if(toggle) toggle.hidden = true;
                });
        })();

        /* YOUTUBE */


const MAX_VIDEOS = 10;

const ytSlider = porId("ytSlider");
const ytStatus = porId("ytStatus");
const ytPrev = home.querySelector(".yt-prev");
const ytNext = home.querySelector(".yt-next");


/* CARREGAR VÍDEOS */

function renderizarVideosYouTube(videos) {
  if (!Array.isArray(videos)) return;
  if (!videos.length) {
    if (ytSlider) ytSlider.innerHTML = "";
    if (ytStatus) ytStatus.textContent = "Nenhum vídeo encontrado.";
    return;
  }
  if (ytSlider) ytSlider.innerHTML = "";
  videos.slice(0, MAX_VIDEOS).forEach(video => {
    const videoId = video.id;
    if (!videoId) return;
    const card = document.createElement("a");
    card.className = "yt-card";
    const data = new Date(video.date);
    const dataFormatada = !isNaN(data.getTime()) ? data.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" }) : "";
    const img = document.createElement("img");
    img.className = "yt-thumb";
    img.src = String(video.thumb || "");
    img.alt = String(video.title || "Mensagem");
    img.loading = "lazy";
    card.appendChild(img);
    const play = document.createElement("div"); play.className = "yt-play"; play.innerHTML = "<span>▶</span>"; card.appendChild(play);
    const meta = document.createElement("div"); meta.className = "yt-meta";
    const title = document.createElement("h3"); title.className = "yt-name"; title.textContent = video.title || "Mensagem"; meta.appendChild(title);
    if (dataFormatada) { const date = document.createElement("p"); date.className = "yt-date"; date.textContent = dataFormatada; meta.appendChild(date); }
    card.appendChild(meta);
    card.href = "https://www.youtube.com/watch?v=" + encodeURIComponent(videoId);
    card.target = "_blank";
    card.rel = "noopener noreferrer";
    if (ytSlider) ytSlider.appendChild(card);
  });
  if (ytStatus) ytStatus.textContent = "";
}

function carregarVideosYouTube() {
  if (ytStatus && (!ytSlider || !ytSlider.children.length)) ytStatus.textContent = "Carregando vídeos...";
  IBG.carregar("youtube", renderizarVideosYouTube, () => {
    if (ytStatus && (!ytSlider || !ytSlider.children.length)) ytStatus.textContent = "Não foi possível carregar as mensagens.";
  });
}

/* BOTÕES DE NAVEGAÇÃO */

if (ytPrev && ytSlider) {

  ytPrev.addEventListener("click", () => {

    ytSlider.scrollBy({
      left: -300,
      behavior: "smooth"
    });

  });

}


if (ytNext && ytSlider) {

  ytNext.addEventListener("click", () => {

    ytSlider.scrollBy({
      left: 300,
      behavior: "smooth"
    });

  });

}


/* INICIA */

carregarVideosYouTube();
})();
