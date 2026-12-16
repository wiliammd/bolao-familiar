window.Bolao = (function () {
  var JOGOS = 10;
  var DEZENAS = 6;
  var WHATSAPP = "5518997606921";

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  function ordenar(nums) {
    return nums.slice().sort(function (a, b) {
      return a - b;
    });
  }

  function inteiro(teto) {
    var limite = Math.floor(0x100000000 / teto) * teto;
    var buf = new Uint32Array(1);
    var valor = 0;
    do {
      if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(buf);
      else buf[0] = Math.floor(Math.random() * 0x100000000);
      valor = buf[0];
    } while (valor >= limite);
    return valor % teto;
  }

  function jogoAleatorio() {
    var pool = [];
    var i;
    for (i = 1; i <= 60; i++) pool.push(i);
    for (i = pool.length - 1; i > pool.length - 1 - DEZENAS; i--) {
      var j = inteiro(i + 1);
      var tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }
    return ordenar(pool.slice(pool.length - DEZENAS));
  }

  function linhaJogo(indice, numeros) {
    return pad(indice) + " | " + ordenar(numeros).map(pad).join(" ");
  }

  function formatJogador(nome, jogos) {
    var linhas = ["JOGADOR: " + nome.trim()];
    jogos.forEach(function (nums, i) {
      linhas.push(linhaJogo(i + 1, nums));
    });
    return linhas.join("\n") + "\n";
  }

  function linkWhatsApp(texto) {
    return "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(texto);
  }

  function parse(text) {
    var jogadores = [];
    var erros = [];
    var atual = null;
    String(text || "").split(/\r?\n/).forEach(function (raw, idx) {
      var line = raw.trim();
      var nline = idx + 1;
      if (!line || line.charAt(0) === "#") return;

      var head = line.match(/^JOGADOR:\s*(.+)$/i);
      if (head) {
        var nome = head[1].trim();
        if (!nome) {
          erros.push({ linha: nline, motivo: "JOGADOR sem nome" });
          atual = null;
          return;
        }
        atual = { nome: nome, jogos: [] };
        jogadores.push(atual);
        return;
      }

      if (!atual) {
        erros.push({ linha: nline, motivo: "Linha fora de um bloco JOGADOR:" });
        return;
      }

      var m = line.match(/^(\d{1,2})\s*\|\s*(.+)$/);
      if (!m) {
        erros.push({ linha: nline, motivo: "Use o formato 01 | 01 02 03 04 05 06" });
        return;
      }

      var indice = Number(m[1]);
      var partes = m[2].trim().split(/[\s,;]+/).filter(Boolean);
      var numeros = [];
      var invalido = false;
      partes.forEach(function (p) {
        if (!/^\d{1,2}$/.test(p)) invalido = true;
        var n = Number(p);
        if (n < 1 || n > 60) invalido = true;
        numeros.push(n);
      });
      var unicos = [];
      numeros.forEach(function (n) {
        if (unicos.indexOf(n) === -1) unicos.push(n);
      });
      if (invalido || partes.length !== 6 || unicos.length !== 6 || indice < 1) {
        erros.push({ linha: nline, motivo: "O jogo precisa ter 6 dezenas diferentes entre 1 e 60" });
        return;
      }
      atual.jogos.push({ indice: indice, numeros: ordenar(unicos) });
    });

    return {
      jogadores: jogadores.filter(function (j) { return j.jogos.length > 0; }),
      erros: erros
    };
  }

  function arquivoFinal(jogadores) {
    var blocos = [];
    jogadores.forEach(function (p) {
      var feitos = p.jogos.filter(function (j) { return j.feito; });
      if (!feitos.length) return;
      var linhas = ["JOGADOR: " + p.nome.trim()];
      feitos.forEach(function (j) {
        linhas.push(linhaJogo(j.indice, j.numeros));
      });
      blocos.push(linhas.join("\n"));
    });
    return blocos.length ? blocos.join("\n\n") + "\n" : "";
  }

  function comparar(jogadores, sorteio) {
    var alvo = {};
    sorteio.forEach(function (n) { alvo[n] = true; });
    var lista = jogadores.map(function (p) {
      var jogos = p.jogos.map(function (j) {
        var acertos = j.numeros.filter(function (n) { return alvo[n]; });
        return { indice: j.indice, numeros: j.numeros, acertos: acertos, qtd: acertos.length };
      });
      var melhor = 0;
      var soma = 0;
      jogos.forEach(function (j) {
        if (j.qtd > melhor) melhor = j.qtd;
        soma += j.qtd;
      });
      var qtdNoMelhor = jogos.filter(function (j) { return j.qtd === melhor; }).length;
      return { nome: p.nome, jogos: jogos, melhor: melhor, qtdNoMelhor: qtdNoMelhor, soma: soma };
    });
    lista.sort(function (a, b) {
      return b.melhor - a.melhor || b.qtdNoMelhor - a.qtdNoMelhor || b.soma - a.soma || a.nome.localeCompare(b.nome, "pt");
    });
    return lista;
  }

  function chaveJogo(nome, jogo) {
    return nome.trim().toLocaleLowerCase("pt") + "|" + jogo.indice + "|" + ordenar(jogo.numeros).join("-");
  }

  function dataAlvo(hoje) {
    var data = hoje || new Date();
    var ano = data.getMonth() === 11 ? data.getFullYear() + 1 : data.getFullYear();
    return "01/01/" + ano;
  }

  function rotuloAcertos(qtd) {
    if (qtd === 6) return "Sena";
    if (qtd === 5) return "Quina";
    if (qtd === 4) return "Quadra";
    return qtd + (qtd === 1 ? " acerto" : " acertos");
  }

  return {
    JOGOS: JOGOS,
    DEZENAS: DEZENAS,
    WHATSAPP: WHATSAPP,
    pad: pad,
    ordenar: ordenar,
    jogoAleatorio: jogoAleatorio,
    formatJogador: formatJogador,
    linkWhatsApp: linkWhatsApp,
    parse: parse,
    arquivoFinal: arquivoFinal,
    comparar: comparar,
    chaveJogo: chaveJogo,
    dataAlvo: dataAlvo,
    rotuloAcertos: rotuloAcertos
  };
})();
