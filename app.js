const { esc, obterDataLocal, formatarData } = IBG;
IBG.configurarPix(document);

        // Pega o conteúdo da tag <title> e coloca no elemento com id="titulo-pagina"
        document.getElementById('titulo-pagina').textContent = document.title;


        function tratarUrl(url) {
            if (!String(url || "").trim()) return "";
            let limpa = String(url).trim().replace(/^(https?:\/\/)+/i, '');
            return "https://" + limpa;
        }



        // Função que configura a tag <a> para ter a propriedade correta segundo o SO
            function aplicarAtributosLink(elementoA, url) {
                const urlFinal = tratarUrl(url);

                if (!urlFinal) return;
                elementoA.href = urlFinal;
                elementoA.target = "_top";
                elementoA.rel = "noopener noreferrer";
            }

        // Configuração dos links estáticos
        aplicarAtributosLink(document.getElementById("btn-yt-channel"), "https://www.youtube.com/@IBGOFICIAL");

        /* SLIDER API */
        (function(){

            const slidesWrap = document.getElementById("heroSlides");
            const dotsWrap = document.getElementById("heroDots");
            const loading = document.getElementById("heroLoading");

            if(!slidesWrap) return;

            IBG.carregar("slider", slidesData => {
                    const slides = (slidesData || [])
                        .filter(s => String(s.app || "").trim().toUpperCase() === "SIM")
                        .filter(s => s["url da imagem"] && String(s["url da imagem"]).trim() !== "")
                        .sort((a,b) => Number(a.ordem || 9999) - Number(b.ordem || 9999));

                    if(!slides.length){
                        if(loading) loading.textContent = "Nenhum destaque disponível.";
                        return;
                    }

                    slidesWrap.innerHTML = "";
                    slides.forEach((slide, index) => {
                        const a = document.createElement("a");
                        a.className = `hero-slide ${index === 0 ? "is-active" : ""}`;
                        aplicarAtributosLink(a, slide.link);
                        const img = document.createElement("img");
                        img.fetchPriority = index === 0 ? "high" : "low";
                        img.src = String(slide["url da imagem"]).trim();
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
                    const prevButton = document.getElementById("heroPrev");
                    const nextButton = document.getElementById("heroNext");
                    let current = 0;
                    let animating = false;

                    function setActive(index, direction){
                        if(animating || index === current || index < 0 || index >= renderedSlides.length) return;
                        animating = true;
                        const previous = renderedSlides[current];
                        const next = renderedSlides[index];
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
                        if(prevButton) prevButton.hidden = false;
                        if(nextButton) nextButton.hidden = false;
                        setInterval(() => setActive((current + 1) % renderedSlides.length, 1), 5000);
                    } else {
                        if(prevButton) prevButton.hidden = true;
                        if(nextButton) nextButton.hidden = true;
                    }

                }, () => { if(loading) loading.textContent = "Não foi possível carregar os destaques."; });
        })();

        /* EVENTOS API */
        (function(){

            const container = document.getElementById("eventos-container");
            const toggle = document.getElementById("eventos-toggle");
            if(!container) return;

            const LIMITE_EVENTOS = 8;
            let todosOsEventos = [];
            let expandido = false;

            function ehHoje(data){
                const partes = obterDataLocal(data);
                if(!partes) return false;
                const agora = new Date();
                return partes.ano === agora.getFullYear() && partes.mes === agora.getMonth()+1 && partes.dia === agora.getDate();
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
                             href="${esc(tratarUrl(evento.linkRaw))}"
                             target="_top"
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
                    const precisaControle = todosOsEventos.length > LIMITE_EVENTOS;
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
                    const eventosSite = (eventos || []).filter(e => String(e.app || "").trim().toUpperCase() === "SIM");
                    if(!eventosSite.length){
                        container.innerHTML = `<div class="eks-events-empty">Nenhum evento disponível no momento.</div>`;
                        if(toggle) toggle.hidden = true;
                        return;
                    }

                    todosOsEventos = eventosSite.map(evento => {
                        const linkRaw = String(evento.link || "").trim();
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

        /* BOTÕES/INSCRIÇÕES API */
        (function(){

            const container = document.getElementById("teste-links");
            const prevButton = document.getElementById("inscricoes-prev");
            const nextButton = document.getElementById("inscricoes-next");
            if(!container) return;

            function atualizarSetas(){
                const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
                if(prevButton) prevButton.disabled = container.scrollLeft <= 2;
                if(nextButton) nextButton.disabled = maxScroll <= 2 || container.scrollLeft >= maxScroll - 2;
            }

            function passoInscricoes(){
                const primeiroBotao = container.querySelector(".pill-button");
                const larguraBotao = primeiroBotao ? primeiroBotao.getBoundingClientRect().width : 78;
                const estilos = window.getComputedStyle(container);
                const gap = parseFloat(estilos.columnGap || estilos.gap) || 10;
                return larguraBotao + gap;
            }

            function moverInscricoes(direcao){
                const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
                if (direcao > 0 && container.scrollLeft >= maxScroll - 8) {
                    container.scrollTo({ left: 0, behavior: "smooth" });
                    return;
                }
                if (direcao < 0 && container.scrollLeft <= 2) {
                    container.scrollTo({ left: maxScroll, behavior: "smooth" });
                    return;
                }
                container.scrollBy({ left: direcao * passoInscricoes(), behavior: "smooth" });
            }

            let pausaAutoScrollAte = 0;
            let autoScrollTimer = null;
            const pausarAutoScroll = (duracao = 6500) => { pausaAutoScrollAte = Date.now() + duracao; };
            const iniciarAutoScroll = () => {
                if (autoScrollTimer) clearInterval(autoScrollTimer);
                autoScrollTimer = setInterval(() => {
                    if (document.hidden || Date.now() < pausaAutoScrollAte || container.matches(":hover") || container.contains(document.activeElement)) return;
                    const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
                    if (maxScroll <= 4) return;
                    if (container.scrollLeft >= maxScroll - 10) {
                        container.scrollTo({ left: 0, behavior: "smooth" });
                    } else {
                        container.scrollBy({ left: passoInscricoes(), behavior: "smooth" });
                    }
                }, 3400);
            };

            if(prevButton) prevButton.addEventListener("click", () => { pausarAutoScroll(); moverInscricoes(-1); });
            if(nextButton) nextButton.addEventListener("click", () => { pausarAutoScroll(); moverInscricoes(1); });
            container.addEventListener("pointerdown", () => pausarAutoScroll(), { passive: true });
            container.addEventListener("focusin", () => pausarAutoScroll(9000));
            container.addEventListener("scroll", atualizarSetas, { passive: true });
            window.addEventListener("resize", atualizarSetas);

            function renderizarInscricoes(links) {
                    container.innerHTML = "";
                    (links || [])
                        .filter(link => String(link.app || "").trim().toUpperCase() === "SIM")
                        .sort((a,b) => Number(a.ordem || 9999) - Number(b.ordem || 9999))
                        .forEach(link => {
                            const a = document.createElement("a");
                            a.className = "pill-button";
                            aplicarAtributosLink(a, link.url);

                            const icone = document.createElement("span");
                            icone.className = "pill-button-icon";
                            icone.setAttribute("aria-hidden", "true");
                            icone.textContent = String(link.icone || "•").trim();
                            a.appendChild(icone);

                            const rotulo = document.createElement("span");
                            rotulo.className = "pill-button-label";
                            rotulo.textContent = String(link.nome || "").trim();
                            if(link.nome2 && String(link.nome2).trim() !== ""){
                                rotulo.appendChild(document.createElement("br"));
                                rotulo.appendChild(document.createTextNode(String(link.nome2).trim()));
                            }
                            a.appendChild(rotulo);
                            container.appendChild(a);
                        });
                    atualizarSetas();
                    requestAnimationFrame(() => { atualizarSetas(); iniciarAutoScroll(); });
            }
            IBG.carregar("inscricoes", renderizarInscricoes, () => atualizarSetas());
        })();

/* ARQUIVO DE FOTOS — dados fornecidos pelo Google Apps Script (?tipo=fotos) */
IBG.aoAproximar(document.getElementById("fotos-status"), function carregarArquivoFotos(){
    const API_FOTOS = IBG.api + "?tipo=fotos";
    const raiz = document.getElementById("fotos-tree");
    const status = document.getElementById("fotos-status");
    if (!raiz || !status) return;

    const escapar = valor => String(valor ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
    const compararNomeDesc = (a, b) => String(b.name || "").localeCompare(String(a.name || ""), "pt-BR", {numeric:true, sensitivity:"base"});
    const meses = ["janeiro","fevereiro","março","marco","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
    const ordenarItens = (itens, nivel) => itens.sort((a,b) => {
        if (nivel === 1) {
            const mesNum = nome => {
                const n = String(nome || "").toLocaleLowerCase("pt-BR");
                const numerico = n.match(/^\s*(0?[1-9]|1[0-2])(?:\D|$)/);
                if (numerico) return Number(numerico[1]);
                const idx = meses.findIndex(m => n.includes(m));
                return idx >= 0 ? (idx === 12 ? 3 : idx + 1) : 0;
            };
            const ma = mesNum(a.name), mb = mesNum(b.name);
            if (ma && mb && ma !== mb) return mb - ma;
        }
        return compararNomeDesc(a,b);
    });
    const formatarData = nome => {
        const m = String(nome || "").match(/(?:^|\b)(20\d{2})[-_. ](0?[1-9]|1[0-2])[-_. ](0?[1-9]|[12]\d|3[01])(?:\b|$)/);
        if (!m) return "";
        return `${String(m[3]).padStart(2,"0")}/${String(m[2]).padStart(2,"0")}/${m[1]}`;
    };
    const urlPasta = item => item.url || (item.id ? `https://drive.google.com/drive/folders/${encodeURIComponent(item.id)}` : "https://drive.google.com/drive/folders/1N2YGXFekBPiVAYQyOupmtsQRB26XjFXl");

    function criarNo(item, nivel){
        const li = document.createElement("li");
        li.className = "fotos-node";
        const filhos = Array.isArray(item.children) ? ordenarItens(item.children.slice(), nivel + 1) : [];
        const ehAno = nivel === 0;
        const ehMes = nivel === 1;
        const ehPastaComFilhos = filhos.length > 0;
        const classe = `fotos-row ${ehAno ? "fotos-row--year" : ehMes ? "fotos-row--month" : "fotos-row--event"}`;
        const data = formatarData(item.name);
        if (ehPastaComFilhos) {
            const botao = document.createElement("button");
            botao.type = "button";
            botao.className = classe;
            botao.setAttribute("aria-expanded", "false");
            botao.innerHTML = `<span class="fotos-icon" aria-hidden="true">📁</span><span class="fotos-label">${escapar(item.name)}</span>${data ? `<span class="fotos-date">${data}</span>` : ""}<span class="fotos-chevron" aria-hidden="true">▸</span>`;
            const filhosLista = document.createElement("ul");
            filhosLista.className = "fotos-children";
            filhosLista.hidden = true;
            filhos.forEach(filho => filhosLista.appendChild(criarNo(filho, nivel + 1)));
            botao.addEventListener("click", () => {
                const abrir = botao.getAttribute("aria-expanded") !== "true";
                botao.setAttribute("aria-expanded", String(abrir));
                filhosLista.hidden = !abrir;
                const chevron = botao.querySelector(".fotos-chevron");
                if (chevron) chevron.textContent = abrir ? "▾" : "▸";
            });
            li.appendChild(botao);
            li.appendChild(filhosLista);
        } else {
            const a = document.createElement("a");
            a.className = classe;
            a.href = urlPasta(item);
            a.target = "_blank";
            a.rel = "noopener noreferrer";
            a.innerHTML = `<span class="fotos-icon" aria-hidden="true">📂</span><span class="fotos-label">${escapar(item.name)}</span>${data ? `<span class="fotos-date">${data}</span>` : ""}<span class="fotos-chevron" aria-hidden="true">↗</span>`;
            li.appendChild(a);
        }
        return li;
    }

    fetch(API_FOTOS)
        .then(res => { if (!res.ok) throw new Error("HTTP " + res.status); return res.json(); })
        .then(dados => {
            const pastas = Array.isArray(dados) ? dados : (Array.isArray(dados.folders) ? dados.folders : null);
            if (!pastas) throw new Error(dados && dados.error ? dados.error : "Resposta inválida da API de fotos");
            ordenarItens(pastas, 0).forEach(pasta => raiz.appendChild(criarNo(pasta, 0)));
            status.hidden = pastas.length > 0;
            if (!pastas.length) status.textContent = "Nenhuma pasta de fotos foi encontrada.";
        })
        .catch(err => {
            console.error("Erro ao carregar arquivo de fotos:", err);
            status.textContent = "Não foi possível carregar as pastas agora. Verifique a conexão e a configuração do Apps Script.";
        });
});

/* BOTÕES LIDERANÇA */
(function(){
    const container = document.getElementById("lideranca-links");
    if (!container) return;


    const status = document.createElement("p");
    status.setAttribute("role", "status");
    status.textContent = "Carregando links de liderança...";
    container.replaceChildren(status);

    IBG.carregar("lideranca", botoes => {
        const links = document.createDocumentFragment();
        for (const botao of botoes) {
            const nome = String(botao?.nome ?? "").trim();
            const url = String(botao?.url ?? "").trim();
            if (!nome || !url) continue;

            const link = document.createElement("a");
            link.className = "leadership-button";
            aplicarAtributosLink(link, url);
            link.textContent = nome;
            links.appendChild(link);
        }

        if (links.childElementCount) {
            container.replaceChildren(links);
        } else {
            status.textContent = "Nenhum link de liderança cadastrado.";
            container.replaceChildren(status);
        }
    }, () => {
        status.textContent = "Não foi possível carregar os links de liderança.";
    });
})();


 /* YOUTUBE */



const YT_CHANNEL_URL = "https://www.youtube.com/@IBGOFICIAL";
const MAX_VIDEOS = 10;

const ytSlider = document.getElementById("ytSlider");
const ytStatus = document.getElementById("ytStatus");
const btnYtChannel = document.getElementById("btn-yt-channel");
const ytPrev = document.querySelector(".yt-prev");
const ytNext = document.querySelector(".yt-next");


/* BOTÃO DO CANAL */

if (btnYtChannel) {
  btnYtChannel.addEventListener("click", () => {
    window.top.location.href = YT_CHANNEL_URL;
  });
}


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
    const card = document.createElement("div");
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
    card.addEventListener("click", () => { window.top.location.href = `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`; });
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

        function abrirGoogleSite(event, url) {
    event.preventDefault();

    window.top.location.href = url;
}

