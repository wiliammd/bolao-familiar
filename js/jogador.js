(function () {
  var CHAVE = "bolao-rascunho-v1";
  var atual = 0;
  var nome = "";
  var jogos = Array.from({ length: Bolao.JOGOS }, function () { return []; });

  var elNome = document.getElementById("nome");
  var elPassos = document.getElementById("passos");
  var elTitulo = document.getElementById("titulo-jogo");
  var elEscolhidas = document.getElementById("escolhidas");
  var elGrade = document.getElementById("grade");
  var elRevisao = document.getElementById("revisao");
  var elAviso = document.getElementById("aviso");
  var avisoJogo = document.getElementById("aviso-jogo");
  var btnAleatorio = document.getElementById("aleatorio");
  var btnLimpar = document.getElementById("limpar-jogo");
  var btnAnterior = document.getElementById("anterior");
  var btnProximo = document.getElementById("proximo");
  var btnFinalizar = document.getElementById("finalizar");
  var btnPix = document.getElementById("copiar-pix");
  var avisoPix = document.getElementById("pix-aviso");
  var btnPixEnvio = document.getElementById("copiar-pix-envio");
  var avisoPixEnvio = document.getElementById("pix-aviso-envio");
  var dialogEnvio = document.getElementById("envio");
  var avisoNome = document.getElementById("nome-aviso");
  var elNomeModal = document.getElementById("nome-modal");
  var avisoNomeModal = document.getElementById("nome-aviso-modal");
  var checagem = false;
  var PIX = "18997606921";

  function carregar() {
    try {
      var salvo = JSON.parse(localStorage.getItem(CHAVE) || "null");
      if (!salvo || !Array.isArray(salvo.jogos) || salvo.jogos.length !== Bolao.JOGOS) return;
      nome = String(salvo.nome || "");
      atual = Math.min(Bolao.JOGOS - 1, Math.max(0, Number(salvo.atual) || 0));
      salvo.jogos.forEach(function (jogo, i) {
        jogos[i] = Array.isArray(jogo) ? Bolao.ordenar(jogo.filter(function (n) {
          return n >= 1 && n <= 60;
        })).slice(0, 6) : [];
      });
    } catch (e) {
      localStorage.removeItem(CHAVE);
    }
  }

  function salvar() {
    localStorage.setItem(CHAVE, JSON.stringify({ nome: nome, atual: atual, jogos: jogos }));
  }

  function aviso(texto, ok) {
    elAviso.textContent = texto || "";
    elAviso.className = ok ? "aviso ok" : "aviso";
  }

  function incompletos() {
    var faltam = [];
    if (!nome.trim()) faltam.push("nome");
    jogos.forEach(function (jogo, i) {
      if (jogo.length !== 6) faltam.push(i + 1);
    });
    return faltam;
  }

  function desenhar() {
    elTitulo.textContent = "Jogo " + Bolao.pad(atual + 1);
    btnAnterior.disabled = atual === 0;
    btnProximo.disabled = atual === Bolao.JOGOS - 1;

    elPassos.innerHTML = "";
    jogos.forEach(function (jogo, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "passo" + (jogo.length === 6 ? " ok" : "") + (i === atual ? " atual" : "") + (checagem && jogo.length !== 6 ? " falta" : "");
      b.textContent = String(i + 1);
      b.setAttribute("aria-label", "Jogo " + (i + 1));
      b.addEventListener("click", function () {
        irPara(i);
      });
      elPassos.appendChild(b);
    });

    elEscolhidas.innerHTML = "";
    for (var s = 0; s < 6; s++) {
      var slot = document.createElement("button");
      slot.type = "button";
      var n = jogos[atual][s];
      slot.className = "slot" + (n ? " cheia" : "");
      slot.textContent = n ? Bolao.pad(n) : String(s + 1);
      if (n) {
        slot.addEventListener("click", (function (num) {
          return function () { alternar(num); };
        })(n));
      } else {
        slot.disabled = true;
      }
      elEscolhidas.appendChild(slot);
    }

    elGrade.innerHTML = "";
    for (var d = 1; d <= 60; d++) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dez";
      btn.textContent = Bolao.pad(d);
      var marcado = jogos[atual].indexOf(d) !== -1;
      btn.setAttribute("aria-pressed", marcado ? "true" : "false");
      btn.addEventListener("click", (function (num) {
        return function () { alternar(num); };
      })(d));
      elGrade.appendChild(btn);
    }

    elRevisao.innerHTML = "";
    jogos.forEach(function (jogo, i) {
      var li = document.createElement("li");
      var b = document.createElement("button");
      b.type = "button";
      var etiqueta = document.createElement("span");
      etiqueta.textContent = "Jogo " + Bolao.pad(i + 1);
      var nums = document.createElement("span");
      nums.className = "nums" + (jogo.length === 6 ? "" : " vazio");
      if (checagem && jogo.length !== 6) b.className = "falta";
      nums.textContent = jogo.length === 6 ? jogo.map(Bolao.pad).join("  ") : "incompleto";
      b.appendChild(etiqueta);
      b.appendChild(nums);
      b.addEventListener("click", function () {
        irPara(i);
        document.getElementById("titulo-jogo").scrollIntoView({ behavior: "smooth", block: "center" });
      });
      li.appendChild(b);
      elRevisao.appendChild(li);
    });

    if (nome.trim()) avisoNome.textContent = "";
  }

  function jogosProntos() {
    return jogos.every(function (jogo) { return jogo.length === 6; });
  }

  function nomePronto(valor) {
    var texto = String(valor || "").trim();
    return texto.length >= 3 && /[A-Za-zÀ-ÿ]/.test(texto);
  }

  function guardarNome(valor) {
    nome = String(valor || "");
    elNome.value = nome;
    if (nome.trim()) {
      elNome.classList.remove("falta");
      avisoNome.textContent = "";
    }
    salvar();
  }

  function abrirEnvio() {
    elNomeModal.value = nome.trim();
    avisoNomeModal.textContent = nomePronto(nome) ? "" : "Escreva seu nome completo.";
    avisoPixEnvio.textContent = "";
    document.getElementById("envio-marca").textContent = nomePronto(nome) ? "Para enviar os jogos" : "Qual é o seu nome?";
    if (!dialogEnvio.open) dialogEnvio.showModal();
    if (!nomePronto(elNomeModal.value)) {
      setTimeout(function () { elNomeModal.focus(); }, 0);
    }
  }

  function irPara(indice) {
    var chegouNoDez = atual !== indice && indice === Bolao.JOGOS - 1;
    atual = indice;
    salvar();
    desenhar();
    if (chegouNoDez && !nomePronto(nome)) abrirEnvio();
  }

  function avisarTroca(jogoFeito) {
    avisoJogo.classList.remove("erro");
    if (jogoFeito >= Bolao.JOGOS) {
      avisoJogo.textContent = "";
      return;
    }
    avisoJogo.textContent = "Jogo " + jogoFeito + " preenchido. Agora preencha o jogo " + (jogoFeito + 1) + ".";
  }

  function seguirSeCompletou(indice, antesTinhaSeis) {
    if (antesTinhaSeis || jogos[indice].length !== 6) return false;
    if (indice < Bolao.JOGOS - 1) atual = indice + 1;
    avisarTroca(indice + 1);
    return atual === Bolao.JOGOS - 1 && indice !== atual;
  }

  function depoisDeJogo(antesProntos) {
    if (antesProntos || !jogosProntos()) return;
    abrirEnvio();
  }

  function alternar(num) {
    var antesProntos = jogosProntos();
    var indice = atual;
    var antesTinhaSeis = jogos[indice].length === 6;
    var jogo = jogos[indice].slice();
    var i = jogo.indexOf(num);
    if (i >= 0) jogo.splice(i, 1);
    else if (jogo.length >= 6) {
      aviso("Este jogo já tem 6 dezenas. Toque numa marcada para trocar.");
      return;
    } else jogo.push(num);
    jogos[indice] = Bolao.ordenar(jogo);
    aviso("");
    if (i >= 0) {
      avisoJogo.textContent = "";
      avisoJogo.classList.remove("erro");
    }
    var foiParaDez = seguirSeCompletou(indice, antesTinhaSeis);
    salvar();
    desenhar();
    depoisDeJogo(antesProntos);
    if (foiParaDez && !nomePronto(nome)) abrirEnvio();
  }

  elNome.addEventListener("input", function () {
    nome = elNome.value;
    aviso("");
    if (nome.trim()) {
      elNome.classList.remove("falta");
      avisoNome.textContent = "";
    } else {
      avisoNome.textContent = "Sem o nome não dá para saber de quem são os jogos.";
    }
    salvar();
    desenhar();
  });

  btnAleatorio.addEventListener("click", function () {
    var antesProntos = jogosProntos();
    var indice = atual;
    var antesTinhaSeis = jogos[indice].length === 6;
    jogos[indice] = Bolao.jogoAleatorio();
    aviso("");
    var foiParaDez = seguirSeCompletou(indice, antesTinhaSeis);
    salvar();
    desenhar();
    depoisDeJogo(antesProntos);
    if (foiParaDez && !nomePronto(nome)) abrirEnvio();
  });

  btnLimpar.addEventListener("click", function () {
    jogos[atual] = [];
    aviso("");
    salvar();
    desenhar();
  });

  btnAnterior.addEventListener("click", function () {
    if (atual > 0) irPara(atual - 1);
  });

  function explicarFalhas() {
    var textos = [];
    var primeiroJogo = -1;
    var faltam = [];
    jogos.forEach(function (jogo, i) {
      if (jogo.length === 6) return;
      faltam.push(i + 1);
      if (primeiroJogo < 0) primeiroJogo = i;
    });
    if (faltam.length === 1) {
      textos.push("O jogo " + faltam[0] + " está incompleto. Marque 6 dezenas.");
    } else if (faltam.length > 1) {
      textos.push("Estes jogos estão incompletos: " + faltam.join(", ") + ". Cada um precisa de 6 dezenas.");
    }
    return { textos: textos, primeiroJogo: primeiroJogo };
  }

  btnProximo.addEventListener("click", function () {
    if (atual < Bolao.JOGOS - 1) irPara(atual + 1);
  });

  function copiarPix(destino) {
    var pronto = function () { destino.textContent = "Chave PIX copiada."; };
    var falhou = function () { destino.textContent = "Não copiou. A chave é " + PIX + "."; };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(PIX).then(pronto).catch(function () {
        copiarPixManual() ? pronto() : falhou();
      });
    } else if (!copiarPixManual()) falhou();
    else pronto();
  }

  btnPix.addEventListener("click", function () { copiarPix(avisoPix); });
  btnPixEnvio.addEventListener("click", function () { copiarPix(avisoPixEnvio); });

  function copiarPixManual() {
    var campo = document.createElement("textarea");
    campo.value = PIX;
    campo.setAttribute("readonly", "");
    campo.style.position = "fixed";
    campo.style.left = "-9999px";
    document.body.appendChild(campo);
    campo.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    document.body.removeChild(campo);
    return ok;
  }

  btnFinalizar.addEventListener("click", function () {
    var falhas = explicarFalhas();
    if (falhas.textos.length) {
      checagem = true;
      var texto = falhas.textos.join(" ");
      aviso(texto);
      atual = falhas.primeiroJogo;
      avisoJogo.classList.add("erro");
      avisoJogo.textContent = texto;
      salvar();
      desenhar();
      document.getElementById("titulo-jogo").scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    checagem = false;
    aviso("");
    abrirEnvio();
  });

  document.getElementById("fechar-envio").addEventListener("click", function () {
    dialogEnvio.close();
  });

  elNomeModal.addEventListener("input", function () {
    avisoNomeModal.textContent = "";
    guardarNome(elNomeModal.value);
  });

  document.getElementById("enviar-whats").addEventListener("click", function () {
    if (!nomePronto(elNomeModal.value)) {
      avisoNomeModal.textContent = "Escreva seu nome completo antes de enviar.";
      elNomeModal.classList.add("falta");
      elNomeModal.focus();
      return;
    }
    elNomeModal.classList.remove("falta");
    guardarNome(elNomeModal.value.trim());
    if (!jogosProntos()) {
      avisoNomeModal.textContent = "Nome anotado. Termine os 10 jogos antes de enviar.";
      return;
    }
    var texto = Bolao.formatJogador(nome.trim(), jogos);
    var url = Bolao.linkWhatsApp(texto);
    window.__ultimoTexto = texto;
    window.__ultimoLink = url;
    location.href = url;
  });

  carregar();
  elNome.value = nome;
  desenhar();
})();
