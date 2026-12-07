/*! Tintim v3 (rima que se espalha, retorno completo, dica em degraus) — jogo diário de frases assonantes. JS puro, sem dependências. */
(function () {
  'use strict';

  var SCRIPT = document.currentScript;
  var BASE = SCRIPT ? SCRIPT.src.replace(/[^\/]*$/, '') : './';
  var MAX_ERROS = 6;
  var PREFIXO = 'tintim-v3:';
  var REDUZIR = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- utilidades ---------- */
  function norm(s) {
    return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }
  function letras(s) { return norm(s).replace(/[^a-z]/g, ''); }
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  var memoria = {};
  var store = {
    get: function (k, def) {
      try { var v = localStorage.getItem(PREFIXO + k); return v == null ? def : JSON.parse(v); }
      catch (e) { return k in memoria ? memoria[k] : def; }
    },
    set: function (k, v) {
      try { localStorage.setItem(PREFIXO + k, JSON.stringify(v)); }
      catch (e) { memoria[k] = v; }
    }
  };

  /* ---------- datas (horário de Brasília) ---------- */
  function hojeSP() {
    var p = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    return p; // AAAA-MM-DD
  }
  function diasEntre(a, b) {
    var da = Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10));
    var db = Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10));
    return Math.round((db - da) / 86400000);
  }
  function dataExtenso(iso) {
    var d = new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10), 12));
    var s = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d);
    return s.replace(/^(\S+), 1 de/, '$1, 1º de');
  }
  function msAteMeiaNoiteSP() {
    var agora = new Date();
    var partes = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(agora);
    var h = 0, m = 0, s = 0;
    partes.forEach(function (p) { if (p.type === 'hour') h = +p.value; if (p.type === 'minute') m = +p.value; if (p.type === 'second') s = +p.value; });
    return ((23 - h) * 3600 + (59 - m) * 60 + (60 - s)) * 1000;
  }

  /* ---------- som de máquina de escrever (Web Audio) ---------- */
  var Som = (function () {
    var ctx = null, ruido = null, mudo = store.get('mudo', false);
    function pronto() {
      if (mudo) return false;
      if (!ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        ctx = new AC();
        var len = Math.floor(ctx.sampleRate * 0.25);
        ruido = ctx.createBuffer(1, len, ctx.sampleRate);
        var d = ruido.getChannelData(0);
        for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    function clique(t, freq, q, vol, dur) {
      var src = ctx.createBufferSource(); src.buffer = ruido;
      src.playbackRate.value = 0.9 + Math.random() * 0.25;
      var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = q;
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(bp); bp.connect(g); g.connect(ctx.destination);
      src.start(t, Math.random() * 0.1); src.stop(t + dur + 0.02);
    }
    function baque(t, freq, vol, dur) {
      var o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * 0.5, t + dur);
      var g = ctx.createGain();
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + dur + 0.02);
    }
    function sino(t) {
      [2093, 4186, 6279].forEach(function (f, i) {
        var o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
        var g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime([0.18, 0.06, 0.025][i], t + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, t + [1.4, 0.8, 0.4][i]);
        o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 1.5);
      });
    }
    return {
      tecla: function () {
        if (!pronto()) return; var t = ctx.currentTime;
        clique(t, 2600 + Math.random() * 900, 1.2, 0.55, 0.035);
        baque(t, 160 + Math.random() * 30, 0.25, 0.05);
        clique(t + 0.018 + Math.random() * 0.01, 1400, 2, 0.12, 0.025);
      },
      apagar: function () {
        if (!pronto()) return; var t = ctx.currentTime;
        clique(t, 1100, 1.5, 0.35, 0.05); baque(t, 110, 0.2, 0.06);
      },
      acerto: function () {
        if (!pronto()) return; var t = ctx.currentTime;
        clique(t, 1800, 1, 0.5, 0.04); baque(t, 140, 0.3, 0.08); sino(t + 0.06);
      },
      erro: function () {
        if (!pronto()) return; var t = ctx.currentTime;
        baque(t, 90, 0.45, 0.18); clique(t, 600, 1, 0.3, 0.08); clique(t + 0.09, 500, 1, 0.25, 0.08);
      },
      leque: function (n) { // cartas se abrindo: tecladas rápidas em sequência
        if (!pronto()) return; var t = ctx.currentTime;
        for (var i = 0; i < n; i++) { clique(t + 0.1 + i * 0.075, 2400 + i * 140, 1.4, 0.4, 0.03); baque(t + 0.1 + i * 0.075, 170, 0.14, 0.04); }
      },
      risco: function () { // riscar à máquina: xxxx
        if (!pronto()) return; var t = ctx.currentTime;
        for (var i = 0; i < 6; i++) clique(t + i * 0.045, 2000 + Math.random() * 500, 1.3, 0.28, 0.025);
      },
      carro: function () { // retorno do carro: catraca + sino
        if (!pronto()) return; var t = ctx.currentTime;
        for (var i = 0; i < 14; i++) clique(t + i * 0.028, 3200 - i * 60, 3, 0.18, 0.02);
        baque(t + 0.42, 120, 0.35, 0.12); sino(t + 0.45);
      },
      mudo: function () { return mudo; },
      alternar: function () { mudo = !mudo; store.set('mudo', mudo); if (!mudo) this.tecla(); return mudo; }
    };
  })();

  /* ---------- análise da frase ---------- */
  function analisar(frase) {
    var re = /\[([^\]]+)\]|([A-Za-zÀ-ÖØ-öø-ÿ]+(?:-[A-Za-zÀ-ÖØ-öø-ÿ]+)*)|([^\sA-Za-zÀ-ÖØ-öø-ÿ\[\]]+)/g;
    var toks = [], m;
    while ((m = re.exec(frase))) {
      if (m[1]) m[1].trim().split(/\s+/).forEach(function (w) { toks.push({ tipo: 'f', texto: w, pont: '' }); });
      else if (m[2]) toks.push({ tipo: 'p', texto: m[2], pont: '' });
      else if (m[3] && toks.length) toks[toks.length - 1].pont += m[3];
    }
    return toks;
  }

  /* ---------- retorno de palpites (verde/laranja) ---------- */
  // casas travadas: a terminação da rima, preenchida depois da 1ª palavra certa
  function travadas(st) { return (st.fixas || []).concat(st.rima || []); }
  // retorno completo como no Wordle (palpite e resposta já sem acento):
  // 'v' = lugar certo, 'l' = está na palavra em outro lugar, 'c' = não está; letras repetidas seguem a regra do Wordle
  function retorno(palpite, certo) {
    var n = certo.length, res = new Array(n).fill('c'), resto = {}, k;
    for (k = 0; k < n; k++) { if (palpite[k] === certo[k]) res[k] = 'v'; else resto[certo[k]] = (resto[certo[k]] || 0) + 1; }
    for (k = 0; k < n; k++) { if (res[k] !== 'v' && resto[palpite[k]] > 0) { res[k] = 'l'; resto[palpite[k]]--; } }
    return res;
  }

  /* ---------- leque de rimas ---------- */
  function semente(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function embaralhar(arr, sem) {
    var a = arr.slice(), x = sem || 1;
    for (var i = a.length - 1; i > 0; i--) { x = (Math.imul(x, 1103515245) + 12345) >>> 0; var j = x % (i + 1); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  // terminação comum entre palavras (sem acento), para destacar nas cartas
  function sufixoComum(ps) {
    var s = letras(ps[0]);
    ps.slice(1).forEach(function (p) { p = letras(p); while (s && p.slice(-s.length) !== s) s = s.slice(1); });
    return s;
  }
  // quantos caracteres finais (com acento/hífen) correspondem a n letras finais
  function caudaVisivel(palavra, n) {
    var c = 0, k = palavra.length;
    while (k > 0 && c < n) { k--; if (/[A-Za-zÀ-ÿ]/.test(palavra[k])) c++; }
    return palavra.length - k;
  }

  /* ---------- aplicação ---------- */
  function Tintim(raiz, opcoes) {
    this.raiz = raiz;
    this.op = opcoes || {};
    this.base = this.op.base || BASE;
    // fontes e dicionário são compartilhados com a v1 (pasta acima)
    this.dicBase = this.op.dicBase || this.base + '../';
    raiz.classList.add('tin-app');
    raiz.innerHTML = '<p class="tin-carregando">Carregando…</p>';
    var self = this;
    try { Dic.carregarIndice(this.dicBase).catch(function () {}); } catch (e) {}
    fetch(this.base + 'desafios.json').then(function (r) { return r.json(); }).then(function (dados) {
      self.dados = dados;
      self.iniciar();
    }).catch(function () {
      raiz.innerHTML = '<p class="tin-carregando">Não foi possível carregar os desafios.</p>';
    });
  }

  Tintim.prototype.iniciar = function () {
    var d = this.dados, params = new URLSearchParams(location.search);
    this.hoje = hojeSP();
    this.numeroHoje = Math.max(1, diasEntre(d.inicio, this.hoje) + 1);
    var n = parseInt(params.get('n'), 10);
    if (n >= 1 && n <= d.desafios.length) this.carregar(n - 1, false);
    else this.carregar((this.numeroHoje - 1) % d.desafios.length, true);
  };

  Tintim.prototype.carregar = function (indice, diario) {
    this.indice = indice;
    this.diario = diario;
    this.desafio = this.dados.desafios[indice];
    this.toks = analisar(this.desafio.frase);
    this.plenas = this.toks.filter(function (t) { return t.tipo === 'p'; });
    var chave = diario ? 'dia:' + this.hoje : 'arq:' + this.desafio.id;
    this.chave = chave;
    var salvo = store.get(chave, null);
    var self = this;
    if (!salvo || !salvo.palavras || salvo.palavras.length !== this.plenas.length) {
      salvo = {
        id: this.desafio.id, erros: 0, status: 'jogando',
        palavras: this.plenas.map(function () { return { ok: false, fixas: [], erros: 0, dicas: 0 }; })
      };
    }
    // estado de cada palavra (campos novos da v3: palpites e rima travada)
    salvo.palavras.forEach(function (st) {
      if (!st.fixas) st.fixas = [];
      if (!st.riscadas) st.riscadas = [];
      if (!st.palpites) st.palpites = [];
      if (!st.rima) st.rima = [];
      if (st.dicas == null) st.dicas = 0;
    });
    this.est = salvo;
    // leque de cada palavra plena: falsas + certa, em ordem embaralhada estável
    var dd = this.desafio;
    this.leques = this.plenas.map(function (t, i) {
      var falsas = (dd.leques && dd.leques[t.texto]) || null;
      if (!falsas || !falsas.length) return null;
      return embaralhar(falsas.concat([t.texto]), semente(dd.id + ':' + norm(t.texto) + ':' + i));
    });
    this.rima = dd.rima || '';
    this.pistas = dd.pistas || [];
    this._conferindo = false;
    this.digitado = null;
    this.aplicarRima();
    this.escolhida = this.plenas.map(function () { return null; });
    this.marcas = this.plenas.map(function () { return null; });
    this.digitado = this.plenas.map(function (t, i) {
      var arr = new Array(letras(t.texto).length).fill('');
      travadas(salvo.palavras[i]).forEach(function (k) { arr[k] = letras(t.texto)[k]; });
      return arr;
    });
    this.ativa = this.proximaAberta(-1);
    this.render();
    if (this.est.status !== 'jogando') this.mostrarFim(false);
    else if (!store.get('viuAjuda', false)) { store.set('viuAjuda', true); this.abrirModal('ajuda'); }
  };

  // a rima se espalha: com uma palavra certa, a terminação comum fica preenchida (travada) nas outras
  Tintim.prototype.aplicarRima = function () {
    var self = this, novas = [];
    if (this.rima.length < 2 || this.est.status !== 'jogando' || !this.est.palavras.some(function (p) { return p.ok; })) return novas;
    this.plenas.forEach(function (t, i) {
      var st = self.est.palavras[i], certo = letras(t.texto);
      if (st.ok) return;
      var g = Math.min(self.rima.length, certo.length - 2);
      if (g < 1 || certo.slice(-g) !== self.rima.slice(-g)) return;
      for (var k = certo.length - g; k < certo.length; k++) if (st.rima.indexOf(k) < 0) { st.rima.push(k); novas.push([i, k]); }
      if (self.digitado) for (var q = certo.length - g; q < certo.length; q++) self.digitado[i][q] = certo[q];
    });
    return novas;
  };

  Tintim.prototype.salvar = function () { store.set(this.chave, this.est); };

  Tintim.prototype.proximaAberta = function (de) {
    var n = this.plenas.length;
    for (var k = 1; k <= n; k++) { var i = (de + k + n) % n; if (!this.est.palavras[i].ok) return i; }
    return -1;
  };

  /* ---------- renderização ---------- */
  var ICONES = {
    ajuda: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M9.5 9.3a2.6 2.6 0 0 1 5 .9c0 1.8-2.5 2.2-2.5 3.8"/><circle cx="12" cy="17" r=".6" class="tin-cheio"/></svg>',
    dicionario: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5C6.5 4.5 9.5 4.5 12 6c2.5-1.5 5.5-1.5 8-.5v13c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5z"/><path d="M12 6v13.5"/></svg>',
    arquivo: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="4"/><path d="M5 8.5v11h14v-11M10 12h4"/></svg>',
    estat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20V12M10 20V6M15 20v-9M20 20V9M3 20.5h18"/></svg>',
    som: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg>',
    mudo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>',
    fechar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'
  };

  Tintim.prototype.render = function () {
    var self = this, r = this.raiz, d = this.desafio;
    r.innerHTML = '';
    // cabeçalho
    var cab = el('header', 'tin-cab');
    var barra = el('div', 'tin-barra');
    var esq = el('div', 'tin-barra-lado');
    var dir = el('div', 'tin-barra-lado tin-dir');
    esq.appendChild(this.botaoIcone('ajuda', 'Como jogar', function () { self.abrirModal('ajuda'); }));
    esq.appendChild(this.botaoIcone('arquivo', 'Arquivo de desafios', function () { self.abrirModal('arquivo'); }));
    // o dicionário sai da partida: só aparece depois que o desafio termina
    this.btnDic = this.botaoIcone('dicionario', 'Dicionário', function () { self.abrirModal('dicionario'); });
    dir.appendChild(this.btnDic);
    dir.appendChild(this.botaoIcone('estat', 'Estatísticas', function () { self.abrirModal('estat'); }));
    var bSom = this.botaoIcone(Som.mudo() ? 'mudo' : 'som', Som.mudo() ? 'Ativar som' : 'Silenciar som', function () {
      var m = Som.alternar();
      bSom.innerHTML = ICONES[m ? 'mudo' : 'som'];
      bSom.setAttribute('aria-label', m ? 'Ativar som' : 'Silenciar som');
      bSom.setAttribute('aria-pressed', m ? 'true' : 'false');
    });
    bSom.setAttribute('aria-pressed', Som.mudo() ? 'true' : 'false');
    dir.appendChild(bSom);
    var titulo = el('h1', 'tin-titulo', 'Tintim');
    barra.appendChild(esq); barra.appendChild(titulo); barra.appendChild(dir);
    cab.appendChild(barra);
    var linha = el('p', 'tin-dataline');
    linha.textContent = this.diario
      ? dataExtenso(this.hoje) + '  ·  Nº ' + this.numeroHoje + '  ·  v3'
      : 'Arquivo  ·  Desafio ' + d.id + ' de ' + this.dados.desafios.length + '  ·  v3';
    cab.appendChild(linha);
    this.elDicaFaixa = el('div', 'tin-dica-faixa');
    this.btnDica = el('button', 'tin-dica');
    this.btnDica.type = 'button';
    this.btnDica.innerHTML = '<span class="tin-dica-linha"><span>Dica</span><span class="tin-dica-custo">(−1)</span></span><span class="tin-dica-passo"></span>';
    // tira o foco do botão depois do clique: assim o Enter seguinte envia o palpite em vez de pedir outra dica
    this.btnDica.addEventListener('click', function () { self.dica(); self.btnDica.blur(); });
    this.elDicaFaixa.appendChild(this.btnDica);
    this.elDicaConfirma = el('div', 'tin-dica-confirma');
    this.elDicaConfirma.hidden = true;
    this.elDicaConfirma.innerHTML = '<p class="tin-dica-explica">A dica vem em degraus, na palavra selecionada: <strong>pista</strong>, <strong>leque de rimas</strong>, <strong>risca duas</strong>, <strong>revela</strong>. Cada degrau conta como um erro.</p>';
    var ok = el('button', 'tin-dica-ok', 'Usar a dica (−1)'); ok.type = 'button';
    ok.setAttribute('aria-label', 'Confirmar dica: conta como um erro');
    ok.addEventListener('click', function () { self.aplicarDica(true); ok.blur(); });
    var no = el('button', 'tin-dica-nao', 'Agora não'); no.type = 'button';
    no.addEventListener('click', function () { self.cancelarConfirmacaoDica(); });
    var acoes = el('div', 'tin-dica-acoes'); acoes.appendChild(ok); acoes.appendChild(no);
    this.elDicaConfirma.appendChild(acoes);
    this.elDicaFaixa.appendChild(this.elDicaConfirma);
    cab.appendChild(this.elDicaFaixa);
    r.appendChild(cab);

    var corpo = el('main', 'tin-corpo');
    // descrição
    var fig = el('figure', 'tin-descricao');
    var rot = el('figcaption', 'tin-rotulo', 'A descrição');
    var q = el('blockquote', 'tin-texto');
    this.elTrechos = this.montarTrechos(q, d.descricao, d.trechos || []);
    fig.appendChild(rot); fig.appendChild(q);
    corpo.appendChild(fig);
    corpo.appendChild(el('div', 'tin-ornamento')).setAttribute('aria-hidden', 'true');
    // frase em lacunas
    var rot2 = el('p', 'tin-rotulo', 'A frase');
    corpo.appendChild(rot2);
    var frase = el('div', 'tin-frase');
    frase.setAttribute('role', 'group');
    frase.setAttribute('aria-label', 'Frase a reconstruir');
    this.elPalavras = [];
    var ip = 0, fim = this.est.status !== 'jogando';
    this.toks.forEach(function (t, ti) {
      var w = el('span', 'tin-tok');
      if (t.tipo === 'f') {
        var f = el('span', 'tin-func' + (fim ? ' tin-revelada' : ''));
        var txt = ti === 0 ? t.texto : t.texto;
        f.appendChild(el('span', 'tin-func-txt', txt));
        f.setAttribute('aria-label', fim ? txt : 'palavra funcional oculta');
        w.appendChild(f);
      } else {
        var i = ip++;
        var b = el('button', 'tin-palavra');
        b.type = 'button';
        b.addEventListener('click', function () { self.selecionar(i); });
        var partes = t.texto.split('-'), k = 0;
        partes.forEach(function (p, pi) {
          if (pi > 0) b.appendChild(el('span', 'tin-hifen', '-'));
          for (var c = 0; c < p.length; c++) { var cel = el('span', 'tin-cel'); cel.dataset.k = k++; b.appendChild(cel); }
        });
        var ch = el('span', 'tin-presentes'); ch.setAttribute('aria-hidden', 'true'); b.appendChild(ch);
        self.elPalavras.push(b);
        w.appendChild(b);
      }
      if (t.pont) w.appendChild(el('span', 'tin-pont', t.pont));
      frase.appendChild(w);
    });
    corpo.appendChild(frase);
    this.elHist = el('section', 'tin-hist');
    this.elHist.setAttribute('aria-label', 'Palpites da palavra selecionada');
    this.elHist.hidden = true;
    corpo.appendChild(this.elHist);
    this.elPista = el('p', 'tin-pista');
    this.elPista.setAttribute('aria-live', 'polite');
    this.elPista.hidden = true;
    corpo.appendChild(this.elPista);
    this.elLeque = el('section', 'tin-leque');
    this.elLeque.setAttribute('aria-label', 'Leque de rimas');
    this.elLeque.hidden = true;
    corpo.appendChild(this.elLeque);
    this._lequeDe = -2;
    // erros (a Dica fica numa faixa própria, longe do teclado e do Enviar)
    var info = el('div', 'tin-info');
    this.elErros = el('div', 'tin-erros');
    this.elErros.setAttribute('role', 'status');
    info.appendChild(this.elErros);
    corpo.appendChild(info);
    this.elAviso = el('p', 'tin-aviso');
    this.elAviso.setAttribute('aria-live', 'polite');
    corpo.appendChild(this.elAviso);
    this.elFim = el('section', 'tin-fim');
    corpo.appendChild(this.elFim);
    r.appendChild(corpo);
    this.elTeclado = this.criarTeclado();
    r.appendChild(this.elTeclado);
    // rodapé
    var rod = el('footer', 'tin-rodape');
    rod.innerHTML = 'Dicionário: <a href="https://pt.wiktionary.org" target="_blank" rel="noopener">Wikcionário</a> em português, via <a href="https://kaikki.org/ptwiktionary/" target="_blank" rel="noopener">kaikki.org</a> (wiktextract), licença <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br" target="_blank" rel="noopener">CC BY-SA 4.0</a>. Fontes Libre Caslon e Courier Prime (SIL OFL).<br>Versões anteriores: <a href="../v2/">v2</a> · <a href="../">v1</a>';
    r.appendChild(rod);
    // modal
    this.elModal = el('div', 'tin-modal');
    this.elModal.setAttribute('role', 'dialog');
    this.elModal.setAttribute('aria-modal', 'true');
    this.elModal.hidden = true;
    r.appendChild(this.elModal);

    if (!this._teclas) {
      this._teclas = true;
      document.addEventListener('keydown', function (e) { self.teclaFisica(e); });
      window.addEventListener('resize', function () { self.avisarAltura(); clearTimeout(self._rz); self._rz = setTimeout(function () { self.arcoLeque(false); }, 120); });
    }
    this.atualizar();
    this.avisarAltura();
  };

  Tintim.prototype.botaoIcone = function (icone, rotulo, fn) {
    var b = el('button', 'tin-icone');
    b.type = 'button';
    b.innerHTML = ICONES[icone];
    b.setAttribute('aria-label', rotulo);
    b.title = rotulo;
    b.addEventListener('click', fn);
    return b;
  };

  Tintim.prototype.criarTeclado = function () {
    var self = this;
    var t = el('div', 'tin-teclado');
    t.setAttribute('aria-label', 'Teclado');
    this.teclas = {};
    [['q','w','e','r','t','y','u','i','o','p'], ['a','s','d','f','g','h','j','k','l','ç'], ['enter','z','x','c','v','b','n','m','apagar']].forEach(function (linha) {
      var l = el('div', 'tin-tec-linha');
      linha.forEach(function (k) {
        var b = el('button', 'tin-tecla' + (k.length > 1 ? ' tin-tecla-larga' : ''));
        b.type = 'button';
        if (k === 'enter') { b.classList.add('tin-tecla-enviar'); b.innerHTML = '<span class="tin-enviar-txt"><span class="tin-enviar-marca" aria-hidden="true">↵</span>Enviar</span>'; b.setAttribute('aria-label', 'Enviar palavra'); }
        else if (k === 'apagar') { b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5.5h11v13H9l-6-6.5z"/><path d="M12 9.5l5 5M17 9.5l-5 5"/></svg>'; b.setAttribute('aria-label', 'Apagar'); }
        else { b.textContent = k; self.teclas[k] = b; }
        b.addEventListener('pointerdown', function (e) { e.preventDefault(); });
        b.addEventListener('click', function () { self.tecla(k); b.blur(); });
        l.appendChild(b);
      });
      t.appendChild(l);
    });
    return t;
  };

  Tintim.prototype.atualizar = function () {
    var self = this, fim = this.est.status !== 'jogando';
    this.plenas.forEach(function (t, i) {
      var b = self.elPalavras[i], st = self.est.palavras[i], certo = letras(t.texto);
      var visiveis = t.texto.replace(/-/g, '');
      var cels = b.querySelectorAll('.tin-cel');
      b.classList.toggle('tin-ok', st.ok);
      b.classList.toggle('tin-ativa', !fim && i === self.ativa);
      b.classList.toggle('tin-perdida', fim && !st.ok);
      var marcas = self.marcas[i], aberta = !st.ok && !fim;
      for (var k = 0; k < cels.length; k++) {
        var ch;
        if (st.ok || fim) ch = visiveis[k];
        else ch = self.digitado[i][k] || '';
        var rima = aberta && st.rima.indexOf(k) >= 0, fixa = aberta && st.fixas.indexOf(k) >= 0;
        if (rima || fixa) ch = visiveis[k];
        var m = aberta && marcas && !rima ? marcas[k] : null;
        cels[k].textContent = ch;
        cels[k].classList.toggle('tin-cheia', !!ch);
        cels[k].classList.toggle('tin-rima', rima);
        cels[k].classList.toggle('tin-fixa', fixa);
        cels[k].classList.toggle('tin-verde', m === 'v');
        cels[k].classList.toggle('tin-laranja', m === 'l');
        cels[k].classList.toggle('tin-ausente', m === 'c');
        cels[k].classList.toggle('tin-novo', !!m);
      }
      var desc = 'Palavra ' + (i + 1) + ' de ' + self.plenas.length + ', ' + certo.length + ' letras';
      if (st.ok || fim) desc += ': ' + t.texto + (st.revelada ? ' (revelada pela dica)' : '');
      else {
        if (st.rima.length) desc += ', termina em ' + visiveis.slice(-st.rima.length) + ' (já preenchido)';
        if (st.palpites.length) desc += ', ' + st.palpites.length + (st.palpites.length === 1 ? ' palpite' : ' palpites');
        if (self.digitado[i].join('')) desc += ', digitado ' + self.digitado[i].join('');
      }
      if (i === self.ativa && !fim) desc += ' (selecionada)';
      b.setAttribute('aria-label', desc);
      b.disabled = fim || st.ok;
    });
    var marcas = '';
    for (var e = 0; e < MAX_ERROS; e++) marcas += '<span class="tin-marca' + (e < this.est.erros ? ' tin-usada' : '') + '" aria-hidden="true"></span>';
    this.elErros.innerHTML = '<span class="tin-erros-rot">Erros</span>' + marcas;
    this.elErros.setAttribute('aria-label', this.est.erros + ' de ' + MAX_ERROS + ' erros usados');
    this.btnDica.disabled = fim || this.ativa < 0;
    this.elDicaFaixa.classList.toggle('tin-oculto', fim);
    if (fim) this.cancelarConfirmacaoDica();
    this.elTeclado.classList.toggle('tin-oculto', fim);
    if (this.btnDic) this.btnDic.hidden = !fim;
    this.atualizarDica();
    this.atualizarTrechos();
    this.renderHist();
    this.renderPista();
    this.atualizarTeclado();
    this.renderLeque();
    this.avisarAltura();
  };

  /* ---------- v3: histórico de palpites da palavra selecionada ---------- */
  var NOMES = { v: 'no lugar certo', l: 'em outro lugar', c: 'não está' };
  Tintim.prototype.renderHist = function () {
    var box = this.elHist, i = this.ativa;
    if (!box) return;
    var st = i >= 0 ? this.est.palavras[i] : null;
    if (this.est.status !== 'jogando' || !st || st.ok || !st.palpites.length) { box.hidden = true; box.innerHTML = ''; return; }
    var certo = letras(this.plenas[i].texto);
    box.innerHTML = '';
    box.appendChild(el('p', 'tin-hist-rot', 'Seus palpites para a palavra ' + (i + 1)));
    var lista = el('div', 'tin-hist-linhas');
    st.palpites.forEach(function (p) {
      var fb = retorno(p, certo), ln = el('div', 'tin-hist-linha');
      ln.setAttribute('aria-label', p + ': ' + p.split('').map(function (c, k) { return c + ' ' + NOMES[fb[k]]; }).join(', '));
      p.split('').forEach(function (c, k) {
        var m = el('span', 'tin-mini tin-mini-' + fb[k], c); m.setAttribute('aria-hidden', 'true'); ln.appendChild(m);
      });
      lista.appendChild(ln);
    });
    box.appendChild(lista);
    box.hidden = false;
  };
  // o teclado mostra o que já se sabe da palavra selecionada (muda quando a seleção muda)
  Tintim.prototype.atualizarTeclado = function () {
    var i = this.ativa, st = i >= 0 ? this.est.palavras[i] : null, est = {};
    if (st && !st.ok && this.est.status === 'jogando') {
      var certo = letras(this.plenas[i].texto), ordem = { c: 1, l: 2, v: 3 };
      st.palpites.forEach(function (p) {
        retorno(p, certo).forEach(function (m, k) { var c = p[k]; if (!est[c] || ordem[m] > ordem[est[c]]) est[c] = m; });
      });
    }
    var tec = this.teclas || {};
    Object.keys(tec).forEach(function (k) {
      var m = est[letras(k)] || '', b = tec[k];
      b.classList.toggle('tin-tec-v', m === 'v');
      b.classList.toggle('tin-tec-l', m === 'l');
      b.classList.toggle('tin-tec-c', m === 'c');
      b.setAttribute('aria-label', k + (m ? ', ' + NOMES[m] : ''));
    });
  };
  /* ---------- v3: 1º degrau da dica, a pista ---------- */
  Tintim.prototype.renderPista = function () {
    var box = this.elPista, i = this.ativa;
    if (!box) return;
    var st = i >= 0 ? this.est.palavras[i] : null;
    var txt = st && this.pistas[i];
    if (this.est.status !== 'jogando' || !st || st.ok || st.dicas < 1 || !txt) { box.hidden = true; box.textContent = ''; return; }
    box.innerHTML = '';
    box.appendChild(el('span', 'tin-pista-rot', 'Pista'));
    box.appendChild(document.createTextNode(' ' + txt));
    box.hidden = false;
    if (this._animarPista === i && !REDUZIR) { box.classList.remove('tin-entra'); void box.offsetWidth; box.classList.add('tin-entra'); }
    this._animarPista = null;
  };

  /* ---------- v2: trechos da descrição ligados a cada palavra ---------- */
  Tintim.prototype.montarTrechos = function (q, texto, trechos) {
    var marcas = [], usado = [];
    trechos.forEach(function (tr, i) {
      var de = 0, pos = -1;
      while ((pos = texto.indexOf(tr, de)) >= 0) {
        var livre = usado.every(function (u) { return pos + tr.length <= u[0] || pos >= u[1]; });
        if (livre) break; de = pos + 1;
      }
      if (pos >= 0 && tr) { usado.push([pos, pos + tr.length]); marcas.push({ i: i, a: pos, b: pos + tr.length }); }
    });
    marcas.sort(function (x, y) { return x.a - y.a; });
    var spans = trechos.map(function () { return null; }), cur = 0;
    marcas.forEach(function (m) {
      if (m.a > cur) q.appendChild(document.createTextNode(texto.slice(cur, m.a)));
      var sp = el('span', 'tin-trecho', texto.slice(m.a, m.b));
      q.appendChild(sp); spans[m.i] = sp; cur = m.b;
    });
    if (cur < texto.length) q.appendChild(document.createTextNode(texto.slice(cur)));
    return spans;
  };
  Tintim.prototype.atualizarTrechos = function () {
    var self = this, fim = this.est.status !== 'jogando';
    (this.elTrechos || []).forEach(function (sp, i) {
      if (!sp) return;
      sp.classList.toggle('tin-trecho-ativo', !fim && i === self.ativa);
      sp.classList.toggle('tin-trecho-ok', !!self.est.palavras[i] && self.est.palavras[i].ok);
    });
  };

  /* ---------- v2: botão Dica em escada ---------- */
  // degraus da dica, na palavra selecionada: pista (1) → leque (2) → risca duas (3) → revela (4)
  var DEGRAU = { pista: 1, leque: 2, risca: 3, revela: 4 };
  Tintim.prototype.proximoDegrau = function (i) {
    var st = this.est.palavras[i];
    if (st.dicas < 1 && this.pistas[i]) return 'pista';
    if (st.dicas < 2 && this.leques[i]) return 'leque';
    if (st.dicas < 3 && this.leques[i] && this.erradasVivas(i).length) return 'risca';
    return 'revela';
  };
  Tintim.prototype.atualizarDica = function () {
    var i = this.ativa, passo = '', rot = 'Pedir dica';
    if (i >= 0 && this.est.status === 'jogando') {
      var g = this.proximoDegrau(i);
      passo = { pista: 'dá uma pista', leque: 'abre o leque', risca: 'risca duas', revela: 'revela a palavra' }[g];
      rot = { pista: 'Pedir dica: mostra uma pista sobre a palavra selecionada', leque: 'Próxima dica: abre um leque de rimas, só uma é a certa', risca: 'Próxima dica: risca duas cartas erradas do leque', revela: 'Última dica: revela a palavra' }[g] + '; conta como um erro';
    }
    var ps = this.btnDica.querySelector('.tin-dica-passo');
    if (ps) ps.textContent = passo;
    this.btnDica.setAttribute('aria-label', rot);
    this.btnDica.title = rot;
  };
  Tintim.prototype.erradasVivas = function (i) {
    var st = this.est.palavras[i], certo = letras(this.plenas[i].texto);
    return (this.leques[i] || []).filter(function (p) { return letras(p) !== certo && st.riscadas.indexOf(p) < 0; });
  };

  /* ---------- v2: o leque de rimas ---------- */
  Tintim.prototype.renderLeque = function () {
    var self = this, i = this.ativa, box = this.elLeque;
    if (!box) return;
    var st = i >= 0 ? this.est.palavras[i] : null;
    var mostrar = this.est.status === 'jogando' && st && !st.ok && st.dicas >= DEGRAU.leque && this.leques[i];
    if (!mostrar) { box.hidden = true; box.innerHTML = ''; this._lequeDe = -2; return; }
    var animar = this._animarLeque === i; this._animarLeque = null;
    if (this._lequeDe !== i || animar) {
      this._lequeDe = i;
      box.innerHTML = '';
      var lq = this.leques[i];
      var cauda = sufixoComum(lq);
      var cab = el('p', 'tin-leque-rot');
      cab.innerHTML = 'Leque de rimas <span class="tin-leque-sep">·</span> <em>só uma é a certa</em>';
      box.appendChild(cab);
      var maior = Math.max.apply(null, lq.map(function (p) { return letras(p).length; }));
      var mao = el('div', 'tin-leque-cartas' + (maior >= 9 ? ' tin-leque-longo' : '')); mao.setAttribute('role', 'group');
      mao.setAttribute('aria-label', 'Cartas do leque para a palavra ' + (i + 1) + '. Toque numa carta para colocá-la nas casas e depois aperte Enviar.');
      lq.forEach(function (p) {
        var c = el('button', 'tin-carta'); c.type = 'button'; c.dataset.p = p;
        var n = caudaVisivel(p, cauda.length);
        c.appendChild(el('span', 'tin-carta-raiz', p.slice(0, p.length - n)));
        c.appendChild(el('span', 'tin-carta-rima', p.slice(p.length - n)));
        c.addEventListener('click', function () { self.escolherCarta(i, p); c.blur(); });
        mao.appendChild(c);
      });
      box.appendChild(mao);
      box.appendChild(el('p', 'tin-leque-nota', 'Toque numa carta para pôr a palavra nas casas; depois, ↵ Enviar. Errou? A carta é riscada.'));
      box.hidden = false;
      this.arcoLeque(animar);
      this.mostrarLeque(animar);
    }
    // estados das cartas
    var riscar = this._riscarAnim || []; this._riscarAnim = null;
    box.querySelectorAll('.tin-carta').forEach(function (c) {
      var p = c.dataset.p, risc = st.riscadas.indexOf(p) >= 0;
      c.classList.toggle('tin-riscada', risc);
      c.classList.toggle('tin-escolhida', !risc && self.escolhida[i] === p);
      if (risc && riscar.indexOf(p) >= 0 && !REDUZIR) { c.classList.remove('tin-risca-anima'); void c.offsetWidth; c.classList.add('tin-risca-anima'); }
      c.disabled = risc;
      c.setAttribute('aria-label', p + (risc ? ', riscada' : self.escolhida[i] === p ? ', escolhida, aperte Enviar' : ''));
    });
  };
  // rola a página para o leque ficar visível acima do teclado fixo (no celular ele cairia atrás do teclado)
  Tintim.prototype.mostrarLeque = function (animar, alvo) {
    var box = alvo || this.elLeque, tec = this.elTeclado;
    setTimeout(function () {
      if (!box || box.hidden) return;
      var r = box.getBoundingClientRect();
      var base = tec && !tec.classList.contains('tin-oculto') ? tec.getBoundingClientRect().top : window.innerHeight;
      var falta = r.bottom + 10 - base;
      if (falta > 0) window.scrollBy({ top: Math.min(falta, Math.max(0, r.top - 70)), behavior: REDUZIR || !animar ? 'auto' : 'smooth' });
    }, animar ? 80 : 0);
  };

  // dispõe as cartas em arco (como uma mão de baralho), linha por linha
  Tintim.prototype.arcoLeque = function (animar) {
    var box = this.elLeque; if (!box || box.hidden) return;
    var cartas = Array.prototype.slice.call(box.querySelectorAll('.tin-carta'));
    if (!cartas.length) return;
    var mao = box.querySelector('.tin-leque-cartas');
    cartas.forEach(function (c) { c.style.transition = 'none'; c.style.transform = 'none'; });
    function agrupar() {
      var ls = [], ult = null;
      cartas.forEach(function (c) { var y = c.offsetTop; if (ult === null || Math.abs(y - ult) > 8) { ls.push([]); ult = y; } ls[ls.length - 1].push(c); });
      return ls;
    }
    mao.style.maxWidth = '';
    var linhas = agrupar();
    if (linhas.length > 1) { // equilibra as linhas (3 + 2 em vez de 4 + 1)
      var cabem = Math.max(1, Math.floor((mao.parentNode.clientWidth + 7) / (Math.max.apply(null, cartas.map(function (c) { return c.offsetWidth; })) + 7)));
      var porLinha = Math.ceil(cartas.length / Math.ceil(cartas.length / cabem));
      var larg = Math.max.apply(null, cartas.map(function (c) { return c.offsetWidth; }));
      mao.style.maxWidth = Math.ceil(porLinha * (larg + 7) + 4) + 'px';
      linhas = agrupar();
    }
    linhas.forEach(function (ln) {
      var m = ln.length;
      ln.forEach(function (c, j) {
        var off = j - (m - 1) / 2;
        c.style.setProperty('--tin-rot', (off * (m > 3 ? 4 : 5)).toFixed(1) + 'deg');
        c.style.setProperty('--tin-ty', (off * off * 3.2).toFixed(1) + 'px');
      });
    });
    var r0 = mao.getBoundingClientRect(), cx = r0.left + r0.width / 2;
    if (animar && !REDUZIR) {
      cartas.forEach(function (c) {
        var r = c.getBoundingClientRect(), dx = cx - (r.left + r.width / 2), dy = r0.top + 10 - r.top;
        c.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) rotate(' + (dx > 0 ? -2 : 2) + 'deg) scale(.9)';
        c.style.opacity = '0';
      });
      void mao.offsetWidth;
      cartas.forEach(function (c, j) {
        var atraso = (0.1 + j * 0.075).toFixed(3) + 's';
        c.style.transition = 'transform .6s cubic-bezier(.2,.85,.25,1) ' + atraso + ', opacity .25s ease ' + atraso;
        c.style.transform = ''; c.style.opacity = '';
      });
      setTimeout(function () { cartas.forEach(function (c) { c.style.transition = ''; }); }, 1200);
    } else {
      cartas.forEach(function (c) { c.style.transform = ''; });
      void mao.offsetWidth;
      cartas.forEach(function (c) { c.style.transition = ''; });
    }
  };
  Tintim.prototype.escolherCarta = function (i, p) {
    if (this.est.status !== 'jogando' || this.ativa !== i) return;
    var st = this.est.palavras[i], certo = letras(this.plenas[i].texto), cand = letras(p);
    if (st.riscadas.indexOf(p) >= 0) return;
    this.cancelarConfirmacaoDica();
    // carta que contradiz a terminação já travada é riscada sem custo: a dedução foi do jogador
    var trav = travadas(st), conflito = trav.some(function (k) { return cand[k] !== certo[k]; });
    if (conflito) {
      st.riscadas.push(p); this._riscarAnim = [p]; Som.risco();
      this.aviso('“' + p + '” não combina com as letras já fixadas. Riscada, sem custo.');
      this.salvar(); this.atualizar(); return;
    }
    var arr = this.digitado[i];
    for (var k = 0; k < arr.length; k++) arr[k] = cand[k];
    this.marcas[i] = null;
    this.escolhida[i] = p;
    this.aviso('“' + p + '” nas casas. Aperte ↵ Enviar para conferir.');
    this.atualizar();
    if (!REDUZIR) {
      var cels = this.elPalavras[i].querySelectorAll('.tin-cel');
      Array.prototype.forEach.call(cels, function (cel, q) {
        setTimeout(function () { cel.classList.remove('tin-bate'); void cel.offsetWidth; cel.classList.add('tin-bate'); Som.tecla(); }, q * 38);
      });
    } else Som.tecla();
  };

  Tintim.prototype.selecionar = function (i) {
    if (this.est.status !== 'jogando' || this.est.palavras[i].ok) return;
    this.ativa = i; this.aviso(''); this.cancelarConfirmacaoDica(); this.atualizar();
  };

  Tintim.prototype.aviso = function (txt) { this.elAviso.textContent = txt; };

  Tintim.prototype.teclaFisica = function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!this.elModal.hidden) { if (e.key === 'Escape') this.fecharModal(); return; }
    if (this.elDicaConfirma && !this.elDicaConfirma.hidden && e.key === 'Escape') { e.preventDefault(); this.cancelarConfirmacaoDica(); return; }
    var alvo = e.target;
    if (alvo && (alvo.tagName === 'INPUT' || alvo.tagName === 'TEXTAREA')) return;
    var k = e.key;
    if (k === 'Enter') { if (alvo && alvo.tagName === 'BUTTON' && !alvo.classList.contains('tin-palavra')) return; e.preventDefault(); this.tecla('enter'); }
    else if (k === 'Backspace') { e.preventDefault(); this.tecla('apagar'); }
    else if (k === 'ArrowRight' || k === 'ArrowDown') { e.preventDefault(); this.selecionar(this.proximaAberta(this.ativa)); }
    else if (k === 'ArrowLeft' || k === 'ArrowUp') { e.preventDefault(); this.selecionar(this.anteriorAberta(this.ativa)); }
    else if (k.length === 1 && /[a-zçà-ÿ]/i.test(k)) { e.preventDefault(); this.tecla(k.toLowerCase()); }
  };

  Tintim.prototype.anteriorAberta = function (de) {
    var n = this.plenas.length;
    for (var k = 1; k <= n; k++) { var i = (de - k + n * 2) % n; if (!this.est.palavras[i].ok) return i; }
    return -1;
  };

  Tintim.prototype.tecla = function (k) {
    if (this.est.status !== 'jogando' || this.ativa < 0 || this._conferindo) return;
    this.cancelarConfirmacaoDica();
    var i = this.ativa, arr = this.digitado[i], fixas = travadas(this.est.palavras[i]);
    if (k === 'enter') return this.enviar();
    if (this.escolhida[i]) { // mexeu nas casas: a carta deixa de estar escolhida
      this.escolhida[i] = null;
      if (k !== 'apagar') { for (var y = 0; y < arr.length; y++) if (fixas.indexOf(y) < 0) arr[y] = ''; }
    }
    if (this.marcas[i]) { // depois de um palpite errado, a próxima tecla limpa as casas não fixadas
      this.marcas[i] = null;
      for (var z = 0; z < arr.length; z++) if (fixas.indexOf(z) < 0) arr[z] = '';
      if (k === 'apagar') { Som.apagar(); this.atualizar(); return; }
    }
    if (k === 'apagar') {
      for (var j = arr.length - 1; j >= 0; j--) {
        if (arr[j] && fixas.indexOf(j) < 0) { arr[j] = ''; Som.apagar(); this.aviso(''); this.atualizar(); return; }
      }
      return;
    }
    var letra = letras(k);
    if (!letra) return;
    for (var p = 0; p < arr.length; p++) {
      if (!arr[p]) {
        arr[p] = letra; Som.tecla(); this.atualizar();
        var cel = this.elPalavras[i].querySelectorAll('.tin-cel')[p];
        if (cel && !REDUZIR) { cel.classList.remove('tin-bate'); void cel.offsetWidth; cel.classList.add('tin-bate'); }
        return;
      }
    }
  };

  Tintim.prototype.enviar = function () {
    var self = this, i = this.ativa, arr = this.digitado[i], t = this.plenas[i];
    if (arr.some(function (c) { return !c; })) { this.aviso('Complete todas as letras da palavra.'); this.sacudir(i); return; }
    var st = this.est.palavras[i], palpite = arr.join(''), certo = letras(t.texto);
    this.escolhida[i] = null;
    if (palpite === certo) return this.acertar(i);
    if (st.palpites.indexOf(palpite) >= 0) { this.aviso('Você já tentou “' + palpite + '”. Não conta como erro.'); this.sacudir(i); return; }
    // cartas do leque são palavras do dicionário: dispensam a consulta
    var lq = this.leques[i] || [];
    if (lq.some(function (p) { return letras(p) === palpite; })) return this.errar(i, palpite);
    // palavra inexistente não conta como erro (evita "pescar" letras com palpites sem sentido)
    var chaves = [palpite], hif = [], q = 0;
    t.texto.split('').forEach(function (c) { if (c === '-') hif.push(q); else if (/[A-Za-zÀ-ÿ]/.test(c)) q++; });
    if (hif.length) { var h = palpite.split(''); hif.slice().reverse().forEach(function (pos) { h.splice(pos, 0, '-'); }); chaves.push(h.join('')); }
    this._conferindo = true;
    var idx = this.indice, chave = this.chave;
    var lento = setTimeout(function () { if (self._conferindo) self.aviso('Conferindo no dicionário…'); }, 250);
    Dic.existe(this.dicBase, chaves).catch(function () { return true; }).then(function (existe) {
      clearTimeout(lento); self._conferindo = false;
      if (self.chave !== chave || self.indice !== idx || self.est.status !== 'jogando' || self.ativa !== i) return;
      if (!existe) {
        self.aviso('“' + palpite + '” não está no dicionário. Não conta como erro.');
        self.sacudir(i); Som.apagar();
        return;
      }
      self.errar(i, palpite);
    });
  };

  Tintim.prototype.acertar = function (i) {
    var st = this.est.palavras[i], t = this.plenas[i];
    st.ok = true; Som.acerto();
    var novas = this.aplicarRima();
    this.aviso('“' + t.texto + '”: certo!' + (novas.length ? ' A rima se espalhou pelas outras palavras.' : ''));
    var b = this.elPalavras[i];
    if (!REDUZIR) { b.classList.add('tin-revela'); setTimeout(function () { b.classList.remove('tin-revela'); }, 900); }
    if (this.est.palavras.every(function (p) { return p.ok; })) return this.terminar(true);
    this.ativa = this.proximaAberta(i);
    this.salvar(); this.atualizar();
    this.animarRima(novas);
  };
  Tintim.prototype.animarRima = function (novas) {
    if (REDUZIR || !novas || !novas.length) return;
    var self = this;
    novas.forEach(function (n, j) {
      var cel = self.elPalavras[n[0]].querySelectorAll('.tin-cel')[n[1]];
      if (!cel) return;
      setTimeout(function () { cel.classList.remove('tin-rima-nova'); void cel.offsetWidth; cel.classList.add('tin-rima-nova'); }, 450 + j * 45);
    });
    setTimeout(function () { Som.leque(Math.min(6, novas.length)); }, 400);
  };

  Tintim.prototype.errar = function (i, palpite) {
    var st = this.est.palavras[i], t = this.plenas[i], certo = letras(t.texto), lq = this.leques[i];
    if (lq && st.dicas >= DEGRAU.leque) {
      lq.forEach(function (p) { if (letras(p) === palpite && st.riscadas.indexOf(p) < 0) { st.riscadas.push(p); this._riscarAnim = [p]; } }, this);
    }
    st.palpites.push(palpite);
    st.erros++; this.est.erros++; Som.erro();
    this.sacudir(i);
    var fb = retorno(palpite, certo);
    this.digitado[i] = palpite.split('');
    this.marcas[i] = fb;
    var nv = 0, nl = 0;
    fb.forEach(function (m, k) { if (st.rima.indexOf(k) >= 0) return; if (m === 'v') nv++; if (m === 'l') nl++; });
    var restam = MAX_ERROS - this.est.erros;
    var partes = [nv ? nv + (nv === 1 ? ' no lugar' : ' no lugar') : '', nl ? nl + ' fora do lugar' : ''].filter(Boolean);
    var resumo = partes.length ? ' ' + partes.join(', ') + '.' : ' Nenhuma dessas letras está na palavra.';
    this.aviso(restam > 0 ? 'Não é essa.' + resumo + ' ' + (restam === 1 ? 'Resta 1 erro.' : 'Restam ' + restam + ' erros.') : '');
    if (this.est.erros >= MAX_ERROS) { this.salvar(); return this.terminar(false); }
    this.salvar(); this.atualizar();
    if (!st.dicas) this.mostrarLeque(false, this.elHist);
  };

  Tintim.prototype.dica = function () {
    if (this.est.status !== 'jogando' || this.ativa < 0) return;
    if (store.get('dicaConfirmada') !== this.hoje) { this.pedirConfirmacaoDica(); return; }
    this.aplicarDica(false);
  };
  Tintim.prototype.pedirConfirmacaoDica = function () {
    this.elDicaConfirma.hidden = false;
    this.btnDica.hidden = true;
    var b = this.elDicaConfirma.querySelector('.tin-dica-ok');
    if (b) b.focus();
  };
  Tintim.prototype.cancelarConfirmacaoDica = function () {
    if (!this.elDicaConfirma || this.elDicaConfirma.hidden) return;
    this.elDicaConfirma.hidden = true;
    this.btnDica.hidden = false;
  };
  Tintim.prototype.aplicarDica = function (confirmou) {
    if (this.est.status !== 'jogando' || this.ativa < 0 || this._conferindo) return;
    if (confirmou) { store.set('dicaConfirmada', this.hoje); this.cancelarConfirmacaoDica(); }
    var i = this.ativa, st = this.est.palavras[i], t = this.plenas[i], lq = this.leques[i];
    var g = this.proximoDegrau(i), certo = letras(t.texto);
    if (this.marcas[i]) { // limpa o último palpite das casas
      this.marcas[i] = null;
      var trav = travadas(st);
      for (var z = 0; z < certo.length; z++) if (trav.indexOf(z) < 0) this.digitado[i][z] = '';
    }
    this.escolhida[i] = null;
    st.erros++; this.est.erros++;
    var restam = MAX_ERROS - this.est.erros;
    var resto = restam > 0 ? ' ' + (restam === 1 ? 'Resta 1 erro.' : 'Restam ' + restam + ' erros.') : '';
    st.dicas = DEGRAU[g];
    var alvo = null;
    if (g === 'pista') {
      this._animarPista = i; Som.tecla(); alvo = this.elPista;
      this.aviso('Pista dada.' + resto);
    } else if (g === 'leque') {
      this._animarLeque = i;
      Som.leque(lq.length);
      this.aviso('Leque aberto: ' + lq.length + ' rimas, só uma é a certa.' + resto);
    } else if (g === 'risca') {
      var fora = embaralhar(this.erradasVivas(i), semente(this.desafio.id + ':risca:' + i)).slice(0, 2);
      fora.forEach(function (p) { st.riscadas.push(p); });
      this._riscarAnim = fora;
      Som.risco(); alvo = this.elLeque;
      this.aviso((fora.length === 1 ? 'Uma carta riscada.' : 'Duas cartas riscadas.') + ' Restam ' + (lq.length - st.riscadas.length) + ' no leque.' + resto);
    } else {
      st.revelada = true; st.ok = true;
      Som.acerto();
      this.aviso('A palavra era “' + t.texto + '”.' + resto);
      var b = this.elPalavras[i];
      if (!REDUZIR) { b.classList.add('tin-revela'); setTimeout(function () { b.classList.remove('tin-revela'); }, 900); }
      if (this.est.erros < MAX_ERROS) {
        var novas = this.aplicarRima();
        if (this.est.palavras.every(function (p) { return p.ok; })) return this.terminar(true);
        this.ativa = this.proximaAberta(i);
        this.salvar(); this.atualizar(); this.animarRima(novas);
        return;
      }
    }
    if (this.est.erros >= MAX_ERROS) { this.salvar(); return this.terminar(false); }
    this.salvar(); this.atualizar();
    if (alvo) this.mostrarLeque(true, alvo); // a Dica fica no cabeçalho: traz o resultado de volta à vista
  };

  Tintim.prototype.sacudir = function (i) {
    if (REDUZIR) return;
    var b = this.elPalavras[i];
    b.classList.remove('tin-sacode'); void b.offsetWidth; b.classList.add('tin-sacode');
  };

  Tintim.prototype.terminar = function (venceu) {
    this.est.status = venceu ? 'ganhou' : 'perdeu';
    this.salvar();
    if (this.diario) this.registrarEstat(venceu);
    if (venceu) Som.carro(); else Som.erro();
    this.atualizar();
    var self = this;
    this.raiz.querySelectorAll('.tin-func').forEach(function (f, n) {
      setTimeout(function () { f.classList.add('tin-revelada'); f.setAttribute('aria-label', f.textContent); }, REDUZIR ? 0 : 120 * n);
    });
    setTimeout(function () { self.mostrarFim(true); }, REDUZIR ? 0 : 700);
  };

  Tintim.prototype.registrarEstat = function (venceu) {
    var e = store.get('estat', { jogados: 0, vitorias: 0, seq: 0, melhor: 0, ultimo: 0, dist: [0, 0, 0, 0, 0, 0, 0] });
    if (e.ultimo === this.numeroHoje) return;
    e.jogados++;
    if (venceu) {
      e.vitorias++;
      e.seq = e.ultimo === this.numeroHoje - 1 && e.seq > 0 ? e.seq + 1 : 1;
      e.melhor = Math.max(e.melhor, e.seq);
      e.dist[Math.min(this.est.erros, 6)]++;
    } else e.seq = 0;
    e.ultimo = this.numeroHoje;
    if (!venceu) e.ultimoPerdido = this.numeroHoje;
    store.set('estat', e);
  };

  Tintim.prototype.textoCompartilhar = function () {
    var linha = this.est.palavras.map(function (p) { return !p.ok ? '⬜' : p.dicas ? '💡' : (p.erros ? '🔳' : '⬛'); }).join('');
    var cab = 'Tintim v3 ' + (this.diario ? 'nº ' + this.numeroHoje : '(arquivo ' + this.desafio.id + ')');
    var res = this.est.status === 'ganhou' ? this.est.erros + '/' + MAX_ERROS + ' erros' : 'X/' + MAX_ERROS;
    var url = location.href.split('#')[0].split('?')[0];
    return cab + ' · ' + res + '\n' + linha + '\n' + url;
  };

  Tintim.prototype.mostrarFim = function (animar) {
    var self = this, f = this.elFim, venceu = this.est.status === 'ganhou';
    f.innerHTML = '';
    f.className = 'tin-fim tin-visivel' + (animar && !REDUZIR ? ' tin-entra' : '');
    f.appendChild(el('p', 'tin-fim-titulo', venceu ? (this.est.erros === 0 ? 'Impecável.' : 'Muito bem.') : 'Não foi desta vez.'));
    var frase = el('p', 'tin-fim-frase', this.desafio.frase.replace(/[\[\]]/g, ''));
    f.appendChild(frase);
    if (this.desafio.glossario) {
      f.appendChild(el('h4', 'tin-sub', 'Palavras de hoje'));
      var dl = el('dl', 'tin-glossario');
      Object.keys(this.desafio.glossario).forEach(function (k) {
        var dt = el('dt'); var a = el('button', 'tin-link', k); a.type = 'button';
        a.addEventListener('click', function () { self.abrirModal('dicionario', k); });
        dt.appendChild(a); dl.appendChild(dt); dl.appendChild(el('dd', null, self.desafio.glossario[k]));
      });
      f.appendChild(dl);
    }
    this.lequeDoDia(f);
    if (this.desafio.autor) f.appendChild(el('p', 'tin-credito', 'Autoria: ' + this.desafio.autor));
    var acoes = el('div', 'tin-acoes');
    var bc = el('button', 'tin-btn', 'Compartilhar'); bc.type = 'button';
    bc.addEventListener('click', function () { self.compartilhar(); });
    acoes.appendChild(bc);
    var be = el('button', 'tin-btn tin-btn-linha', 'Estatísticas'); be.type = 'button';
    be.addEventListener('click', function () { self.abrirModal('estat'); });
    acoes.appendChild(be);
    var bd = el('button', 'tin-btn tin-btn-linha', 'Dicionário'); bd.type = 'button';
    bd.addEventListener('click', function () { self.abrirModal('dicionario'); });
    acoes.appendChild(bd);
    f.appendChild(acoes);
    if (this.diario) {
      var cd = el('p', 'tin-contagem');
      var tick = function () {
        var ms = msAteMeiaNoiteSP(), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60;
        cd.textContent = 'Próximo desafio em ' + h + 'h ' + ('0' + m).slice(-2) + 'min ' + ('0' + s).slice(-2) + 's (horário de Brasília)';
      };
      tick(); clearInterval(this._cd); this._cd = setInterval(tick, 1000);
      f.appendChild(cd);
    } else {
      var bd = el('button', 'tin-btn tin-btn-linha', 'Voltar ao desafio do dia'); bd.type = 'button';
      bd.addEventListener('click', function () { history.replaceState(null, '', location.pathname); self.carregar((self.numeroHoje - 1) % self.dados.desafios.length, true); });
      f.appendChild(bd);
    }
    if (animar) setTimeout(function () { f.scrollIntoView({ behavior: REDUZIR ? 'auto' : 'smooth', block: 'start' }); }, 50);
    this.avisarAltura();
  };

  // depois do jogo: as rimas que não eram, com definições curtas (o aprendizado do dia)
  Tintim.prototype.lequeDoDia = function (f) {
    var self = this, d = this.desafio, defs = d.verbetes || {};
    var grupos = [], vistos = {};
    var abertos = this.plenas.map(function (t, i) { return i; }).filter(function (i) { return self.leques[i] && self.est.palavras[i].dicas >= DEGRAU.leque; });
    var todos = this.plenas.map(function (t, i) { return i; }).filter(function (i) { return self.leques[i]; });
    function montar(idx) {
      var box = el('div', 'tin-ld');
      idx.forEach(function (i) {
        var certa = self.plenas[i].texto;
        if (vistos[norm(certa)]) return; vistos[norm(certa)] = true;
        var g = el('div', 'tin-ld-grupo');
        var cab = el('p', 'tin-ld-cab'); cab.appendChild(document.createTextNode('No leque de ')); cab.appendChild(el('strong', null, certa)); cab.appendChild(document.createTextNode(', as que não eram:'));
        g.appendChild(cab);
        var dl = el('dl', 'tin-ld-lista');
        self.leques[i].forEach(function (p) {
          if (letras(p) === letras(certa)) return;
          var dt = el('dt'), a = el('button', 'tin-link', p); a.type = 'button';
          a.addEventListener('click', function () { self.abrirModal('dicionario', p); });
          dt.appendChild(a); dl.appendChild(dt); dl.appendChild(el('dd', null, defs[p] || ''));
        });
        g.appendChild(dl); box.appendChild(g);
      });
      return box;
    }
    if (!todos.length) return;
    var sec = el('section', 'tin-leque-dia');
    sec.appendChild(el('h4', 'tin-sub', 'Leque do dia'));
    if (abertos.length) sec.appendChild(montar(abertos));
    var resto = todos.filter(function (i) { return abertos.indexOf(i) < 0 && !vistos[norm(self.plenas[i].texto)]; });
    if (resto.length) {
      var det = el('details', 'tin-ld-mais');
      det.appendChild(el('summary', null, abertos.length ? 'Ver os outros leques de hoje' : 'Ver os leques de hoje (as rimas que não eram)'));
      det.appendChild(montar(resto));
      det.addEventListener('toggle', function () { self.avisarAltura(); });
      sec.appendChild(det);
    }
    f.appendChild(sec);
  };

  Tintim.prototype.compartilhar = function () {
    var txt = this.textoCompartilhar(), self = this;
    if (navigator.share && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)) {
      navigator.share({ text: txt }).catch(function () {});
      return;
    }
    var ok = function () { self.aviso('Resultado copiado. É só colar.'); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(ok, function () { self.copiarManual(txt); });
    else this.copiarManual(txt);
  };
  Tintim.prototype.copiarManual = function (txt) {
    var ta = el('textarea'); ta.value = txt; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); this.aviso('Resultado copiado. É só colar.'); } catch (e) { this.aviso(txt); }
    document.body.removeChild(ta);
  };

  /* ---------- modais ---------- */
  Tintim.prototype.abrirModal = function (tipo, arg) {
    var self = this, m = this.elModal;
    this._foco = document.activeElement;
    m.innerHTML = '';
    var caixa = el('div', 'tin-caixa' + (tipo === 'dicionario' ? ' tin-caixa-dic' : ''));
    var cab = el('div', 'tin-caixa-cab');
    var h = el('h2', 'tin-caixa-titulo', { ajuda: 'Como jogar', arquivo: 'Arquivo', estat: 'Estatísticas', dicionario: 'Dicionário' }[tipo]);
    h.id = 'tin-modal-titulo';
    m.setAttribute('aria-labelledby', h.id);
    cab.appendChild(h);
    var fx = this.botaoIcone('fechar', 'Fechar', function () { self.fecharModal(); });
    cab.appendChild(fx);
    caixa.appendChild(cab);
    var cont = el('div', 'tin-caixa-corpo');
    caixa.appendChild(cont);
    m.appendChild(caixa);
    m.onclick = function (e) { if (e.target === m) self.fecharModal(); };
    this['modal_' + tipo](cont, arg);
    m.hidden = false;
    if (!REDUZIR) { m.classList.remove('tin-abre'); void m.offsetWidth; m.classList.add('tin-abre'); }
    var foco = caixa.querySelector('input') || fx;
    setTimeout(function () { foco.focus(); }, 30);
    m.onkeydown = function (e) {
      if (e.key !== 'Tab') return;
      var f = caixa.querySelectorAll('button, input, a[href]');
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    };
  };
  Tintim.prototype.fecharModal = function () {
    this.elModal.hidden = true; this.elModal.innerHTML = '';
    if (this._foco && this._foco.focus) this._foco.focus();
  };

  Tintim.prototype.modal_ajuda = function (c) {
    c.innerHTML =
      '<p>Todo dia, uma <em>descrição</em> esconde uma frase curta cujas palavras principais <strong>rimam entre si</strong> (assonância).</p>' +
      '<div class="tin-exemplo"><p class="tin-ex-desc">“Uma musácea autocrática ventila um réptil.”</p><p class="tin-ex-resp">A <strong>banana tirana abana</strong> o <strong>iguana</strong>.</p></div>' +
      '<ul class="tin-lista">' +
      '<li>Cada palavra plena aparece como <strong>casas, uma por letra</strong>. Artigos, preposições e outras palavrinhas são só <strong>um traço</strong> e se revelam no fim.</li>' +
      '<li>Toque numa palavra para escolhê-la: o <span class="tin-ex-trecho">trecho da descrição</span> que fala dela fica destacado. Digite e aperte <strong>↵ Enviar</strong>.</li>' +
      '<li>Todo palpite precisa ser <strong>uma palavra que existe</strong>; se não estiver no dicionário, não vale e não conta como erro.</li>' +
      '<li>Errou? Cada letra do palpite ganha uma cor: <span class="tin-ex-cel tin-verde">a</span> <strong>verde</strong> (sublinhada) está no lugar certo; <span class="tin-ex-cel tin-laranja">r</span> <strong>laranja</strong> (com ponto) está na palavra, em outro lugar; <span class="tin-ex-cel tin-ausente">t</span> <strong>cinza</strong> não está. Seus palpites ficam anotados embaixo da frase, e o teclado se pinta com o que você já sabe da palavra escolhida.</li>' +
      '<li><strong>A rima se espalha:</strong> acertou uma palavra, a terminação comum já vem <strong>preenchida</strong> nas outras (<span class="tin-ex-cel tin-rima">ú</span><span class="tin-ex-cel tin-rima">r</span><span class="tin-ex-cel tin-rima">i</span><span class="tin-ex-cel tin-rima">o</span>). Aí é só achar o começo.</li>' +
      '</ul>' +
      '<h3 class="tin-sub">A dica, em degraus</h3>' +
      '<ul class="tin-lista">' +
      '<li>Travou? Toque em <strong>Dica (−1)</strong>, no cabeçalho. Ela vale para a palavra escolhida e sobe um degrau por vez: <strong>1.</strong> uma <strong>pista</strong> (classe e origem da palavra); <strong>2.</strong> um <strong>leque de cartas</strong> que rimam e têm o mesmo número de letras, só uma é a certa; <strong>3.</strong> <strong>risca duas</strong> cartas erradas; <strong>4.</strong> <strong>revela</strong> a palavra.</li>' +
      '<li>Toque numa carta para pô-la nas casas e aperte <strong>↵ Enviar</strong>. Se errar, a carta é <s>riscada</s>.</li>' +
      '<li>Você tem <strong>' + MAX_ERROS + ' erros</strong>. Contam um erro cada palpite errado (de palavra que existe) e cada degrau da dica; no sexto, o jogo acaba.</li>' +
      '<li>O <strong>Dicionário</strong> fica fechado durante a partida e abre no fim, com as <strong>Palavras de hoje</strong> e o <strong>Leque do dia</strong> (as rimas que não eram). No resultado compartilhado, 💡 marca a palavra resolvida com dica.</li>' +
      '</ul>' +
      '<p class="tin-pequeno">Acentos, cedilha e hífen não importam: <em>tugurio</em> vale <em>tugúrio</em>. Um desafio novo à meia-noite, horário de Brasília. Esta é a versão 3, em teste; as versões anteriores continuam no ar: <a href="../v2/">v2</a> e <a href="../">v1</a>.</p>';
  };

  Tintim.prototype.modal_arquivo = function (c) {
    var self = this;
    c.appendChild(el('p', 'tin-pequeno', 'Versão de teste: todos os desafios ficam liberados aqui. O progresso do arquivo não entra nas estatísticas.'));
    var ul = el('ol', 'tin-arquivo');
    this.dados.desafios.forEach(function (d, i) {
      var li = el('li');
      var b = el('button', 'tin-arq-item'); b.type = 'button';
      var st = store.get('arq:' + d.id, null);
      var marca = st && st.status === 'ganhou' ? '●' : st && st.status === 'perdeu' ? '×' : '○';
      b.innerHTML = '<span class="tin-arq-n">' + d.id + '</span><span class="tin-arq-desc"></span><span class="tin-arq-st" aria-hidden="true">' + marca + '</span>';
      b.querySelector('.tin-arq-desc').textContent = d.descricao;
      b.setAttribute('aria-label', 'Desafio ' + d.id + (st ? ', ' + (st.status === 'ganhou' ? 'resolvido' : st.status === 'perdeu' ? 'não resolvido' : 'em andamento') : ''));
      b.addEventListener('click', function () {
        self.fecharModal();
        try { history.replaceState(null, '', '?n=' + d.id); } catch (e) {}
        self.carregar(i, false);
      });
      li.appendChild(b); ul.appendChild(li);
    });
    c.appendChild(ul);
  };

  Tintim.prototype.modal_estat = function (c) {
    var e = store.get('estat', { jogados: 0, vitorias: 0, seq: 0, melhor: 0, ultimo: 0, dist: [0, 0, 0, 0, 0, 0, 0] });
    if (e.ultimo && e.ultimo < this.numeroHoje - 1) e.seq = 0;
    var pct = e.jogados ? Math.round(100 * e.vitorias / e.jogados) : 0;
    var g = el('div', 'tin-numeros');
    [[e.jogados, 'Jogados'], [pct + '%', 'Vitórias'], [e.seq, 'Sequência'], [e.melhor, 'Melhor sequência']].forEach(function (x) {
      var d = el('div', 'tin-num'); d.appendChild(el('span', 'tin-num-v', String(x[0]))); d.appendChild(el('span', 'tin-num-r', x[1])); g.appendChild(d);
    });
    c.appendChild(g);
    c.appendChild(el('h3', 'tin-sub', 'Erros por vitória'));
    var max = Math.max.apply(null, e.dist.concat([1]));
    var dist = el('div', 'tin-dist');
    e.dist.forEach(function (v, i) {
      var l = el('div', 'tin-dist-linha');
      l.appendChild(el('span', 'tin-dist-n', String(i)));
      var b = el('span', 'tin-dist-barra', String(v)); b.style.width = Math.max(8, 100 * v / max) + '%';
      l.appendChild(b); dist.appendChild(l);
    });
    c.appendChild(dist);
    c.appendChild(el('p', 'tin-pequeno', 'Contam apenas os desafios do dia.'));
  };

  /* ---------- dicionário ---------- */
  var Dic = {
    indice: null, cache: {},
    carregarIndice: function (base) {
      if (this.indice) return Promise.resolve(this.indice);
      var self = this;
      return fetch(base + 'dicionario/_indice.json').then(function (r) { return r.json(); }).then(function (j) {
        self.indice = { meta: j, set: new Set(j.arquivos) }; return self.indice;
      });
    },
    fatia: function (chave) {
      var p = chave.replace(/[^a-z]/g, '') + '____';
      for (var L = 6; L >= 2; L--) if (this.indice.set.has(p.slice(0, L))) return p.slice(0, L);
      return null;
    },
    existe: function (base, chaves) {
      var self = this;
      return this.carregarIndice(base).then(function () {
        return Promise.all(chaves.map(function (c) {
          var f = self.fatia(c);
          if (!f) return false;
          var p = self.cache[f] || (self.cache[f] = fetch(base + 'dicionario/' + f + '.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }));
          return p.then(function (d) { return !!d[c]; });
        }));
      }).then(function (rs) { return rs.some(Boolean); });
    },
    buscar: function (base, termo) {
      var self = this, chave = norm(termo).trim();
      return this.carregarIndice(base).then(function () {
        var f = self.fatia(chave);
        if (!f) return { exatos: [], sugestoes: [] };
        var p = self.cache[f] || (self.cache[f] = fetch(base + 'dicionario/' + f + '.json').then(function (r) { return r.json(); }));
        return p.then(function (dados) {
          var exatos = dados[chave] || [];
          var sug = [];
          for (var k in dados) { if (k !== chave && k.indexOf(chave) === 0) { sug.push(dados[k][0][0]); if (sug.length >= 40) break; } }
          sug = sug.filter(function (v, i, a) { return a.indexOf(v) === i; }).sort(function (a, b) { return a.length - b.length || a.localeCompare(b, 'pt'); }).slice(0, 24);
          return { exatos: exatos, sugestoes: sug };
        });
      });
    }
  };

  Tintim.prototype.modal_dicionario = function (c, termo) {
    var self = this;
    var form = el('form', 'tin-busca'); form.setAttribute('role', 'search');
    var inp = el('input', 'tin-campo');
    inp.type = 'search'; inp.placeholder = 'Buscar palavra…'; inp.setAttribute('aria-label', 'Buscar palavra no dicionário');
    inp.autocomplete = 'off'; inp.autocapitalize = 'off'; inp.spellcheck = false;
    var bt = el('button', 'tin-btn', 'Buscar'); bt.type = 'submit';
    form.appendChild(inp); form.appendChild(bt);
    c.appendChild(form);
    var res = el('div', 'tin-dic-res'); res.setAttribute('aria-live', 'polite');
    c.appendChild(res);
    var nota = el('p', 'tin-pequeno tin-dic-nota', 'Wikcionário em português (CC BY-SA 4.0), via kaikki.org. Busca sem acento: “tugurio” encontra “tugúrio”.');
    c.appendChild(nota);
    var tempo = null, ultimo = '';
    function buscar(t) {
      t = t.trim();
      if (!t) { res.innerHTML = ''; return; }
      if (t === ultimo) return; ultimo = t;
      res.innerHTML = '<p class="tin-pequeno">Buscando…</p>';
      Dic.buscar(self.dicBase, t).then(function (r) {
        if (t !== ultimo) return;
        res.innerHTML = '';
        if (!r.exatos.length) res.appendChild(el('p', 'tin-pequeno', 'Nenhum verbete exato para “' + t + '”.'));
        r.exatos.forEach(function (v) {
          var art = el('article', 'tin-verbete');
          var h = el('h3', 'tin-verb-pal', v[0]);
          h.appendChild(el('span', 'tin-verb-classe', ' ' + v[1]));
          art.appendChild(h);
          var ol = el('ol', 'tin-verb-defs');
          v[2].forEach(function (g) {
            var li = el('li');
            var mm = g.match(/(?:do verbo|feminino de|masculino de|plural de|variante de|grafia variante de|forma de) ([A-Za-zÀ-ÿ-]+)/);
            if (mm) {
              var i0 = g.indexOf(mm[1], mm.index);
              li.appendChild(document.createTextNode(g.slice(0, i0)));
              var a = el('button', 'tin-link', mm[1]); a.type = 'button';
              a.addEventListener('click', function () { inp.value = mm[1]; buscar(mm[1]); });
              li.appendChild(a);
              li.appendChild(document.createTextNode(g.slice(i0 + mm[1].length)));
            } else li.textContent = g;
            ol.appendChild(li);
          });
          art.appendChild(ol); res.appendChild(art);
        });
        if (r.sugestoes.length) {
          res.appendChild(el('h4', 'tin-sub', r.exatos.length ? 'Veja também' : 'Palavras que começam assim'));
          var ul = el('ul', 'tin-sugestoes');
          r.sugestoes.forEach(function (s) {
            var li = el('li'), a = el('button', 'tin-link', s); a.type = 'button';
            a.addEventListener('click', function () { inp.value = s; buscar(s); });
            li.appendChild(a); ul.appendChild(li);
          });
          res.appendChild(ul);
        }
      }).catch(function () { res.innerHTML = '<p class="tin-pequeno">Não foi possível consultar o dicionário agora.</p>'; });
    }
    inp.addEventListener('input', function () { clearTimeout(tempo); tempo = setTimeout(function () { buscar(inp.value); }, 250); });
    form.addEventListener('submit', function (e) { e.preventDefault(); clearTimeout(tempo); ultimo = ''; buscar(inp.value); });
    if (termo) { inp.value = termo; buscar(termo); }
  };

  /* ---------- iframe: informa a altura ao site hospedeiro ---------- */
  Tintim.prototype.avisarAltura = function () {
    if (window.parent === window) return;
    var h = document.documentElement.scrollHeight;
    try { window.parent.postMessage({ tipo: 'tintim:altura', altura: h }, '*'); } catch (e) {}
  };

  window.TintimV3 = {
    montar: function (alvo, opcoes) {
      var r = typeof alvo === 'string' ? document.querySelector(alvo) : alvo;
      return (window.TintimV3._ultima = new Tintim(r, opcoes));
    },
    _norm: norm, _analisar: analisar, _retorno: retorno
  };

  if (SCRIPT && SCRIPT.hasAttribute('data-auto')) {
    var alvo = document.querySelector(SCRIPT.getAttribute('data-auto') || '#tintim');
    if (alvo) window.TintimV3.montar(alvo);
  }
})();
