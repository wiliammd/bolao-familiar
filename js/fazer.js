(function () {
  var CHAVE = "bolao-efetivar-v1";
  var estado = { jogadores: [] };

  var painelCola = document.getElementById("painel-cola");
  var painelLista = document.getElementById("painel-lista");
  var painelFinal = document.getElementById("painel-final");
  var cola = document.getElementById("cola");
  var errosEl = document.getElementById("erros");
  var lista = document.getElementById("lista");
  var contagem = document.getElementById("contagem");
  var finalEl = document.getElementById("final");
  var aviso = document.getElementById("aviso");

  function carregar() {
    try {
      var salvo = JSON.parse(localStorage.getItem(CHAVE) || "null");
      if (salvo && Array.isArray(salvo.jogadores)) estado = salvo;
    } catch (e) {
      localStorage.removeItem(CHAVE);
    }
  }

  function persistir() {
    localStorage.setItem(CHAVE, JSON.stringify(estado));
  }

  function total() {
    var jogos = 0;
    var feitos = 0;
    estado.jogadores.forEach(function (p) {
      p.jogos.forEach(function (j) {
        jogos += 1;
        if (j.feito) feitos += 1;
      });
    });
    return { jogos: jogos, feitos: feitos };
  }

  function mostrarErros(erros) {
    errosEl.innerHTML = "";
    if (!erros.length) return;
    var box = document.createElement("div");
    box.className = "erros";
    var titulo = document.createElement("strong");
    titulo.textContent = "Algumas linhas ficaram de fora";
    var ul = document.createElement("ul");
    erros.slice(0, 8).forEach(function (e) {
      var li = document.createElement("li");
      li.textContent = "Linha " + e.linha + ": " + e.motivo;
      ul.appendChild(li);
    });
    box.appendChild(titulo);
    box.appendChild(ul);
    errosEl.appendChild(box);
  }

  function atualizarFinal() {
    var texto = Bolao.arquivoFinal(estado.jogadores);
    finalEl.value = texto;
    var t = total();
    contagem.textContent = t.feitos + " de " + t.jogos + " efetivados";
    document.getElementById("copiar").disabled = !texto;
    document.getElementById("baixar").disabled = !texto;
  }

  function desenhar() {
    var tem = estado.jogadores.length > 0;
    painelLista.hidden = !tem;
    painelFinal.hidden = !tem;
    if (!tem) painelCola.hidden = false;
    lista.innerHTML = "";
    var linha = 0;
    estado.jogadores.forEach(function (p, pi) {
      var box = document.createElement("article");
      box.className = "jogador";
      var head = document.createElement("div");
      head.className = "jogador-head";
      var h = document.createElement("h3");
      h.textContent = p.nome;
      var feitos = p.jogos.filter(function (j) { return j.feito; }).length;
      var meta = document.createElement("span");
      meta.className = "nota";
      meta.textContent = feitos + "/" + p.jogos.length;
      var marcar = document.createElement("button");
      marcar.type = "button";
      marcar.className = "botao miudo";
      marcar.textContent = feitos === p.jogos.length ? "Desmarcar" : "Marcar todos";
      marcar.addEventListener("click", function () {
        var ligar = p.jogos.some(function (j) { return !j.feito; });
        p.jogos.forEach(function (j) { j.feito = ligar; });
        persistir();
        desenhar();
      });
      head.appendChild(h);
      head.appendChild(meta);
      head.appendChild(marcar);
      box.appendChild(head);

      p.jogos.forEach(function (j, ji) {
        var row = document.createElement("label");
        row.className = "jogo-linha" + (j.feito ? " feito" : "") + (linha % 2 ? " tom-b" : " tom-a");
        linha += 1;
        var check = document.createElement("input");
        check.type = "checkbox";
        check.checked = !!j.feito;
        check.addEventListener("change", function () {
          estado.jogadores[pi].jogos[ji].feito = check.checked;
          persistir();
          desenhar();
        });
        var idx = document.createElement("span");
        idx.className = "indice-aposta";
        idx.textContent = Bolao.pad(j.indice);
        idx.setAttribute("aria-label", "Aposta " + Bolao.pad(j.indice));
        var nums = document.createElement("span");
        nums.className = "nums";
        j.numeros.forEach(function (n) {
          var bola = document.createElement("span");
          bola.className = "bola";
          bola.textContent = Bolao.pad(n);
          nums.appendChild(bola);
        });
        row.appendChild(check);
        row.appendChild(idx);
        row.appendChild(nums);
        box.appendChild(row);
      });
      lista.appendChild(box);
    });
    if (tem) atualizarFinal();
  }

  document.getElementById("ler").addEventListener("click", function () {
    var lido = Bolao.parse(cola.value);
    mostrarErros(lido.erros);
    if (!lido.jogadores.length) {
      avisoTexto("Não encontrei nenhum jogador nesse texto.");
      return;
    }
    var feitos = {};
    estado.jogadores.forEach(function (p) {
      p.jogos.forEach(function (j) {
        if (j.feito) feitos[Bolao.chaveJogo(p.nome, j)] = true;
      });
    });
    estado.jogadores = lido.jogadores.map(function (p) {
      return {
        nome: p.nome,
        jogos: p.jogos.map(function (j) {
          return {
            indice: j.indice,
            numeros: j.numeros,
            feito: !!feitos[Bolao.chaveJogo(p.nome, j)]
          };
        })
      };
    });
    persistir();
    cola.value = "";
    aviso.textContent = "";
    painelCola.hidden = true;
    desenhar();
  });

  document.getElementById("mostrar-cola").addEventListener("click", function () {
    painelCola.hidden = false;
    painelCola.scrollIntoView({ behavior: "smooth" });
  });

  document.getElementById("limpar").addEventListener("click", function () {
    if (!confirm("Apagar a lista e os checks deste navegador?")) return;
    estado = { jogadores: [] };
    localStorage.removeItem(CHAVE);
    desenhar();
  });

  document.getElementById("copiar").addEventListener("click", function () {
    var texto = finalEl.value;
    if (!texto) return;
    var pronto = function () {
      aviso.textContent = "Arquivo copiado.";
      aviso.className = "aviso ok";
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(texto).then(pronto).catch(function () {
        finalEl.focus();
        finalEl.select();
        document.execCommand("copy");
        pronto();
      });
    } else {
      finalEl.focus();
      finalEl.select();
      document.execCommand("copy");
      pronto();
    }
  });

  document.getElementById("baixar").addEventListener("click", function () {
    var texto = finalEl.value;
    if (!texto) return;
    var blob = new Blob([texto], { type: "text/plain;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "bolao-mega-da-virada.txt";
    a.click();
    URL.revokeObjectURL(url);
  });

  function avisoTexto(msg) {
    var p = document.createElement("p");
    p.className = "aviso";
    p.textContent = msg;
    errosEl.appendChild(p);
  }

  carregar();
  if (estado.jogadores.length) painelCola.hidden = true;
  desenhar();
})();
