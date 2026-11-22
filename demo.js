(() => {
  const root = document.querySelector("[data-sim]");
  if (!root) return;

  const VP = { width: 1366, height: 768 };
  const PORTAL = { src: "assets/demo/portal-ufs.jpg", w: 1351, h: 6316, cabecalho: 178, url: "https://www.ufs.br/", titulo: "Portal UFS" };
  const SIGAA = { src: "assets/demo/sigaa-login.jpg", url: "https://www.sigaa.ufs.br/sigaa/verTelaLogin.do", titulo: "SIGAA - Sistema Integrado de Gestão de Atividades Acadêmicas" };
  const LINK_SIGAA = { x: 68, y: 5762, w: 152, h: 23 };
  const CAMPOS = {
    usuario: { x: 612.34, y: 293, w: 162, h: 17, el: { tagName: "input", id: "usuario", name: "user.login", type: "text" } },
    senha: { x: 612.34, y: 316, w: 162, h: 17, el: { tagName: "input", id: "senha", name: "user.senha", type: "password" } },
    entrar: { x: 658.66, y: 339, w: 48.67, h: 17, el: { tagName: "input", id: "submitLoginSigaa", type: "submit" } },
  };
  const APP_URL = "localhost:3000";
  const ICONE = (nome) => `assets/demo/${nome}.svg`;

  const imagens = {};
  const carregar = (src) => imagens[src] || (imagens[src] = new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = src; }));

  const $ = (sel, el = root) => el.querySelector(sel);
  const esc = (v) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36));
  const hoje = () => new Date().toLocaleDateString("pt-BR");

  const inicial = () => ({
    etapa: 1,
    abas: [{ id: "app", titulo: "DocAju", url: `${APP_URL}/generateManual`, tipo: "app" }],
    aba: "app",
    rota: "gerar",
    painel: false,
    gravando: false,
    passos: [],
    msgPainel: "",
    enviando: false,
    enviado: false,
    fimRoteiro: false,
    sigaa: { usuario: "", senha: "", foco: "usuario" },
    form: {
      nome: "Como acessar o SIGAA pelo Portal UFS",
      descricao: "Passo a passo para chegar à tela de entrada do SIGAA a partir do Portal UFS.",
      conclusao: "",
      contatos: [],
      tags: [{ nome: "sigaa", cor: "#7C3AED" }],
      workspace: "Manuais da UFS",
    },
    manual: null,
    modal: null,
    toast: null,
    exportado: false,
    fim: null,
  });

  let s = inicial();
  let escala = 1;
  let timerRolagem = 0;
  let timerInput = 0;
  let inputPendente = null;
  let ultimaAssinatura = "";
  let ignorarRolagemAte = 0;
  let timerEditor = 0;

  const etapasEl = document.querySelector("[data-sim-etapas]");
  const guiaEl = $("[data-guia]");
  const abasEl = $("[data-abas]");
  const urlEl = $("[data-url]");
  const extBtn = $("[data-ext]");
  const paginaEl = $("[data-pagina]");
  const painelEl = $("[data-painel]");

  function textoRolagem(y, anterior) {
    const fim = Math.max(1, PORTAL.h - VP.height);
    const pct = Math.round((y / fim) * 100);
    if (pct <= 3) return "Role a página até o topo.";
    if (pct >= 95) return "Role a página até o final.";
    const direcao = y >= anterior ? "para baixo" : "para cima";
    const trecho = pct < 35 ? "o primeiro terço" : pct < 65 ? "o meio" : "o último terço";
    return `Role a página ${direcao} até ${trecho} da página.`;
  }

  const rotulo = (el) => el?.text || el?.ariaLabel || el?.placeholder || el?.name || el?.tagName || "elemento da tela";

  function textoPasso(ev) {
    const t = rotulo(ev.element);
    if (ev.type === "click") return `Clique em "${t}".`;
    if (ev.type === "input") return ev.isSensitive ? `Preencha o campo "${t}" com uma informação sensível.` : `Digite "${ev.value ?? ""}" no campo "${t}".`;
    if (ev.type === "scroll") return textoRolagem(ev.scrollY ?? 0, ev.anterior ?? 0);
    return "Execute a ação indicada na tela.";
  }

  async function capturar(ev) {
    const canvas = document.createElement("canvas");
    canvas.width = VP.width;
    canvas.height = VP.height;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, VP.width, VP.height);
    const aba = abaAtual();
    if (aba.tipo === "portal") {
      const img = await carregar(PORTAL.src);
      const y = ev.rolagem ?? rolagemPortal();
      ctx.drawImage(img, 0, y, PORTAL.w, VP.height, 0, 0, PORTAL.w, VP.height);
      if (y > 0) ctx.drawImage(img, 0, 0, PORTAL.w, PORTAL.cabecalho, 0, 0, PORTAL.w, PORTAL.cabecalho);
      ctx.fillStyle = "#f1f1f1";
      ctx.fillRect(PORTAL.w, 0, VP.width - PORTAL.w, VP.height);
      const alt = Math.max(40, VP.height * VP.height / PORTAL.h);
      ctx.fillStyle = "#c1c1c1";
      ctx.fillRect(PORTAL.w + 3, (y / (PORTAL.h - VP.height)) * (VP.height - alt), VP.width - PORTAL.w - 6, alt);
    } else if (aba.tipo === "sigaa") {
      const img = await carregar(SIGAA.src);
      ctx.drawImage(img, 0, 0, VP.width, VP.height);
      ctx.font = "11.2px Verdana, sans-serif";
      ctx.fillStyle = "#000";
      ctx.textBaseline = "middle";
      const u = CAMPOS.usuario, p = CAMPOS.senha;
      if (s.sigaa.usuario) ctx.fillText(s.sigaa.usuario, u.x + 3, u.y + u.h / 2 + 0.5);
      if (s.sigaa.senha) ctx.fillText("•".repeat(s.sigaa.senha.length), p.x + 3, p.y + p.h / 2 + 0.5);
    }
    if (ev.type === "click" && typeof ev.x === "number" && typeof ev.y === "number") {
      const r = Math.max(16, Math.min(VP.width, VP.height) * 0.018);
      ctx.beginPath(); ctx.arc(ev.x, ev.y, r, 0, Math.PI * 2); ctx.fillStyle = "rgba(252, 76, 0, 0.15)"; ctx.fill();
      ctx.beginPath(); ctx.arc(ev.x, ev.y, r, 0, Math.PI * 2); ctx.lineWidth = Math.max(4, r * 0.15); ctx.strokeStyle = "#FC4C00"; ctx.stroke();
      ctx.beginPath(); ctx.arc(ev.x, ev.y, Math.max(3, r * 0.18), 0, Math.PI * 2); ctx.fillStyle = "#FC4C00"; ctx.fill();
    }
    return canvas.toDataURL("image/jpeg", 0.7);
  }

  async function registrar(ev) {
    if (!s.gravando) return;
    const aba = abaAtual();
    const evento = { ...ev, timestamp: new Date().toISOString() };
    const ultimo = s.passos[s.passos.length - 1];
    const rolagemAberta = ultimo && ultimo.event.type === "scroll" && !ultimo.editado && ultimo.url === aba.url;
    if (evento.type === "scroll") {
      if (rolagemAberta) {
        evento.anterior = ultimo.event.anterior;
        Object.assign(ultimo, { event: evento, timestamp: evento.timestamp, text: textoPasso(evento), screenshot: await capturar(evento) });
        renderPainel(ultimo.id, true);
        renderGuia();
        return;
      }
      if (Math.abs((evento.scrollY ?? 0) - (evento.anterior ?? 0)) < 24) return;
    }
    if (evento.type === "click" && rolagemAberta) {
      ultimo.event.alvo = rotulo(evento.element);
      ultimo.text = `Role a página até encontrar "${ultimo.event.alvo}".`;
    }
    const passo = { id: uuid(), url: aba.url, title: aba.titulo, timestamp: evento.timestamp, text: textoPasso(evento), event: evento, screenshot: await capturar(evento) };
    s.passos.push(passo);
    renderPainel(passo.id);
    renderGuia();
  }

  const abaAtual = () => s.abas.find((a) => a.id === s.aba);
  const fracaoPortal = (sc) => { const max = sc.scrollHeight - sc.clientHeight; return max > 0 ? Math.min(1, sc.scrollTop / max) : 0; };
  const rolagemPortal = () => { const sc = $(".pg-scroll", paginaEl); return sc ? Math.round(fracaoPortal(sc) * (PORTAL.h - VP.height)) : 0; };
  const celular = () => window.innerWidth < 700;

  function abrirAba(aba) {
    if (!s.abas.some((a) => a.id === aba.id)) s.abas.push(aba);
    else Object.assign(s.abas.find((a) => a.id === aba.id), aba);
    s.aba = aba.id;
    render();
  }

  function etapa(n) {
    s.etapa = Math.max(s.etapa, n);
    renderEtapas();
  }

  function toast(msg, tipo = "success") {
    s.toast = { msg, tipo, id: uuid() };
    renderPagina();
    const id = s.toast.id;
    setTimeout(() => { if (s.toast?.id === id) { s.toast = null; const t = $(".app-toast", paginaEl); if (t) t.remove(); } }, 2600);
  }

  const ETAPAS = {
    1: "Etapa 1 de 4 · Criar o manual no DocAju",
    2: "Etapa 2 de 4 · Gravar o passo a passo no navegador com a extensão",
    3: "Etapa 3 de 4 · Revisar os passos no editor",
    4: "Etapa 4 de 4 · Exportar o manual",
  };

  function guia() {
    if (s.etapa === 4 && s.exportado) return "Demonstração concluída · Do clique ao arquivo exportado";
    return ETAPAS[s.etapa];
  }

  function dica() {
    const a = abaAtual();
    if (s.etapa === 1) {
      if (s.modal === "aviso") return { alvo: "[data-acao='prosseguir']", lado: "baixo", titulo: "Aviso sobre coleta de dados", texto: "Antes de gravar, o DocAju lembra que o conteúdo capturado é de responsabilidade de quem grava. Clique em Prosseguir." };
      if (s.modal === "novaAba") return { alvo: "[data-acao='nova-aba']", lado: "baixo", titulo: "Abra o site em outra aba", texto: "A gravação acontece no próprio site que será documentado. Clique em Nova Aba." };
      return { alvo: "[data-acao='iniciar']", lado: "cima", titulo: "Comece pelo manual", texto: "O título e a descrição já estão preenchidos, mas você pode alterá-los. Clique em Iniciar Captura de Tela.", foraTitulo: "Role até o fim do formulário", fora: "O botão Iniciar Captura de Tela fica no final do formulário." };
    }
    if (s.etapa === 2) {
      if (a.tipo === "nova") return { alvo: "[data-abrir-portal]", lado: "baixo", titulo: "Abra o Portal UFS", texto: "Clique na sugestão para carregar www.ufs.br nesta aba." };
      if (s.enviado) return { alvo: ".aba[data-aba='app']", lado: "baixo", titulo: "Passos enviados", texto: "Abrindo o manual no editor do DocAju..." };
      if (!s.painel) return { n: 1, alvo: "[data-ext]", lado: "baixo", titulo: "Abra a extensão do DocAju", texto: "Clique no ícone do caju, ao lado da barra de endereço. O painel da extensão abre à direita da página." };
      if (!s.gravando && !s.passos.length) return { n: 2, alvo: "[data-ext-captura]", lado: "esquerda", titulo: "Inicie a captura", texto: "A partir daqui, cada clique, digitação e rolagem no site vira um passo do manual, com a captura da tela." };
      if (!s.gravando) return { n: 8, alvo: "[data-ext-enviar]", lado: "esquerda", titulo: "Envie os passos ao DocAju", texto: "Confira os cartões no painel, se quiser editar ou excluir algum, e clique em Enviar passos para o DocAju." };
      if (a.tipo === "portal") return { n: 3, alvo: "[data-alvo='sigaa']", lado: "direita", titulo: "Clique em Acadêmico (SIGAA)", texto: "Repare no painel: a rolagem até aqui virou um único passo. Agora clique no link do SIGAA.", foraTitulo: "Role até o rodapé do portal", fora: celular() ? "O link do SIGAA fica na seção Sistemas, no fim da página. Deslize o dedo sobre a página do portal para rolar." : "O link do SIGAA fica na seção Sistemas, no fim da página. Use a roda do mouse, o touchpad ou a barra de rolagem." };
      if (a.tipo === "sigaa") {
        if (s.fimRoteiro) return { n: 7, alvo: "[data-ext-captura]", lado: "esquerda", titulo: "Finalize a captura", texto: "O roteiro terminou. Clique em Finalizar Captura para encerrar a gravação." };
        if (!s.passos.some((p) => p.event.type === "input" && !p.event.isSensitive)) return { n: 4, alvo: ".pg-campo[data-campo='usuario']", lado: "direita", titulo: "Digite um usuário", texto: "Clique no campo Usuário e digite qualquer login de exemplo. O DocAju registra o clique e o texto digitado." };
        if (!s.passos.some((p) => p.event.isSensitive)) return { n: 5, alvo: ".pg-campo[data-campo='senha']", lado: "direita", titulo: "Agora a senha", texto: "Digite qualquer senha. Campos de senha viram \"informação sensível\": o valor nunca é gravado." };
        return { n: 6, alvo: "[data-alvo='entrar']", lado: "baixo", titulo: "Clique em Entrar", texto: "Este clique encerra o roteiro de exemplo no SIGAA." };
      }
      return { alvo: ".aba[data-aba='site']", lado: "baixo", titulo: "Volte para o Portal UFS", texto: "A gravação continua na aba do portal." };
    }
    if (s.etapa === 3) {
      if (s.modal === "versao") return { alvo: "[data-acao='salvar-versao']", lado: "baixo", titulo: "Salve uma versão", texto: "Cada versão salva fica no histórico do manual. A primeira, Versão Inicial, foi criada quando os passos chegaram." };
      if (s.modal === "notas") return { alvo: "[data-acao='salvar-nota']", lado: "baixo", titulo: "Anotações do passo", texto: "Escreva uma observação para quem vai seguir o manual e clique em Salvar." };
      if (s.modal === "excluir") return { alvo: "[data-acao='confirmar-exclusao']", lado: "baixo", titulo: "Excluir passo", texto: "Confirme para remover o passo do manual." };
      if (s.editandoPasso) return { alvo: "[data-salvar-passo]", lado: "esquerda", titulo: "Confirme a edição", texto: "Ajuste o texto e clique em Salvar." };
      if (!s.revisou) {
        const alvo = s.manual.steps.find((p) => /user\.login|"input"/.test(p.text)) || s.manual.steps[0];
        if (alvo) return { alvo: `[data-passo="${alvo.id}"] [data-editar-passo]`, lado: "esquerda", titulo: "Revise os textos gerados", texto: "Clique no lápis para editar. Troque \"user.login\" por \"Usuário\", por exemplo. O ícone ao lado adiciona anotações e a lixeira exclui o passo.", foraTitulo: "Revise os passos", fora: "Role até o passo que deseja editar e clique no lápis." };
      }
      return { alvo: "[data-acao='salvar']", lado: "cima", titulo: "Salve o manual", texto: "Quando terminar a revisão, clique em Salvar.", foraTitulo: "Role até o topo e clique em Salvar", fora: "O botão Salvar fica no fim do cabeçalho do manual." };
    }
    if (s.modal === "exportar") return { alvo: ".app-export", lado: "direita", titulo: "Escolha o formato", texto: "O arquivo é gerado agora, com os passos que você gravou: PDF, slides ou Markdown com as imagens." };
    if (s.exportado) return null;
    return { alvo: "[data-exportar='proprio']", lado: "baixo", titulo: "Exporte o manual", texto: "O manual foi salvo no workspace. Clique no ícone de download do seu manual." };
  }

  root.insertAdjacentHTML("beforeend", `<div class="sim-foco" data-foco hidden></div>
    <div class="sim-dica" data-dica hidden><span class="sim-dica__seta" aria-hidden="true"></span><p class="sim-dica__passo" data-dica-passo></p><p class="sim-dica__titulo" data-dica-titulo></p><p class="sim-dica__texto" data-dica-texto aria-live="polite"></p></div>`);
  const dicaEl = root.querySelector("[data-dica]");
  const focoEl = root.querySelector("[data-foco]");
  let quadroDica = 0;

  function areaVisivel(el) {
    let r = { top: -Infinity, left: -Infinity, bottom: Infinity, right: Infinity };
    for (let p = el.parentElement; p && p !== root; p = p.parentElement) {
      const o = getComputedStyle(p);
      if (/(auto|scroll|hidden)/.test(o.overflow + o.overflowY + o.overflowX)) {
        const b = p.getBoundingClientRect();
        r = { top: Math.max(r.top, b.top), left: Math.max(r.left, b.left), bottom: Math.min(r.bottom, b.bottom), right: Math.min(r.right, b.right) };
      }
    }
    return r;
  }

  let rolouPara = "";
  let rolouJanela = "";
  let chaveJanela = "";
  let chaveDesde = 0;
  let interagiu = false;
  root.addEventListener("pointerdown", () => { interagiu = true; }, true);
  let ultimoFoco = "";
  let ultimaPosicao = "";

  function posicionarDica() {
    const d = dica();
    const alvo = d && d.alvo ? root.querySelector(d.alvo) : null;
    if (!alvo || !alvo.getClientRects().length) { dicaEl.hidden = true; focoEl.hidden = true; return; }
    const base = root.getBoundingClientRect();
    const r = alvo.getBoundingClientRect();
    const clip = areaVisivel(alvo);
    const visivel = r.bottom > clip.top + 6 && r.top < clip.bottom - 6 && r.right > clip.left + 2 && r.left < clip.right - 2;
    const suave = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    const conteiner = alvo.closest(".painel__conteudo") || (interagiu && s.etapa === 3 ? alvo.closest(".app") : null);
    if (!visivel && rolouPara !== d.alvo && conteiner) {
      rolouPara = d.alvo;
      const rc = conteiner.getBoundingClientRect();
      conteiner.scrollBy({ top: r.top - rc.top - Math.max(16, (rc.height - r.height) / 2), behavior: suave });
    }
    let ancora = r, lado = d.lado, titulo = d.titulo, texto = d.texto;
    if (!visivel) {
      const abaixo = r.top >= clip.bottom - 6;
      const cx = Math.max(clip.left, Math.min(clip.right, r.left + r.width / 2));
      const y = abaixo ? clip.bottom - 10 : clip.top + 10;
      ancora = { left: cx, right: cx, top: y, bottom: y };
      lado = abaixo ? "cima" : "baixo";
      titulo = d.foraTitulo || d.titulo;
      texto = d.fora || d.texto;
    }
    dicaEl.classList.toggle("is-rolar", !visivel);
    dicaEl.classList.toggle("is-acima", !visivel && lado === "baixo");
    focoEl.hidden = !visivel;
    if (visivel) {
      const pad = 4;
      const foco = `left:${Math.round(r.left - base.left - pad)}px;top:${Math.round(r.top - base.top - pad)}px;width:${Math.round(r.width + pad * 2)}px;height:${Math.round(r.height + pad * 2)}px`;
      if (foco !== ultimoFoco) { focoEl.style.cssText = foco; ultimoFoco = foco; }
    }
    const passo = d.n ? `Passo ${d.n} de 8` : ETAPAS[s.etapa].split(" · ")[0];
    const textoDica = dicaEl.querySelector("[data-dica-texto]");
    if (textoDica.textContent !== texto || dicaEl.dataset.titulo !== titulo) {
      dicaEl.querySelector("[data-dica-passo]").textContent = passo;
      dicaEl.querySelector("[data-dica-titulo]").textContent = titulo;
      textoDica.textContent = texto;
      dicaEl.dataset.titulo = titulo;
      dicaEl.classList.remove("is-nova");
      void dicaEl.offsetWidth;
      dicaEl.classList.add("is-nova");
    }
    dicaEl.hidden = false;
    const W = base.width, H = base.height;
    const w = dicaEl.offsetWidth, h = dicaEl.offsetHeight, gap = 14;
    const a = { left: ancora.left - base.left, right: ancora.right - base.left, top: ancora.top - base.top, bottom: ancora.bottom - base.top };
    const cabe = { esquerda: a.left - w - gap > 8, direita: a.right + w + gap < W - 8, cima: a.top - h - gap > 8, baixo: a.bottom + h + gap < H - 8 };
    if (W < 700 && (lado === "esquerda" || lado === "direita")) lado = cabe.baixo ? "baixo" : "cima";
    const oposto = { esquerda: "direita", direita: "esquerda", cima: "baixo", baixo: "cima" };
    if (!cabe[lado] && cabe[oposto[lado]]) lado = oposto[lado];
    const cx = (a.left + a.right) / 2, cy = (a.top + a.bottom) / 2;
    let x, y;
    if (lado === "baixo" || lado === "cima") {
      x = Math.max(8, Math.min(W - w - 8, cx - w / 2));
      y = lado === "baixo" ? a.bottom + gap : a.top - h - gap;
      dicaEl.style.setProperty("--seta", `${Math.max(16, Math.min(w - 16, cx - x))}px`);
    } else {
      y = Math.max(8, Math.min(H - h - 8, cy - h / 2));
      x = lado === "direita" ? a.right + gap : a.left - w - gap;
      dicaEl.style.setProperty("--seta", `${Math.max(16, Math.min(h - 16, cy - y))}px`);
    }
    const posicao = `${lado}|${Math.round(x)}|${Math.round(y)}`;
    if (posicao !== ultimaPosicao) {
      ultimaPosicao = posicao;
      dicaEl.dataset.lado = lado;
      dicaEl.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    }
    const chave = `${s.etapa}|${d.alvo}|${titulo}`;
    if (chave !== chaveJanela) { chaveJanela = chave; chaveDesde = performance.now(); }
    if (interagiu && celular() && chave !== rolouJanela && performance.now() - chaveDesde > 320) {
      rolouJanela = chave;
      const topo = Math.min(ancora.top, base.top + y), fundo = Math.max(ancora.bottom, base.top + y + h);
      const nav = 76;
      if (topo < nav || fundo > innerHeight - 12) {
        const livre = innerHeight - nav;
        const delta = fundo - topo < livre - 24 ? (topo + fundo) / 2 - (nav + livre / 2) : topo - nav - 12;
        window.scrollBy({ top: delta, behavior: suave });
      }
    }
  }

  let simVisivel = true;
  function ciclo() { posicionarDica(); quadroDica = simVisivel ? requestAnimationFrame(ciclo) : 0; }
  function agendarDica() { if (!quadroDica) quadroDica = requestAnimationFrame(ciclo); }
  new IntersectionObserver(([e]) => { simVisivel = e.isIntersecting; if (simVisivel) agendarDica(); }).observe(root);

  root.insertAdjacentHTML("beforeend", `<div class="sim-fim" data-fim hidden>
      <div class="sim-fim__caixa" role="dialog" aria-modal="true" aria-labelledby="sim-fim-titulo">
        <button type="button" class="sim-fim__fechar" data-fim-fechar aria-label="Fechar e continuar explorando"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
        <span class="sim-fim__icone" aria-hidden="true"><svg viewBox="0 0 24 24" width="28" height="28"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
        <p class="sim-fim__rotulo">Demonstração concluída</p>
        <h3 class="sim-fim__titulo" id="sim-fim-titulo">Pronto! Seu manual foi exportado.</h3>
        <p class="sim-fim__texto" data-fim-texto></p>
        <ol class="sim-fim__fluxo">
          <li>Criar o manual</li><li>Gravar os passos</li><li>Revisar no editor</li><li>Exportar</li>
        </ol>
        <div class="sim-fim__acoes">
          <button type="button" class="btn btn--primary" data-sim-reiniciar>Recomeçar demonstração</button>
          <a class="btn btn--ghost" href="#exemplos" data-fim-exemplos>Ver manuais de exemplo</a>
        </div>
      </div>
    </div>`);
  const fimEl = root.querySelector("[data-fim]");

  function renderFim() {
    const aberto = Boolean(s.fim);
    if (fimEl.hidden === !aberto) return;
    fimEl.hidden = !aberto;
    if (!aberto) return;
    fimEl.querySelector("[data-fim-texto]").textContent = s.fim;
    const caixa = fimEl.querySelector(".sim-fim__caixa");
    const r = caixa.getBoundingClientRect();
    const nav = (document.querySelector(".nav, header")?.getBoundingClientRect().bottom || 0) + 8;
    if (r.top < nav || r.bottom > innerHeight - 8) window.scrollBy({ top: r.top - nav - Math.max(0, (innerHeight - nav - r.height) / 2), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    fimEl.querySelector("[data-sim-reiniciar]").focus({ preventScroll: true });
  }

  function fecharFim() { s.fim = null; renderFim(); }
  fimEl.addEventListener("click", (e) => { if (e.target === fimEl || e.target.closest("[data-fim-fechar], [data-fim-exemplos]")) fecharFim(); });
  fimEl.addEventListener("keydown", (e) => { if (e.key === "Escape") fecharFim(); });

  function renderGuia() { guiaEl.textContent = guia(); renderFim(); agendarDica(); }


  function renderEtapas() {
    etapasEl.querySelectorAll("[data-etapa]").forEach((li) => {
      const n = Number(li.dataset.etapa);
      li.classList.toggle("is-feita", n < s.etapa);
      li.classList.toggle("is-atual", n === s.etapa);
      li.toggleAttribute("aria-current", n === s.etapa);
    });
  }

  function renderAbas() {
    abasEl.innerHTML = s.abas.map((a) => `
      <button type="button" class="aba${a.id === s.aba ? " is-ativa" : ""}${a.id === "app" && s.enviado && s.rota === "gerar" ? " is-destaque" : ""}" data-aba="${a.id}">
        <span class="aba__icone aba__icone--${a.tipo === "app" ? "docaju" : a.tipo === "nova" ? "nova" : "ufs"}" aria-hidden="true"></span>
        <span class="aba__titulo">${esc(a.tipo === "nova" ? "Nova guia" : a.titulo)}</span>
      </button>`).join("");
    urlEl.textContent = abaAtual().tipo === "nova" ? "" : abaAtual().url;
    urlEl.dataset.vazio = abaAtual().tipo === "nova" ? "Pesquise ou digite um URL" : "";
    extBtn.classList.toggle("is-destaque", s.etapa === 2 && !s.painel && abaAtual().tipo !== "nova" && !s.enviado);
    extBtn.setAttribute("aria-pressed", String(s.painel));
  }

  function render() {
    renderEtapas();
    renderPainel();
    renderAbas();
    renderPagina();
    renderGuia();
  }

  function renderPagina() {
    const a = abaAtual();
    paginaEl.dataset.tipo = a.tipo;
    medirEscala();
    if (a.tipo === "app") paginaEl.innerHTML = renderApp();
    else if (a.tipo === "nova") paginaEl.innerHTML = renderNovaAba();
    else if (a.tipo === "portal") montarPortal();
    else if (a.tipo === "sigaa") montarSigaa();
    agendarDica();
    if (a.tipo === "app" && s.toast) paginaEl.insertAdjacentHTML("beforeend", `<div class="app-toast app-toast--${s.toast.tipo}" role="status">${esc(s.toast.msg)}</div>`);
  }

  function navApp() {
    return `<header class="app-nav">
      <div class="app-nav__marcas"><img src="${ICONE("ufs-branco")}" alt="UFS" class="app-nav__ufs"><span class="app-nav__div"></span><img src="assets/brand/docaju-logo-white.png" alt="DocAju" class="app-nav__docaju"></div>
      <nav class="app-nav__itens">
        <span class="app-pill"><img src="${ICONE("painel")}" alt="">Painel de Manuais</span>
        <span class="app-pill${s.rota !== "workspace" ? " is-on" : ""}"><img src="${ICONE("gerar-manual")}" alt="">Gerar Manual</span>
        <span class="app-pill${s.rota === "workspace" ? " is-on" : ""}"><img src="${ICONE("workspaces")}" alt="">Workspaces</span>
      </nav>
      <img src="${ICONE("usuario")}" alt="" class="app-nav__user">
    </header>`;
  }

  function formatar(texto) {
    return esc(texto).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/(^|[^*])\*(?!\*)(.+?)\*(?!\*)/g, "$1<em>$2</em>").replace(/\n/g, "<br>");
  }

  function editorTexto(campo, rotulo, valor, placeholder) {
    const prev = s.preview?.[campo];
    return `<label class="app-label" for="sim-${campo}">${rotulo}</label>
      <div class="app-rich">
        <div class="app-rich__barra"><button type="button" data-fmt="**" data-campo="${campo}"><strong>Negrito</strong></button><button type="button" data-fmt="*" data-campo="${campo}"><em>Itálico</em></button><button type="button" class="app-rich__ver" data-preview="${campo}">${prev ? "Editar" : "Visualizar"}</button></div>
        ${prev ? `<div class="app-rich__preview">${formatar(valor) || `<span class="app-muted">${placeholder}</span>`}</div>` : `<textarea id="sim-${campo}" data-form="${campo}" placeholder="${placeholder}" rows="3">${esc(valor)}</textarea>`}
      </div>
      <p class="app-ajuda">Selecione o texto para formatar. Enter insere uma quebra de linha.</p>`;
  }

  function cabecalhoManual(edicao) {
    const f = edicao ? s.manual : s.form;
    return `<div class="app-card app-form">
      <input class="app-input" data-form="nome" value="${esc(f.nome)}" placeholder="Título" aria-label="Título">
      ${editorTexto("descricao", "Descrição", f.descricao, "Descrição")}
      ${editorTexto("conclusao", "Conclusão (opcional)", f.conclusao, "Conclusão (opcional)")}
      <button type="button" class="app-link" data-acao="contato">Adicionar Contatos+${f.contatos.length ? ` (${f.contatos.length})` : ""}</button>
      ${f.contatos.map((c, i) => `<p class="app-contato">${esc(c)} <button type="button" data-remover-contato="${i}" aria-label="Remover contato">×</button></p>`).join("")}
      ${s.addContato ? `<div class="app-inline"><input class="app-input app-input--sm" data-novo="contato" placeholder="Ex.: Secretaria do curso: (79) 3194-0000"><button type="button" class="app-btn" data-acao="salvar-contato">Adicionar</button></div>` : ""}
      <button type="button" class="app-link" data-acao="tag">Adicionar Tag +</button>
      <div class="app-tags">${f.tags.map((t, i) => `<span class="app-tag" style="--tag:${t.cor}">${esc(t.nome)}<button type="button" data-remover-tag="${i}" aria-label="Remover tag">×</button></span>`).join("")}</div>
      ${s.addTag ? `<div class="app-inline"><input class="app-input app-input--sm" data-novo="tag" placeholder="Nome da tag" maxlength="20"><button type="button" class="app-btn" data-acao="salvar-tag">Adicionar</button></div>` : ""}
      <label class="app-label">Onde Salvar ?</label>
      <div class="app-select">${esc(f.workspace)}<span aria-hidden="true">⌄</span></div>
      <p class="app-ajuda">${edicao ? "Você pode mudar o manual de lugar escolhendo outra opção." : "Manuais privados ficam disponíveis somente na sua área pessoal."}</p>
      <div class="app-form__acoes">
        <button type="button" class="app-btn" data-acao="iniciar">Iniciar Captura de Tela</button>
        <button type="button" class="app-btn app-btn--salvar" data-acao="salvar">Salvar</button>
      </div>
    </div>`;
  }

  function cartaoPasso(p, i) {
    const editando = s.editandoPasso === p.id;
    return `<article class="app-passo" data-passo="${p.id}">
      <div class="app-passo__topo">
        <span class="app-passo__n">${i + 1}</span>
        ${editando ? `<input class="app-input app-input--passo" data-texto-passo value="${esc(p.text)}" aria-label="Texto do passo ${i + 1}">` : `<p class="app-passo__texto">${esc(p.text)}</p>`}
        <div class="app-passo__acoes">
          ${editando ? `<button type="button" class="app-txt" data-salvar-passo>Salvar</button><button type="button" class="app-txt app-txt--cinza" data-cancelar-passo>Cancelar</button>` : `
            <button type="button" data-editar-passo title="Editar"><img src="${ICONE("editar")}" alt="Editar"></button>
            <button type="button" data-notas-passo title="Adicionar Notas"><img src="${ICONE("anotacao")}" alt="Adicionar notas">${p.anotacoes.length ? `<span class="app-passo__qtd">${p.anotacoes.length}</span>` : ""}</button>
            <button type="button" data-excluir-passo title="Excluir passo"><img src="${ICONE("excluir")}" alt="Excluir passo"></button>`}
        </div>
      </div>
      <img src="${p.screenshot}" alt="Captura do passo ${i + 1}" class="app-passo__img" loading="lazy">
    </article>`;
  }

  function cartaoManual(m, proprio) {
    const tags = (m.tags || []).map((t) => `<span class="app-tag app-tag--fixa" style="--tag:${t.cor}">${esc(t.nome)}</span>`).join("");
    const editor = proprio ? "Você" : (m.editor || "Equipe DocAju").split(" ")[0];
    return `<article class="app-mcard${proprio ? " is-novo" : ""}">
      <div class="app-mcard__thumb"><img src="${proprio ? m.steps[0]?.screenshot || "assets/demo/sem-captura.png" : m.capa}" alt="" loading="lazy">
        <div class="app-mcard__icones">
          <button type="button" title="Versões"><img src="${ICONE("versoes")}" alt="Versões"></button>
          <button type="button" title="Editar"><img src="${ICONE("editar")}" alt="Editar"></button>
          <button type="button" title="Exportar" class="${proprio && !s.exportado ? "is-destaque" : ""}" data-exportar="${proprio ? "proprio" : m.slug}"><img src="${ICONE("exportar")}" alt="Exportar"></button>
          <button type="button" title="Excluir"><img src="${ICONE("excluir")}" alt="Excluir"></button>
        </div>
      </div>
      <div class="app-mcard__corpo">
        <h4>${esc(m.nome)}</h4>
        <p>${esc(m.descricao)}</p>
        <div class="app-tags">${tags}</div>
        <p class="app-mcard__editor"><span>${esc(editor.slice(0, 2).toUpperCase())}</span>Editado por ${esc(editor)}</p>
        <p class="app-mcard__data">Criado em ${proprio ? hoje() : new Date(m.criadoEm).toLocaleDateString("pt-BR")}</p>
      </div>
    </article>`;
  }

  function renderApp() {
    let corpo = "";
    if (s.rota === "gerar") corpo = `<main class="app-main">${cabecalhoManual(false)}</main>`;
    if (s.rota === "editor") {
      corpo = `<main class="app-main">${cabecalhoManual(true)}
        ${s.manual.steps.length ? s.manual.steps.map(cartaoPasso).join("") : `<div class="app-vazio"><p>Este manual ainda não possui passos.</p><p>Inicie uma captura para adicionar passos ao manual.</p></div>`}
      </main>`;
    }
    if (s.rota === "workspace") {
      const exemplos = window.DOCAJU_MANUAIS || [];
      corpo = `<main class="app-main app-main--ws">
        <h3 class="app-ws__titulo">Manuais da UFS</h3>
        <p class="app-ws__desc">Exemplos de manuais criados com o DocAju</p>
        <span class="app-ws__membros">Membros</span>
        <div class="app-busca">Procure um manual pelo nome, tag ou descrição...</div>
        <div class="app-grid">${cartaoManual(s.manual, true)}${exemplos.map((m) => cartaoManual(m, false)).join("")}</div>
      </main>`;
    }
    return `<div class="app" data-app>${navApp()}${corpo}${renderModal()}</div>`;
  }

  function renderModal() {
    if (!s.modal) return "";
    let conteudo = "";
    if (s.modal === "aviso") conteudo = `<h4 class="app-modal__titulo">Aviso Sobre Coleta de Dados</h4>
      <p class="app-modal__texto">Ressaltamos que os dados coletados (incluindo interações e capturas de tela) são de responsabilidade do próprio usuário</p>
      <button type="button" class="app-btn app-btn--largo" data-acao="prosseguir">Prosseguir</button>`;
    if (s.modal === "novaAba") conteudo = `<h4 class="app-modal__titulo">Iniciar Captura de Tela</h4>
      <button type="button" class="app-btn-nova" data-acao="nova-aba"><img src="${ICONE("gerar-manual")}" alt="">Nova Aba</button>`;
    if (s.modal === "versao") conteudo = `<h4 class="app-modal__titulo app-modal__titulo--azul">Salvar nova versão</h4>
      <p class="app-modal__texto app-modal__texto--sm">Informe um título que descreva as alterações realizadas.</p>
      <input class="app-input app-input--quadrado" data-titulo-versao placeholder="Ex.: Atualização do fluxo de cadastro" value="Revisão dos passos">
      <p class="app-erro" data-erro-versao hidden>Informe um título para a versão.</p>
      <div class="app-modal__acoes"><button type="button" class="app-btn-ghost" data-fechar>Cancelar</button><button type="button" class="app-btn app-btn--quadrado" data-acao="salvar-versao">Salvar versão</button></div>`;
    if (s.modal === "notas") {
      const p = s.manual.steps.find((x) => x.id === s.notasPasso);
      conteudo = `<h4 class="app-modal__titulo app-modal__titulo--azul">Anotações do passo</h4>
        ${p.anotacoes.map((a, i) => `<div class="app-nota">${formatar(a.conteudo)}<button type="button" data-remover-nota="${i}" aria-label="Excluir anotação">×</button></div>`).join("")}
        <textarea class="app-textarea" data-nova-nota rows="3" placeholder="Nova anotação"></textarea>
        <p class="app-erro" data-erro-nota hidden>Digite uma anotação antes de salvar.</p>
        <div class="app-modal__acoes"><button type="button" class="app-btn-ghost" data-fechar>Fechar</button><button type="button" class="app-btn app-btn--quadrado" data-acao="salvar-nota">Salvar</button></div>`;
    }
    if (s.modal === "excluir") conteudo = `<h4 class="app-modal__titulo">Excluir passo</h4>
      <p class="app-modal__texto app-modal__texto--sm">O print, o texto e as anotações vinculadas a este passo poderão ser removidos.</p>
      <div class="app-modal__acoes"><button type="button" class="app-btn-ghost" data-fechar>Cancelar</button><button type="button" class="app-btn app-btn--perigo" data-acao="confirmar-exclusao">Deletar Passo</button></div>`;
    if (s.modal === "exportar") conteudo = `<h4 class="app-modal__titulo app-modal__titulo--azul">Escolha o Formato de Exportação</h4>
      <p class="app-modal__texto app-modal__texto--sm">Baixe o manual em PDF, Slides (PPTX) ou Markdown com imagens (.zip).</p>
      <div class="app-export">
        <button type="button" class="app-btn-export" data-formato="pdf">${s.gerando === "pdf" ? "Gerando PDF..." : "PDF"}</button>
        <button type="button" class="app-btn-export" data-formato="pptx">${s.gerando === "pptx" ? "Gerando slides..." : "Slides (PPTX)"}</button>
        <button type="button" class="app-btn-export" data-formato="md">${s.gerando === "md" ? "Gerando Markdown..." : "Markdown (.zip)"}</button>
      </div>
      ${s.gerando ? `<p class="app-modal__status" role="status">Preparando o arquivo. Aguarde...</p>` : ""}
      ${s.erroExport ? `<p class="app-erro">${esc(s.erroExport)}</p>` : ""}
      <p class="app-modal__nota">O Markdown inclui o arquivo .md e a pasta de imagens em um ZIP. Extraia tudo antes de abrir.</p>
      <button type="button" class="app-modal__x" data-fechar aria-label="Fechar">×</button>`;
    return `<div class="app-overlay" data-overlay><div class="app-modal" role="dialog" aria-modal="true">${conteudo}</div></div>`;
  }

  function renderNovaAba() {
    return `<div class="nova">
      <div class="nova__busca">
        <span class="nova__lupa" aria-hidden="true"></span>
        <span class="nova__campo">Pesquise ou digite um URL</span>
      </div>
      <button type="button" class="nova__sugestao" data-abrir-portal>
        <span class="aba__icone aba__icone--ufs" aria-hidden="true"></span>
        <span><strong>www.ufs.br</strong> — Portal UFS</span>
      </button>
    </div>`;
  }

  function medirEscala(ajustar) {
    const w = paginaEl.clientWidth;
    escala = ajustar && celular() ? w / VP.width : Math.max(w / VP.width, celular() ? 0.42 : 0.3);
    root.style.setProperty("--esc", escala);
  }

  function montarPortal() {
    medirEscala(true);
    const alturaVisivel = VP.height * escala;
    paginaEl.innerHTML = `<div class="pg-scroll" tabindex="0" aria-label="Página do Portal UFS">
      <div class="pg-cab" style="height:${PORTAL.cabecalho * escala}px;background-image:url(${PORTAL.src});background-size:${PORTAL.w * escala}px auto;width:${PORTAL.w * escala}px"></div>
      <div class="pg-folha" style="width:${PORTAL.w * escala}px;height:${PORTAL.h * escala}px;margin-top:${-PORTAL.cabecalho * escala}px">
        <img src="${PORTAL.src}" alt="Portal UFS" draggable="false">
        <button type="button" class="pg-alvo${s.gravando ? " is-guia" : ""}" data-alvo="sigaa" style="left:${LINK_SIGAA.x * escala}px;top:${LINK_SIGAA.y * escala}px;width:${LINK_SIGAA.w * escala}px;height:${LINK_SIGAA.h * escala}px" aria-label="Acadêmico (SIGAA)"></button>
      </div>
    </div>`;
    paginaEl.style.setProperty("--altura-pagina", `${alturaVisivel}px`);
    const sc = $(".pg-scroll", paginaEl);
    if (s.portalFracao) { ignorarRolagemAte = performance.now() + 250; sc.scrollTop = s.portalFracao * (sc.scrollHeight - sc.clientHeight); }
    sc.addEventListener("scroll", () => {
      s.portalFracao = fracaoPortal(sc);
      if (performance.now() < ignorarRolagemAte) return;
      clearTimeout(timerRolagem);
      timerRolagem = setTimeout(() => {
        const y = rolagemPortal();
        const anterior = s.ultimaRolagem ?? 0;
        s.ultimaRolagem = y;
        registrar({ type: "scroll", scrollX: Math.round(sc.scrollLeft / escala), scrollY: y, anterior });
      }, 300);
    }, { passive: true });
  }

  function montarSigaa() {
    medirEscala();
    const campo = (k) => { const c = CAMPOS[k]; return `left:${c.x * escala}px;top:${c.y * escala}px;width:${c.w * escala}px;height:${c.h * escala}px;font-size:${11.2 * escala}px`; };
    paginaEl.innerHTML = `<div class="pg-scroll pg-scroll--sigaa" tabindex="-1">
      <div class="pg-folha" style="width:${VP.width * escala}px;height:${VP.height * escala}px">
        <img src="${SIGAA.src}" alt="Tela de entrada do SIGAA" draggable="false">
        <input class="pg-campo" data-campo="usuario" style="${campo("usuario")}" value="${esc(s.sigaa.usuario)}" autocomplete="off" spellcheck="false" aria-label="Usuário">
        <input class="pg-campo" data-campo="senha" type="password" style="${campo("senha")}" value="${esc(s.sigaa.senha)}" autocomplete="new-password" aria-label="Senha">
        <button type="button" class="pg-alvo pg-alvo--entrar${s.gravando && !s.fimRoteiro ? " is-guia" : ""}" data-alvo="entrar" style="${campo("entrar")}" aria-label="Entrar"></button>
      </div>
    </div>
    ${s.fimRoteiro ? `<div class="pg-fim"><p><strong>Fim do roteiro.</strong> No uso real, o SIGAA abriria a sua área. Agora finalize a captura no painel do DocAju.</p></div>` : ""}`;
    const sc = $(".pg-scroll", paginaEl);
    if (celular()) sc.scrollLeft = (CAMPOS.usuario.x - 140) * escala;
  }

  function cartaoExtensao(p, i) {
    const editando = s.editandoExt === p.id;
    return `<div class="ext-card${s.novoPasso === p.id ? " is-novo" : ""}${s.passoAtualizado === p.id ? " is-atualizado" : ""}" data-ext-passo="${p.id}">
      <div class="ext-card__topo">
        <span class="ext-card__n">${i + 1}</span>
        ${editando ? `<input class="ext-card__input" data-ext-texto value="${esc(p.text)}" aria-label="Texto do passo">` : `<p class="ext-card__texto">${esc(p.text)}</p>`}
        <div class="ext-card__acoes">
          ${editando ? `<button type="button" class="ext-txt" data-ext-salvar>Salvar</button><button type="button" class="ext-txt ext-txt--cinza" data-ext-cancelar>Cancelar</button>`
            : `<button type="button" data-ext-editar aria-label="Editar"><img src="${ICONE("editar")}" alt="editar"></button><button type="button" data-ext-excluir aria-label="Apagar"><img src="${ICONE("excluir")}" alt="apagar"></button>`}
        </div>
      </div>
      <img src="${p.screenshot}" alt="Print do passo ${i + 1}" class="ext-card__img">
    </div>`;
  }

  function renderPainel(novo, atualizado) {
    if (painelEl.hidden === s.painel) painelEl.hidden = !s.painel;
    root.classList.toggle("com-painel", s.painel);
    agendarDica();
    if (!s.painel) return;
    s.novoPasso = atualizado ? null : novo;
    s.passoAtualizado = atualizado ? novo : null;
    painelEl.innerHTML = `<div class="painel__cab"><span>DocAju - Gerador de Manuais</span><button type="button" data-fechar-painel aria-label="Fechar painel">×</button></div>
      <div class="painel__conteudo">
        <img src="assets/brand/docaju-logo.png" alt="DocAju" class="painel__logo">
        <button type="button" class="ext-btn${s.gravando ? " is-gravando" : ""}" data-ext-captura>${s.gravando ? "Finalizar Captura" : "Iniciar Captura"} <img src="${ICONE(s.gravando ? "stop" : "play")}" alt="" class="ext-btn__icone"></button>
        <button type="button" class="ext-enviar" data-ext-enviar ${s.enviando || s.enviado || !s.passos.length ? "disabled" : ""}>${s.enviando ? "Salvando..." : "Enviar passos para o DocAju"}</button>
        ${s.msgPainel ? `<p class="ext-msg">${esc(s.msgPainel)}</p>` : ""}
        <div class="ext-lista">${s.passos.length ? s.passos.map(cartaoExtensao).join("") : `<img src="assets/demo/sem-captura.png" alt="Inicie a captura e interaja com a tela para gravar suas ações" class="ext-vazio">`}</div>
      </div>`;
    if (novo) {
      rolouPara = "";
      const el = painelEl.querySelector(`[data-ext-passo="${novo}"]`);
      el?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
    renderAbas();
  }

  function flushInput() {
    clearTimeout(timerInput);
    if (!inputPendente) return;
    const sig = JSON.stringify({ selector: inputPendente.element.id, value: inputPendente.value, isSensitive: inputPendente.isSensitive });
    const ev = inputPendente;
    inputPendente = null;
    if (sig !== ultimaAssinatura) { ultimaAssinatura = sig; registrar(ev); }
  }

  function posicaoClique(e, alvo, area) {
    const r = paginaEl.getBoundingClientRect();
    if (e.clientX === 0 && e.clientY === 0) return { x: Math.round(area.x + area.w / 2), y: Math.round(area.y + area.h / 2) };
    const sc = $(".pg-scroll", paginaEl);
    return { x: Math.round((e.clientX - r.left + sc.scrollLeft) / escala), y: Math.round((e.clientY - r.top + sc.scrollTop) / escala) };
  }

  function lerFormulario() {
    const alvo = s.rota === "editor" ? s.manual : s.form;
    paginaEl.querySelectorAll("[data-form]").forEach((el) => { alvo[el.dataset.form] = el.value; });
    return alvo;
  }

  function slug(t) { return t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "manual"; }

  function baixar(blob, nome) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = nome; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function script(src, global) {
    if (window[global]) return Promise.resolve(window[global]);
    return new Promise((ok, erro) => { const el = document.createElement("script"); el.src = src; el.onload = () => ok(window[global]); el.onerror = () => erro(new Error("Não foi possível carregar o gerador de arquivos.")); document.head.append(el); });
  }

  function literalMd(v) { return v.replace(/\s+/g, " ").trim().replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/([\\`*_{}\[\]()#+.!|~-])/g, "\\$1"); }
  function txt(v) { return (v ?? "").replace(/\r\n?/g, "\n").trim(); }

  function manualParaMarkdown(m, imagens) {
    const blocos = [`# ${literalMd(m.nome) || "Manual"}`];
    if (m.versaoAtual != null) blocos.push(`**Versão:** ${m.versaoAtual}`);
    if (txt(m.descricao)) blocos.push("## Descrição", txt(m.descricao));
    const tags = [...new Set((m.tags || []).map((t) => txt(t.nome)).filter(Boolean))];
    if (tags.length) blocos.push(`**Tags:** ${tags.map(literalMd).join(", ")}`);
    m.steps.forEach((p, i) => {
      blocos.push(`## Passo ${i + 1}`);
      const c = txt(p.text) || txt(p.title);
      if (c) blocos.push(c);
      if (txt(p.url)) blocos.push(`[Abrir página](<${new URL(p.url).href}>)`);
      if (p.screenshot) blocos.push(imagens.has(i) ? `![Captura do passo ${i + 1}](<${imagens.get(i)}>)` : "*Captura não incluída: exporte o pacote Markdown com a pasta de imagens.*");
      const notas = p.anotacoes.map((n) => txt(n.conteudo)).filter(Boolean);
      if (notas.length) blocos.push("### Anotações", ...notas);
    });
    const contatos = [...new Set((m.contatos || []).map(txt).filter(Boolean))];
    if (txt(m.conclusao) || contatos.length) {
      blocos.push("## Conclusão");
      if (txt(m.conclusao)) blocos.push(txt(m.conclusao));
      if (contatos.length) blocos.push("Restou alguma dúvida? Então entre em contato com:", contatos.map((c) => `- ${literalMd(c)}`).join("\n"));
    }
    return blocos.join("\n\n") + "\n";
  }

  function paraPng(dataUrl) {
    return carregar(dataUrl).then((img) => {
      const c = document.createElement("canvas");
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      c.getContext("2d").drawImage(img, 0, 0);
      return new Promise((ok) => c.toBlob(ok, "image/png"));
    });
  }

  async function exportarMarkdown(m) {
    const JSZip = await script("https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js", "JSZip");
    const zip = new JSZip();
    zip.folder("imagens");
    const caminhos = new Map();
    for (const [i, p] of m.steps.entries()) {
      const caminho = `imagens/passo-${String(i + 1).padStart(3, "0")}.png`;
      zip.file(caminho, await paraPng(p.screenshot));
      caminhos.set(i, caminho);
    }
    zip.file("manual.md", manualParaMarkdown(m, caminhos));
    zip.file("LEIA-ME.txt", "Exportação Markdown do DocAju\n\nExtraia todo o ZIP antes de abrir manual.md.\nMantenha manual.md ao lado da pasta imagens.\nNo VS Code, abra manual.md e pressione Ctrl+Shift+V para visualizar o manual com as capturas.\nAo compartilhar, envie o ZIP completo.\n");
    baixar(await zip.generateAsync({ type: "blob", compression: "DEFLATE", compressionOptions: { level: 6 } }), `manual-${slug(m.nome)}-markdown.zip`);
  }

  function quebrar(valor, largura, fonte) {
    const limite = largura * 72 / fonte;
    const medir = (c) => /[MW@#%]/.test(c) ? 1.05 : /[\s.,:;!il|']/u.test(c) ? 0.36 : c.codePointAt(0) > 0x2fff ? 1.15 : 0.68;
    const linhas = [];
    let linha = [], w = 0;
    for (const c of Array.from(valor.replace(/\r\n?/g, "\n").replace(/\*\*|\*/g, ""))) {
      if (c === "\n") { linhas.push(linha); linha = []; w = 0; continue; }
      if (w + medir(c) > limite && linha.length) {
        const esp = linha.lastIndexOf(" ");
        if (esp > linha.length / 2) { linhas.push(linha.slice(0, esp + 1)); linha = linha.slice(esp + 1); } else { linhas.push(linha); linha = []; }
        w = linha.reduce((t, x) => t + medir(x), 0);
      }
      linha.push(c); w += medir(c);
    }
    linhas.push(linha);
    return linhas.map((l) => l.join(""));
  }

  async function exportarSlides(m) {
    const Pptx = await script("https://cdn.jsdelivr.net/npm/pptxgenjs@4.0.1/dist/pptxgen.bundle.js", "PptxGenJS");
    const pptx = new Pptx();
    pptx.layout = "LAYOUT_WIDE";
    pptx.author = "DocAju"; pptx.subject = "Manual de usuário"; pptx.title = m.nome; pptx.company = "DocAju";
    pptx.theme = { headFontFace: "Arial", bodyFontFace: "Arial" };
    let n = 0;
    const pagina = (titulo) => {
      n++;
      const sl = pptx.addSlide();
      sl.background = { color: "FFFFFF" };
      if (titulo) sl.addText(titulo, { x: 0.65, y: 0.55, w: 12, h: 0.7, fontSize: 35, bold: true, color: "034EA2", margin: 0 });
      sl.addText("DocAju", { x: 0.65, y: 7.02, w: 2, h: 0.25, fontSize: 11, color: "034EA2", margin: 0 });
      sl.addText(String(n), { x: 11.65, y: 7.02, w: 1, h: 0.25, align: "right", fontSize: 11, color: "6B7280", margin: 0 });
      return sl;
    };
    const linhas = (sl, conteudo, y, tam = 22, esp = 0.4, centro = false) => conteudo.forEach((t, i) => { if (t) sl.addText(t, { x: 0.65, y: y + i * esp, w: 12, h: esp, fontSize: tam, fontFace: "Arial", color: "374151", margin: 0, valign: "middle", align: centro ? "center" : "left", lang: "pt-BR" }); });
    const paginasTexto = (titulo, conteudo) => { for (let o = 0; o < conteudo.length; o += 12) linhas(pagina(o ? `${titulo} — continuação` : titulo), conteudo.slice(o, o + 12), 1.6); };
    const capa = pagina();
    capa.addText("MANUAL DE USUÁRIO", { x: 0.65, y: 1.05, w: 12, h: 0.45, fontSize: 20, color: "034EA2", margin: 0 });
    quebrar(m.nome || "Manual", 12, 50).slice(0, 5).forEach((t, i) => capa.addText(t, { x: 0.65, y: 2 + i * 0.8, w: 12, h: 0.8, fontSize: 50, bold: true, color: "034EA2", margin: 0 }));
    if (m.versaoAtual != null) capa.addText(`Versão ${m.versaoAtual}`, { x: 0.65, y: 6, w: 12, h: 0.4, fontSize: 16, color: "034EA2", align: "center", margin: 0 });
    if (txt(m.descricao)) paginasTexto("Descrição", quebrar(m.descricao, 12, 22));
    for (const [i, p] of m.steps.entries()) {
      const titulo = `Passo ${i + 1}`;
      const conteudo = quebrar(txt(p.text) || "Passo sem descrição", 12, 18);
      const sl = pagina(titulo);
      linhas(sl, conteudo.slice(0, 3), 1.45, 18, 0.34);
      const img = await carregar(p.screenshot);
      const esc2 = Math.min(12 / img.naturalWidth, 3.85 / img.naturalHeight);
      const w = img.naturalWidth * esc2, h = img.naturalHeight * esc2;
      sl.addImage({ data: p.screenshot.replace(/^data:/, ""), x: 0.65 + (12 - w) / 2, y: 2.75 + (3.85 - h) / 2, w, h, altText: `Captura do ${titulo.toLowerCase()}` });
      for (let o = 3; o < conteudo.length; o += 13) linhas(pagina(`${titulo} — continuação`), conteudo.slice(o, o + 13), 1.6, 18, 0.36);
      const notas = p.anotacoes.map((a) => a.conteudo).filter((t) => t?.trim());
      if (notas.length) paginasTexto(`${titulo} — anotações`, quebrar(notas.join("\n\n"), 12, 22));
    }
    const conclusao = txt(m.conclusao) ? quebrar(m.conclusao, 12, 22) : [];
    const contatos = [...new Set((m.contatos || []).map((c) => c.trim()).filter(Boolean))];
    const linhasContato = contatos.length ? quebrar(contatos.join("\n"), 12, 18) : [];
    if (!contatos.length) { if (conclusao.length) paginasTexto("Conclusão", conclusao); }
    else {
      const juntos = conclusao.length <= 6 && linhasContato.length <= 5;
      if (!juntos) paginasTexto("Conclusão", conclusao);
      for (let o = 0; o < linhasContato.length; o += 10) {
        const sl = pagina(juntos ? (conclusao.length ? "Conclusão" : "") : o ? "Contatos — continuação" : (conclusao.length ? "Conclusão — contatos" : "Contatos"));
        if (juntos) linhas(sl, conclusao, 1.6);
        const grupo = linhasContato.slice(o, o + (juntos ? 5 : 10));
        const inicio = 6.55 - grupo.length * 0.34;
        sl.addText("Restou alguma dúvida? Então entre em contato com:", { x: 0.65, y: inicio - 0.55, w: 12, h: 0.4, fontSize: 18, bold: true, color: "034EA2", align: "center", margin: 0 });
        linhas(sl, grupo, inicio, 18, 0.34, true);
      }
    }
    await pptx.writeFile({ fileName: `manual-${slug(m.nome)}.pptx` });
  }

  function htmlPdf(m) {
    const passos = m.steps.map((p, i) => `<div class="passos"><p id="numero-passo"><span class="numero">${i + 1}</span><strong>Passo ${i + 1}</strong></p>
      <p class="descricao-passo">${esc(p.text)}</p><img id="print" src="${p.screenshot}" alt="Captura do passo ${i + 1}">
      ${p.anotacoes.length ? `<div class="anotacoes"><p></p>${p.anotacoes.map((a) => `<div class="anotacao">${formatar(a.conteudo)}</div>`).join("")}</div>` : ""}</div>`).join("");
    const contatos = m.contatos.filter((c) => c.trim());
    const fim = txt(m.conclusao) || contatos.length ? `<div class="pagina" id="pagina-conclusao">${txt(m.conclusao) ? `<h1>Conclusão</h1><div class="conclusao-texto">${formatar(m.conclusao)}</div>` : ""}${contatos.length ? `<div class="contatos"><p>Restou alguma dúvida? Então entre em contato com:</p>${contatos.map((c) => `<p>${esc(c)}</p>`).join("")}</div>` : ""}</div>` : "";
    return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(m.nome)}</title><link href="https://fonts.googleapis.com/css2?family=Ubuntu:wght@400;700&display=swap" rel="stylesheet"><style>
      @page{size:A4;margin:20mm 15mm}body{margin:0;font-family:"Ubuntu",sans-serif;line-height:1.5}.pagina{width:100%;box-sizing:border-box;page-break-after:always}
      #pagina-titulo,#pagina-conclusao{min-height:257mm}#pagina-titulo{color:#034EA2;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center}
      #texto-titulo{flex:1;display:flex;flex-direction:column;justify-content:center}#texto-titulo h1{margin:0 0 8mm;line-height:1.2;color:#034EA2}#texto-titulo p{margin:0;line-height:1.6}
      #logo{width:150px;height:auto;margin:0 auto 20px}#logo-container{margin-top:auto;padding-bottom:10mm}#print{display:block;width:180mm;max-width:100%;max-height:200mm;object-fit:contain;height:auto;margin:8mm auto 0}
      .passos{margin-bottom:8mm;padding:0;break-inside:avoid;page-break-inside:avoid}#numero-passo{display:flex;align-items:center;gap:8px;margin:0 0 3mm;font-size:14px;font-weight:700;color:#034EA2;line-height:1.3}
      #numero-passo .numero{width:24px;height:24px;display:inline-flex;align-items:center;justify-content:center;background:#034EA2;color:#fff;border-radius:6px;font-size:12px;font-weight:700}
      .passos p{margin:0 0 4mm;line-height:1.6;text-align:justify;font-size:12px}.descricao{margin-bottom:8mm;font-size:12px;line-height:1.6;text-align:justify}#h1-descricao{margin:0 0 4mm;color:#034EA2;font-size:16px;line-height:1.3}
      img{display:block;max-width:100%;height:auto;margin:4mm auto 0}.anotacoes{margin-top:3mm}.anotacao{margin-bottom:2mm;font-size:12px;line-height:1.4;text-align:justify}.pagina:last-child{page-break-after:auto}
      #pagina-conclusao{display:flex;flex-direction:column}#pagina-conclusao h1{color:#034EA2;font-size:22px}.conclusao-texto{font-size:14px}.contatos{margin-top:auto;padding-top:12mm;text-align:center;font-size:13px}.contatos p{margin:2mm 0}
      </style></head><body>
      <div class="pagina" id="pagina-titulo"><div id="texto-titulo"><h1>${esc(m.nome)}</h1><p class="versao">Versão: ${m.versaoAtual}</p></div><div id="logo-container"><img alt="" id="logo" src="${new URL("assets/brand/ufs-horizontal.png", location.href).href}"></div></div>
      <div class="pagina" id="pagina-passos"><strong><p id="h1-descricao">Descrição</p></strong>${txt(m.descricao) ? `<p class="descricao">${formatar(m.descricao)}</p>` : ""}${passos}</div>${fim}
      </body></html>`;
  }

  function exportarPdf(m) {
    return new Promise((ok) => {
      const frame = document.createElement("iframe");
      frame.className = "sim-print";
      frame.setAttribute("aria-hidden", "true");
      document.body.append(frame);
      frame.onload = () => {
        const doc = frame.contentDocument;
        const pronto = () => { frame.contentWindow.focus(); frame.contentWindow.print(); ok(); setTimeout(() => frame.remove(), 60000); };
        Promise.all([...doc.images].map((i) => i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; }))).then(() => (doc.fonts?.ready || Promise.resolve()).then(pronto));
      };
      frame.srcdoc = htmlPdf(m);
    });
  }

  async function exportar(formato) {
    if (s.gerando) return;
    const nomes = { pdf: "PDF", pptx: "Slides (PPTX)", md: "Markdown (.zip)" };
    if (s.exportAlvo !== "proprio") {
      const ex = (window.DOCAJU_MANUAIS || []).find((m) => m.slug === s.exportAlvo);
      if (ex) { const a = document.createElement("a"); a.href = ex.arquivos[formato]; a.download = ""; document.body.append(a); a.click(); a.remove(); }
      s.modal = null;
      toast(`Download do manual em ${nomes[formato]} iniciado.`);
      renderGuia();
      return;
    }
    s.gerando = formato; s.erroExport = ""; renderPagina();
    let concluiu = false;
    try {
      if (formato === "md") await exportarMarkdown(s.manual);
      if (formato === "pptx") await exportarSlides(s.manual);
      if (formato === "pdf") await exportarPdf(s.manual);
      s.exportado = true;
      s.modal = null;
      concluiu = true;
    } catch (e) {
      s.erroExport = e instanceof Error ? e.message : "Erro ao exportar o manual.";
    } finally {
      s.gerando = null;
      const n = s.manual.steps.length, passos = n === 1 ? "o passo" : `os ${n} passos`;
      if (concluiu) s.fim = formato === "pdf" ? `O PDF com ${passos} que você gravou foi enviado para a janela de impressão. Escolha Salvar como PDF para guardar o arquivo.` : `O arquivo em ${nomes[formato]} com ${passos} que você gravou foi baixado.`;
      renderPagina();
      renderGuia();
    }
  }

  function irParaEditor() {
    clearTimeout(timerEditor);
    s.rota = "editor";
    s.painel = false;
    s.abas[0].url = `${APP_URL}/generateManual/${s.manualId}`;
    s.aba = "app";
    etapa(3);
    render();
    const app = paginaEl.querySelector(".app"), primeiro = paginaEl.querySelector(".app-passo");
    if (app && primeiro) app.scrollTo({ top: primeiro.offsetTop - 72, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }

  root.addEventListener("click", async (e) => {
    const t = e.target.closest("button, [data-aba]");
    if (!t || !root.contains(t)) return;

    if (t.dataset.aba) {
      if (t.dataset.aba === "app" && s.enviado && s.rota === "gerar") { irParaEditor(); return; }
      s.aba = t.dataset.aba; render(); return;
    }
    if (t.matches("[data-ext]")) {
      if (abaAtual().tipo === "app" && !s.painel && s.etapa < 2) return;
      s.painel = !s.painel; render(); return;
    }
    if (t.matches("[data-fechar-painel]")) { s.painel = false; render(); return; }
    if (t.matches("[data-sim-reiniciar]")) { rolouPara = ""; rolouJanela = ""; clearTimeout(timerEditor); clearTimeout(timerRolagem); clearTimeout(timerInput); inputPendente = null; s = inicial(); ultimaAssinatura = ""; render(); return; }
    if (t.matches("[data-abrir-portal]")) { abrirAba({ id: abaAtual().id, titulo: PORTAL.titulo, url: PORTAL.url, tipo: "portal" }); return; }

    if (t.matches("[data-ext-captura]")) {
      if (s.gravando) { flushInput(); s.gravando = false; s.msgPainel = "Captura finalizada. Revise os passos antes de salvar."; }
      else { clearTimeout(timerEditor); s.gravando = true; s.passos = []; s.msgPainel = ""; s.enviado = false; s.fimRoteiro = false; ultimaAssinatura = ""; s.ultimaRolagem = abaAtual().tipo === "portal" ? rolagemPortal() : 0; }
      render(); return;
    }
    if (t.matches("[data-ext-enviar]")) {
      if (!s.passos.length) { s.msgPainel = "Nenhum passo capturado para salvar."; renderPainel(); return; }
      s.enviando = true; s.msgPainel = ""; renderPainel();
      await new Promise((r) => setTimeout(r, 900));
      const f = s.form;
      s.manual = { nome: f.nome, descricao: f.descricao, conclusao: f.conclusao, contatos: [...f.contatos], tags: [...f.tags], workspace: f.workspace, versaoAtual: 1, versoes: [{ numero: 1, titulo: "Versão Inicial" }], steps: s.passos.map((p) => ({ ...p, anotacoes: [] })) };
      s.manualId = uuid();
      s.enviando = false; s.enviado = true; s.gravando = false;
      s.msgPainel = `Passos salvos com sucesso no manual: ${f.nome}`;
      render();
      const enviadoEm = s.manualId;
      timerEditor = setTimeout(() => { if (s.enviado && s.rota === "gerar" && s.manualId === enviadoEm) irParaEditor(); }, 1800);
      return;
    }
    const extCard = t.closest("[data-ext-passo]");
    if (extCard) {
      const id = extCard.dataset.extPasso;
      if (t.matches("[data-ext-excluir]")) { s.passos = s.passos.filter((p) => p.id !== id); renderPainel(); renderGuia(); }
      if (t.matches("[data-ext-editar]")) { s.editandoExt = id; renderPainel(); painelEl.querySelector("[data-ext-texto]")?.focus(); }
      if (t.matches("[data-ext-cancelar]")) { s.editandoExt = null; renderPainel(); }
      if (t.matches("[data-ext-salvar]")) { const v = painelEl.querySelector("[data-ext-texto]").value.trim(); if (v) { Object.assign(s.passos.find((p) => p.id === id), { text: v, editado: true }); s.editandoExt = null; renderPainel(); } }
      return;
    }

    if (t.matches("[data-alvo='sigaa']")) {
      const pos = posicaoClique(e, t, LINK_SIGAA);
      const fatia = Math.max(0, Math.min(PORTAL.h - VP.height, pos.y - PORTAL.cabecalho - 20, Math.max(rolagemPortal(), pos.y - VP.height + 60)));
      await registrar({ type: "click", x: pos.x, y: pos.y - fatia, rolagem: fatia, viewport: VP, element: { tagName: "a", text: "Acadêmico (SIGAA)" } });
      setTimeout(() => abrirAba({ id: "sigaa", titulo: SIGAA.titulo, url: SIGAA.url, tipo: "sigaa" }), 220);
      return;
    }
    if (t.matches("[data-alvo='entrar']")) {
      flushInput();
      const pos = posicaoClique(e, t, CAMPOS.entrar);
      await registrar({ type: "click", x: pos.x, y: pos.y, viewport: VP, element: CAMPOS.entrar.el });
      if (s.gravando) { s.fimRoteiro = true; renderPagina(); renderGuia(); }
      return;
    }

    if (t.dataset.fmt) {
      const ta = paginaEl.querySelector(`[data-form="${t.dataset.campo}"]`);
      if (!ta) return;
      const [a, b] = [ta.selectionStart, ta.selectionEnd];
      if (a === b) return;
      ta.value = ta.value.slice(0, a) + t.dataset.fmt + ta.value.slice(a, b) + t.dataset.fmt + ta.value.slice(b);
      lerFormulario(); return;
    }
    if (t.dataset.preview) { lerFormulario(); s.preview = { ...(s.preview || {}), [t.dataset.preview]: !s.preview?.[t.dataset.preview] }; renderPagina(); return; }

    const passoEl = t.closest("[data-passo]");
    if (passoEl && s.rota === "editor") {
      const id = passoEl.dataset.passo;
      const p = s.manual.steps.find((x) => x.id === id);
      lerFormulario();
      if (t.matches("[data-editar-passo]")) { s.editandoPasso = id; renderPagina(); paginaEl.querySelector("[data-texto-passo]")?.focus(); }
      if (t.matches("[data-cancelar-passo]")) { s.editandoPasso = null; renderPagina(); }
      if (t.matches("[data-salvar-passo]")) { const v = paginaEl.querySelector("[data-texto-passo]").value.trim(); if (!v) return; p.text = v; s.editandoPasso = null; s.revisou = true; renderPagina(); renderGuia(); }
      if (t.matches("[data-notas-passo]")) { s.notasPasso = id; s.modal = "notas"; renderPagina(); renderGuia(); paginaEl.querySelector("[data-nova-nota]")?.focus(); }
      if (t.matches("[data-excluir-passo]")) { s.excluirPasso = id; s.modal = "excluir"; renderPagina(); }
      return;
    }
    if (t.dataset.removerNota != null) { s.manual.steps.find((x) => x.id === s.notasPasso).anotacoes.splice(Number(t.dataset.removerNota), 1); renderPagina(); return; }
    if (t.dataset.removerTag != null) { lerFormulario(); (s.rota === "editor" ? s.manual : s.form).tags.splice(Number(t.dataset.removerTag), 1); renderPagina(); return; }
    if (t.dataset.removerContato != null) { lerFormulario(); (s.rota === "editor" ? s.manual : s.form).contatos.splice(Number(t.dataset.removerContato), 1); renderPagina(); return; }
    if (t.dataset.exportar) { s.exportAlvo = t.dataset.exportar; s.modal = "exportar"; s.erroExport = ""; renderPagina(); renderGuia(); return; }
    if (t.dataset.formato) { exportar(t.dataset.formato); return; }
    if (t.matches("[data-fechar]")) { s.modal = null; renderPagina(); renderGuia(); return; }

    const acao = t.dataset.acao;
    if (!acao) return;
    const f = lerFormulario();
    if (acao === "contato") { s.addContato = !s.addContato; renderPagina(); paginaEl.querySelector("[data-novo='contato']")?.focus(); }
    if (acao === "salvar-contato") { const v = paginaEl.querySelector("[data-novo='contato']").value.trim(); if (v) f.contatos.push(v); s.addContato = false; renderPagina(); }
    if (acao === "tag") { s.addTag = !s.addTag; renderPagina(); paginaEl.querySelector("[data-novo='tag']")?.focus(); }
    if (acao === "salvar-tag") { const v = paginaEl.querySelector("[data-novo='tag']").value.trim(); const cores = ["#034EA2", "#16A34A", "#D97706", "#0891B2", "#DB2777"]; if (v) f.tags.push({ nome: v, cor: cores[f.tags.length % cores.length] }); s.addTag = false; renderPagina(); }
    if (acao === "iniciar") {
      if (!f.nome.trim()) { toast("Informe o título do manual.", "error"); return; }
      if (!f.descricao.trim()) { toast("Informe a descrição do manual.", "error"); return; }
      if (s.rota === "editor") { toast("Manual selecionado para captura."); return; }
      s.modal = "aviso"; toast("Manual iniciado com sucesso!"); renderGuia();
    }
    if (acao === "prosseguir") { s.modal = "novaAba"; renderPagina(); renderGuia(); }
    if (acao === "nova-aba") { s.modal = null; etapa(2); abrirAba({ id: "site", titulo: "Nova guia", url: "", tipo: "nova" }); }
    if (acao === "salvar") {
      if (s.rota !== "editor") { toast("Antes de salvar, inicie uma captura.", "error"); return; }
      if (!f.nome.trim()) { toast("Informe o título do manual.", "error"); return; }
      s.modal = "versao"; renderPagina(); renderGuia(); paginaEl.querySelector("[data-titulo-versao]")?.select();
    }
    if (acao === "salvar-versao") {
      const titulo = paginaEl.querySelector("[data-titulo-versao]").value.trim();
      if (!titulo) { paginaEl.querySelector("[data-erro-versao]").hidden = false; return; }
      const n = s.manual.versoes.length + 1;
      s.manual.versoes.push({ numero: n, titulo });
      s.manual.versaoAtual = n;
      s.modal = null;
      toast("Manual e versão salvos com sucesso!");
      setTimeout(() => { s.rota = "workspace"; s.abas[0].url = `${APP_URL}/workspaces/manuais-da-ufs`; s.abas[0].titulo = "DocAju"; etapa(4); render(); paginaEl.querySelector(".app")?.scrollTo(0, 0); }, 800);
    }
    if (acao === "salvar-nota") {
      const ta = paginaEl.querySelector("[data-nova-nota]");
      if (!ta.value.trim()) { paginaEl.querySelector("[data-erro-nota]").hidden = false; return; }
      s.manual.steps.find((x) => x.id === s.notasPasso).anotacoes.push({ conteudo: ta.value.trim() });
      s.modal = null; s.revisou = true; toast("Anotação criada com sucesso."); renderGuia();
    }
    if (acao === "confirmar-exclusao") { s.manual.steps = s.manual.steps.filter((x) => x.id !== s.excluirPasso); s.modal = null; s.revisou = true; renderPagina(); renderGuia(); }
  });

  root.addEventListener("click", (e) => {
    const campo = e.target.closest(".pg-campo");
    if (!campo || !s.gravando) return;
    const c = CAMPOS[campo.dataset.campo];
    const r = paginaEl.getBoundingClientRect();
    const sc = $(".pg-scroll", paginaEl);
    registrar({ type: "click", x: Math.round((e.clientX - r.left + sc.scrollLeft) / escala), y: Math.round((e.clientY - r.top) / escala), viewport: VP, element: { ...c.el } });
  });

  root.addEventListener("input", (e) => {
    const campo = e.target.closest(".pg-campo");
    if (campo) {
      const k = campo.dataset.campo;
      s.sigaa[k] = campo.value;
      clearTimeout(timerInput);
      const sens = k === "senha";
      inputPendente = { type: "input", value: sens ? undefined : campo.value, isSensitive: sens, element: { ...CAMPOS[k].el } };
      timerInput = setTimeout(flushInput, 800);
      return;
    }
    if (e.target.matches("[data-form]")) lerFormulario();
  });

  root.addEventListener("focusout", (e) => { if (e.target.closest(".pg-campo")) flushInput(); });

  root.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.matches("[data-novo='tag'], [data-novo='contato']")) { e.preventDefault(); paginaEl.querySelector(`[data-acao="salvar-${e.target.dataset.novo}"]`)?.click(); }
    if (e.key === "Enter" && e.target.matches("[data-texto-passo]")) paginaEl.querySelector("[data-salvar-passo]")?.click();
    if (e.key === "Enter" && e.target.matches("[data-ext-texto]")) painelEl.querySelector("[data-ext-salvar]")?.click();
    if (e.key === "Enter" && e.target.matches("[data-titulo-versao]")) paginaEl.querySelector("[data-acao='salvar-versao']")?.click();
    if (e.key === "Escape" && s.modal) { s.modal = null; renderPagina(); renderGuia(); }
  });

  let largura = window.innerWidth;
  window.addEventListener("resize", () => {
    if (Math.abs(window.innerWidth - largura) < 40) return;
    largura = window.innerWidth;
    const tipo = abaAtual().tipo;
    if (tipo === "portal" || tipo === "sigaa") renderPagina();
  });

  carregar(PORTAL.src).catch(() => {});
  carregar(SIGAA.src).catch(() => {});
  render();
})();
