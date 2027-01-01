(function () {
  var CHAVE = "bolao-resultado-v1";
  var API = "https://servicebus2.caixa.gov.br/portaldeloterias/api/megasena";
  var arquivo = "";
  var oficial = null;

  var painelCola = document.getElementById("painel-cola");
  var painelRank = document.getElementById("painel-rank");
  var cola = document.getElementById("cola");
  var errosEl = document.getElementById("erros");
  var statusEl = document.getElementById("status-sorteio");
  var bolas = document.getElementById("bolas");
  var faixa = document.getElementById("faixa");
  var resumo = document.getElementById("resumo");
  var ranking = document.getElementById("ranking");
  var tituloRank = document.getElementById("titulo-rank");
  var avisoSim = document.getElementById("aviso-sim");

  function sorteioFixo() {
    var fixo = window.BolaoSorteio;
    if (!fixo || !fixo.dezenas || fixo.dezenas.length !== 6) return null;
    return {
      status: "sorteado",
      concurso: fixo.concurso,
      data: fixo.data,
      dezenas: Bolao.ordenar(fixo.dezenas.slice()),
      premios: []
    };
  }

  function lerArquivo() {
    arquivo = window.BolaoApostas || localStorage.getItem(CHAVE) || "";
  }

  function jogadores() {
    return Bolao.parse(arquivo).jogadores;
  }

  function mostrarErros(erros) {
    errosEl.innerHTML = "";
    if (!erros || !erros.length) return;
    var box = document.createElement("div");
    box.className = "erros";
    box.textContent = erros.length + " linha(s) ignorada(s). Confira o arquivo final.";
    errosEl.appendChild(box);
  }

  function moeda(valor) {
    var n = Number(valor);
    if (!isFinite(n)) return "";
    return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  function dataParaTempo(texto) {
    var p = String(texto || "").split("/");
    if (p.length !== 3) return 0;
    return new Date(Number(p[2]), Number(p[1]) - 1, Number(p[0])).getTime();
  }

  function dezenasDe(json) {
    var lista = json.listaDezenas || [];
    return Bolao.ordenar(lista.map(Number).filter(function (n) { return n >= 1 && n <= 60; }));
  }

  async function obter(numero) {
    var url = numero ? API + "/" + numero : API;
    var res = await fetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error("A Caixa não respondeu.");
    return res.json();
  }

  async function buscarVirada() {
    var alvo = Bolao.dataAlvo(new Date());
    if (!oficial || oficial.status !== "sorteado") {
      statusEl.textContent = "Consultando o concurso de " + alvo + "…";
    }
    var ultimo = await obter();
    if (ultimo.dataApuracao === alvo) return pacote(ultimo, "sorteado");
    if (ultimo.dataProximoConcurso === alvo) {
      return {
        status: "aguardando",
        concurso: ultimo.numeroConcursoProximo,
        data: ultimo.dataProximoConcurso,
        estimativa: ultimo.valorEstimadoProximoConcurso
      };
    }
    var alvoTempo = dataParaTempo(alvo);
    var ultimoTempo = dataParaTempo(ultimo.dataApuracao);
    if (ultimoTempo > alvoTempo) {
      var lo = Math.max(1, ultimo.numero - 200);
      var hi = ultimo.numero;
      while (lo <= hi) {
        var mid = Math.floor((lo + hi) / 2);
        var item = await obter(mid);
        if (item.dataApuracao === alvo) return pacote(item, "sorteado");
        if (dataParaTempo(item.dataApuracao) < alvoTempo) lo = mid + 1;
        else hi = mid - 1;
      }
    }
    return { status: "indisponivel", data: alvo };
  }

  function pacote(json, status) {
    return {
      status: status,
      concurso: json.numero,
      data: json.dataApuracao,
      dezenas: dezenasDe(json),
      premios: json.listaRateioPremio || []
    };
  }

  function pintarBolas(dezenas, ouro) {
    bolas.innerHTML = "";
    (dezenas || []).forEach(function (n) {
      var b = document.createElement("span");
      b.className = "bola" + (ouro ? " ouro" : "");
      b.textContent = Bolao.pad(n);
      bolas.appendChild(b);
    });
  }

  function pintarSorteio() {
    faixa.innerHTML = "";
    bolas.innerHTML = "";
    if (!oficial) return;
    if (oficial.status === "sorteado" && oficial.dezenas && oficial.dezenas.length === 6) {
      statusEl.textContent = "Concurso " + oficial.concurso + " · " + oficial.data;
      pintarBolas(oficial.dezenas, false);
      oficial.premios.slice(0, 3).forEach(function (p) {
        var pill = document.createElement("span");
        pill.className = "pill";
        pill.textContent = p.descricaoFaixa + ": " + p.numeroDeGanhadores + " · " + moeda(p.valorPremio);
        faixa.appendChild(pill);
      });
      return;
    }
    if (oficial.status === "aguardando") {
      statusEl.textContent = "A Mega da Virada ainda não saiu. Concurso " + oficial.concurso + " · " + oficial.data + ".";
      if (oficial.estimativa) {
        var pill = document.createElement("span");
        pill.className = "pill espera";
        pill.textContent = "Estimativa " + moeda(oficial.estimativa);
        faixa.appendChild(pill);
      }
      return;
    }
    statusEl.textContent = "Não encontrei o sorteio de " + (oficial.data || Bolao.dataAlvo(new Date())) + ".";
  }

  function classeSelo(qtd) {
    if (qtd >= 6) return "selo";
    if (qtd === 5) return "selo q5";
    if (qtd === 4) return "selo q4";
    return "selo baixo";
  }

  function desenharRanking(dezenas, simulado) {
    var pessoas = jogadores();
    ranking.innerHTML = "";
    resumo.innerHTML = "";
    if (!pessoas.length) {
      painelRank.hidden = true;
      return;
    }
    painelRank.hidden = false;
    if (painelCola) painelCola.hidden = true;
    if (!dezenas || dezenas.length !== 6) {
      tituloRank.textContent = "Ranking";
      var espera = document.createElement("p");
      espera.className = "nota";
      espera.textContent = "Os jogos já estão nesta página. O ranking aparece quando a Mega da Virada sair, ou numa simulação.";
      ranking.appendChild(espera);
      return;
    }

    tituloRank.textContent = simulado ? "Simulação" : "Ranking";
    var lista = Bolao.comparar(pessoas, dezenas);
    var senas = 0;
    var quinas = 0;
    var quadras = 0;
    lista.forEach(function (p) {
      p.jogos.forEach(function (j) {
        if (j.qtd === 6) senas += 1;
        if (j.qtd === 5) quinas += 1;
        if (j.qtd === 4) quadras += 1;
      });
    });
    [
      [senas, "sena", "senas", true],
      [quinas, "quina", "quinas", false],
      [quadras, "quadra", "quadras", false]
    ].forEach(function (par) {
      var pill = document.createElement("span");
      pill.className = par[3] && par[0] > 0 ? "pill sena" : "pill";
      pill.textContent = par[0] + " " + (par[0] === 1 ? par[1] : par[2]);
      resumo.appendChild(pill);
    });

    lista.forEach(function (p, i) {
      var det = document.createElement("details");
      det.className = "lugar" + (i === 0 ? " lider" : "");
      if (i === 0) det.open = true;
      var sum = document.createElement("summary");
      var pos = document.createElement("span");
      pos.className = "pos";
      pos.textContent = String(i + 1);
      var meio = document.createElement("span");
      var quem = document.createElement("span");
      quem.className = "quem";
      quem.textContent = p.nome;
      var sub = document.createElement("span");
      sub.className = "sub";
      sub.textContent = p.qtdNoMelhor + (p.qtdNoMelhor === 1 ? " jogo nesse nível" : " jogos nesse nível") + " · " + p.soma + " acertos no total";
      meio.appendChild(quem);
      meio.appendChild(document.createElement("br"));
      meio.appendChild(sub);
      var selo = document.createElement("span");
      selo.className = classeSelo(p.melhor);
      selo.textContent = Bolao.rotuloAcertos(p.melhor);
      sum.appendChild(pos);
      sum.appendChild(meio);
      sum.appendChild(selo);
      det.appendChild(sum);

      var miolo = document.createElement("div");
      miolo.className = "miolo";
      p.jogos.forEach(function (j) {
        var row = document.createElement("div");
        row.className = "aposta";
        var nums = document.createElement("span");
        j.numeros.forEach(function (n, idx) {
          if (idx) nums.appendChild(document.createTextNode("  "));
          var pedaco = document.createElement("span");
          var acertou = j.acertos.indexOf(n) !== -1;
          pedaco.className = acertou ? "hit" : "miss";
          pedaco.textContent = Bolao.pad(n);
          nums.appendChild(pedaco);
        });
        var qtd = document.createElement("span");
        qtd.textContent = Bolao.rotuloAcertos(j.qtd);
        row.appendChild(nums);
        row.appendChild(qtd);
        miolo.appendChild(row);
      });
      det.appendChild(miolo);
      ranking.appendChild(det);
    });
  }

  if (document.getElementById("guardar")) {
    document.getElementById("guardar").addEventListener("click", function () {
      var lido = Bolao.parse(cola.value);
      mostrarErros(lido.erros);
      if (!lido.jogadores.length) return;
      arquivo = cola.value.trim() + "\n";
      localStorage.setItem(CHAVE, arquivo);
      cola.value = "";
      desenharRanking(oficial && oficial.dezenas, false);
    });
  }

  document.getElementById("simular").addEventListener("click", function () {
    var partes = document.getElementById("simulacao").value.trim().split(/[\s,;]+/).filter(Boolean);
    var numeros = [];
    var ok = partes.length === 6;
    partes.forEach(function (p) {
      var n = Number(p);
      if (!/^\d{1,2}$/.test(p) || n < 1 || n > 60 || numeros.indexOf(n) !== -1) ok = false;
      numeros.push(n);
    });
    if (!ok) {
      avisoSim.textContent = "Informe 6 dezenas diferentes entre 1 e 60.";
      avisoSim.className = "aviso";
      return;
    }
    if (!jogadores().length) {
      avisoSim.textContent = "Os jogos do bolão não carregaram.";
      avisoSim.className = "aviso";
      return;
    }
    avisoSim.textContent = "Simulação. Estas dezenas não são o sorteio da Caixa.";
    avisoSim.className = "aviso ok";
    faixa.innerHTML = "";
    pintarBolas(Bolao.ordenar(numeros), true);
    statusEl.textContent = "Simulação. Estas dezenas não são o sorteio da Caixa.";
    desenharRanking(Bolao.ordenar(numeros), true);
  });

  document.getElementById("atualizar").addEventListener("click", consultar);

  async function consultar() {
    var fixo = sorteioFixo();
    if (fixo) {
      oficial = fixo;
      pintarSorteio();
      desenharRanking(oficial.dezenas, false);
    }
    try {
      var daCaixa = await buscarVirada();
      if (daCaixa.status === "sorteado" && daCaixa.dezenas && daCaixa.dezenas.length === 6) {
        oficial = daCaixa;
        pintarSorteio();
        desenharRanking(oficial.dezenas, false);
        return;
      }
      if (!fixo) {
        oficial = daCaixa;
        pintarSorteio();
        desenharRanking(null, false);
      }
    } catch (e) {
      if (!fixo) {
        oficial = { status: "indisponivel" };
        statusEl.textContent = "Não consegui consultar a Caixa agora. Dá para simular as 6 dezenas abaixo.";
      }
    }
  }

  lerArquivo();
  if (painelCola) painelCola.hidden = true;
  if (sorteioFixo()) {
    oficial = sorteioFixo();
    pintarSorteio();
    desenharRanking(oficial.dezenas, false);
  }
  consultar();
})();
