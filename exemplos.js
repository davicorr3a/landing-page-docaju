(() => {
  const manuais = window.DOCAJU_MANUAIS || [];
  const grade = document.querySelector("[data-exemplos]");
  const leitor = document.querySelector("[data-leitor]");
  if (!grade || !leitor || !manuais.length) return;

  const esc = (v) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const data = (iso) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });
  const tags = (lista) => lista.map((t) => `<li style="--tag:${esc(t.cor)}">${esc(t.nome)}</li>`).join("");
  const downloads = (m, classe) => `
    <a class="${classe}" href="${esc(m.arquivos.pdf)}" download>PDF</a>
    <a class="${classe}" href="${esc(m.arquivos.pptx)}" download>Slides (PPTX)</a>
    <a class="${classe}" href="${esc(m.arquivos.md)}" download>Markdown (.zip)</a>`;

  grade.innerHTML = manuais.map((m, i) => `
    <article class="ex-card reveal" style="--i:${i}">
      <button type="button" class="ex-card__capa" data-abrir="${esc(m.slug)}" aria-label="Ler o manual ${esc(m.nome)}">
        <img src="${esc(m.capa)}" alt="" loading="lazy" width="640" height="360">
        <span class="ex-card__passos">${m.passos.length} passos</span>
      </button>
      <div class="ex-card__corpo">
        <ul class="ex-tags" aria-label="Tags">${tags(m.tags)}</ul>
        <h3>${esc(m.nome)}</h3>
        <p>${esc(m.descricao)}</p>
        <div class="ex-card__rodape">
          <button type="button" class="btn btn--sm btn--primary" data-abrir="${esc(m.slug)}">Ler manual</button>
          <span class="ex-card__versao">Versão ${m.versao}</span>
        </div>
        <div class="ex-card__baixar"><span>Baixar</span>${downloads(m, "ex-link")}</div>
      </div>
    </article>`).join("");

  if (window.IntersectionObserver) {
    const obs = new IntersectionObserver((itens) => itens.forEach((it) => { if (it.isIntersecting) { it.target.classList.add("is-in"); obs.unobserve(it.target); } }), { rootMargin: "0px 0px -8% 0px", threshold: 0.1 });
    grade.querySelectorAll(".reveal").forEach((el) => obs.observe(el));
  } else grade.querySelectorAll(".reveal").forEach((el) => el.classList.add("is-in"));

  let origem = null;

  function abrir(slug) {
    const m = manuais.find((x) => x.slug === slug);
    if (!m) return;
    const versao = m.versoes.find((v) => v.numero === m.versao);
    leitor.innerHTML = `
      <div class="leitor__janela">
        <header class="leitor__barra">
          <div class="leitor__info">
            <p class="leitor__origem"><img src="assets/brand/docaju-mark.png" alt="" width="18" height="18">Manual criado no DocAju</p>
            <h2 id="leitor-titulo">${esc(m.nome)}</h2>
            <p class="leitor__meta">Versão ${m.versao}${versao ? ` · ${esc(versao.titulo)}` : ""} · ${m.passos.length} passos · ${esc(data(m.criadoEm))}</p>
          </div>
          <div class="leitor__acoes">
            <div class="leitor__baixar">${downloads(m, "leitor__arquivo")}</div>
            <button type="button" class="leitor__fechar" data-fechar-leitor aria-label="Fechar manual">
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
            </button>
          </div>
        </header>
        <div class="leitor__rolagem">
          <article class="manual">
            <section class="manual__capa">
              <h3>${esc(m.nome)}</h3>
              <p>Versão: ${m.versao}</p>
              <ul class="ex-tags ex-tags--centro">${tags(m.tags)}</ul>
            </section>
            <h4 class="manual__h">Descrição</h4>
            <p class="manual__descricao">${esc(m.descricao)}</p>
            ${m.passos.map((p, i) => `
              <section class="manual__passo">
                <p class="manual__numero"><span>${i + 1}</span>Passo ${i + 1}</p>
                <p class="manual__texto">${esc(p.texto)}</p>
                <a href="${esc(p.imagem)}" target="_blank" rel="noopener" class="manual__imagem" aria-label="Abrir a captura do passo ${i + 1} em tamanho real">
                  <img src="${esc(p.imagem)}" alt="Captura do passo ${i + 1}: ${esc(p.texto)}" loading="lazy" width="1366" height="768">
                </a>
                ${p.anotacoes.map((a) => `<p class="manual__anotacao">${esc(a)}</p>`).join("")}
              </section>`).join("")}
            <section class="manual__conclusao">
              <h4 class="manual__h manual__h--grande">Conclusão</h4>
              <p>${esc(m.conclusao)}</p>
              <div class="manual__contatos">
                <p>Restou alguma dúvida? Então entre em contato com:</p>
                ${m.contatos.map((c) => `<p>${esc(c)}</p>`).join("")}
              </div>
            </section>
          </article>
        </div>
      </div>`;
    origem = document.activeElement;
    leitor.showModal();
    document.documentElement.classList.add("leitor-aberto");
    leitor.querySelector(".leitor__rolagem").scrollTop = 0;
    leitor.querySelector("[data-fechar-leitor]").focus();
  }

  function fechar() {
    if (!leitor.open) return;
    leitor.classList.add("is-saindo");
    const fim = () => { leitor.classList.remove("is-saindo"); leitor.close(); };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) fim();
    else setTimeout(fim, 180);
  }

  leitor.addEventListener("close", () => {
    document.documentElement.classList.remove("leitor-aberto");
    origem?.focus?.();
  });
  leitor.addEventListener("cancel", (e) => { e.preventDefault(); fechar(); });
  leitor.addEventListener("click", (e) => {
    if (e.target === leitor || e.target.closest("[data-fechar-leitor]")) fechar();
  });
  grade.addEventListener("click", (e) => {
    const b = e.target.closest("[data-abrir]");
    if (b) abrir(b.dataset.abrir);
  });
})();
