// Uma renderização por seção evita duplicar timers, botões e eventos.
const IBG = (() => {
  const api = "https://script.google.com/macros/s/AKfycbz2n11oFReKnDF_HsSOzaoJ4_W7EdGG62RiQl-y65YSMkTEIpRFnyZxat4zGn0wj5rA/exec";
  const minuto = 60000;

  async function carregar(chave, mostrar, falha) {
    const id = "ibg_cache_v1_" + chave;
    let salvo;
    try {
      const item = JSON.parse(localStorage.getItem(id));
      const idade = Date.now() - item?.salvoEm;
      if (Array.isArray(item?.dados) && idade >= 0 && idade < 24 * 60 * minuto) {
        salvo = item;
      }
    } catch {
      // Alguns WebViews e iframes bloqueiam o armazenamento local.
    }

    if (salvo && Date.now() - salvo.salvoEm < 2 * minuto) {
      mostrar(salvo.dados);
      return;
    }

    const controle = new AbortController();
    const limite = setTimeout(() => controle.abort(), 15000);
    let dados;
    try {
      const url = chave === "inscricoes" ? api : api + "?tipo=" + chave;
      const resposta = await fetch(url, {
        cache: "no-store",
        signal: controle.signal,
        priority: ["slider", "eventos"].includes(chave) ? "high" : "low"
      });
      if (!resposta.ok) throw new Error("HTTP " + resposta.status);
      dados = await resposta.json();
      if (!Array.isArray(dados)) throw new Error("Resposta inválida");
      try {
        localStorage.setItem(id, JSON.stringify({ salvoEm: Date.now(), dados }));
      } catch { /* Sem espaço ou sem permissão. */ }
    } catch (erro) {
      console.warn("Falha ao atualizar " + chave, erro);
      if (salvo) mostrar(salvo.dados);
      else falha?.(erro);
      return;
    } finally {
      clearTimeout(limite);
    }
    mostrar(dados);
  }

  function aoAproximar(elemento, iniciar) {
    if (!elemento || !window.IntersectionObserver) return iniciar();
    const observador = new IntersectionObserver(entradas => {
      if (!entradas.some(e => e.isIntersecting)) return;
      observador.disconnect();
      iniciar();
    }, { rootMargin: "400px" });
    observador.observe(elemento);
  }

  function configurarPix(raiz) {
    const status = raiz.querySelector("#pixCopyStatus");
    raiz.querySelectorAll(".pix-copy-card").forEach(botao => {
      botao.addEventListener("click", async () => {
        const codigo = botao.dataset.copy;
        try {
          if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(codigo);
          } else {
            const campo = document.createElement("textarea");
            campo.value = codigo;
            campo.readOnly = true;
            campo.style.cssText = "position:fixed;opacity:0";
            document.body.appendChild(campo);
            try {
              campo.select();
              if (!document.execCommand("copy")) throw new Error("Cópia indisponível");
            } finally { campo.remove(); }
          }
          status.textContent = "Texto copiado!";
        } catch {
          status.textContent = "Não foi possível copiar automaticamente. Selecione e copie: " + codigo;
        }
      });
    });
  }
  function esc(val){
      return String(val || "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");
  }

  function obterDataLocal(data){
      if(!data) return null;
      const val = String(data).trim();
      // Trata datas ISO como data de calendário, sem conversão de fuso horário.
      let m = val.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
      if(m) return { ano:Number(m[1]), mes:Number(m[2]), dia:Number(m[3]) };
      // Também aceita datas no formato dd/mm/aaaa ou dd-mm-aaaa.
      m = val.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})/);
      if(m) return { dia:Number(m[1]), mes:Number(m[2]), ano:Number(m[3]) };
      // Fallback para formatos de data reconhecidos pelo navegador.
      const d = new Date(val);
      if(!isNaN(d.getTime())) return { ano:d.getFullYear(), mes:d.getMonth()+1, dia:d.getDate() };
      return null;
  }

  function formatarData(data){
      const partes = obterDataLocal(data);
      if(partes) return `${String(partes.dia).padStart(2, "0")}/${String(partes.mes).padStart(2, "0")}`;
      return data ? String(data).trim() : "";
  }

  return { api, carregar, configurarPix, aoAproximar, esc, obterDataLocal, formatarData };
})();
