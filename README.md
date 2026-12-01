# Tintim

Jogo diário de palavras em português do Brasil. Todo dia, uma **descrição** esconde uma frase curta cujas palavras principais rimam entre si (assonância). O jogador reconstrói a frase, palavra por palavra.

> *Uma musácea autocrática ventila um réptil.* → **A banana tirana abana o iguana.**

Página de teste: https://eltonmesquita-dev.github.io/tintim/
Arquivo com todos os desafios (teste): `?n=1` … `?n=8`, ou o ícone de arquivo no cabeçalho.

## Como funciona

- Palavras plenas aparecem como casas (uma por letra); artigos, preposições, contrações e o verbo de ligação aparecem só como um traço e se revelam no fim.
- Acentos, cedilha, maiúsculas e hífen não contam na comparação (`tugurio` = `tugúrio`).
- 6 erros por desafio. A **Dica (−1)**, o texto **Dica (−1)** acima do teclado (não é uma tecla), revela uma letra e conta como erro. O palpite se envia pela tecla **↵ Enviar**.
- Palpite errado (palavra inteira) continua contando como erro, mas revela até 3 letras do próprio palpite: verde (sublinhada) = lugar certo, fica fixada; laranja (com ponto) = está na palavra em outro lugar, fica anotada sob a palavra. Verdes têm prioridade; letras repetidas seguem a regra do Wordle; sem acento/cedilha.
- Desafio novo à meia-noite de Brasília (`America/Sao_Paulo`). Progresso e estatísticas ficam no `localStorage` do navegador (chaves `tintim:*`).
- Som de máquina de escrever gerado na hora (Web Audio API), com botão para silenciar.

## Como adicionar desafios

Edite `desafios.json` e acrescente um item em `desafios`:

```json
{
  "id": 9,
  "autor": "Elton Mesquita",
  "descricao": "Uma musácea autocrática ventila um réptil.",
  "frase": "[A] banana tirana abana [o] iguana.",
  "glossario": { "banana": "fruto da bananeira.", "tirana": "despótica, autoritária." }
}
```

- Na `frase`, **palavras entre colchetes** são funcionais (só um traço na tela, o jogador não digita). Várias de uma vez: `[é a]`.
- Palavras fora dos colchetes são plenas (o jogador digita). Palavras com hífen funcionam (`sub-reptícia`).
- A pontuação fica fora dos colchetes.
- `inicio` (no topo do arquivo) é a data do desafio nº 1. O desafio do dia é `(dias desde o início) mod (número de desafios)`; para não repetir, acrescente desafios no fim da lista.
- O `glossario` aparece depois que o jogo termina (opcional).

Confira se as palavras novas existem no dicionário; se faltar alguma forma flexionada, inclua-a em `dicionario-suplemento.json` e regenere o dicionário (o script de pré-processamento está em `ferramentas/gerar_dicionario.py`).

## Dicionário

Verbetes do **Wikcionário em português** (pt.wiktionary.org), extraídos pelo projeto wiktextract e distribuídos por [kaikki.org](https://kaikki.org/ptwiktionary/). Licença **CC BY-SA 4.0** (atribuição obrigatória, já no rodapé do jogo). São cerca de 354 mil entradas (inclui formas flexionadas), em ~1.480 arquivos JSON estáticos em `dicionario/`, carregados sob demanda por prefixo (cada arquivo tem no máximo ~340 KB). Algumas formas que faltavam no Wikcionário estão em `dicionario-suplemento.json`, marcadas como "[suplemento Tintim]".

## Como embutir (por exemplo, no site da Brasil Paralelo)

O jogo é estático: HTML, CSS e JS puros, sem servidor, sem dependências externas (fontes incluídas em `fontes/`), todos os caminhos relativos e todo o CSS com prefixo `tin-` dentro de `.tin-app`.

**Opção 1: iframe (mais simples e isolado)**

```html
<iframe id="tintim" src="https://eltonmesquita-dev.github.io/tintim/"
        title="Tintim, o jogo diário da frase que rima"
        style="width:100%;max-width:720px;height:900px;border:0" loading="lazy"
        allow="clipboard-write; web-share"></iframe>
<script>
  // opcional: ajusta a altura do iframe ao conteúdo
  window.addEventListener('message', function (e) {
    if (e.data && e.data.tipo === 'tintim:altura') document.getElementById('tintim').style.height = e.data.altura + 'px';
  });
</script>
```

**Opção 2: direto na página (sem iframe)**, servindo os arquivos na mesma origem:

```html
<link rel="stylesheet" href="/jogos/tintim/tintim.css">
<div id="tintim"></div>
<script src="/jogos/tintim/tintim.js" data-auto="#tintim"></script>
```

O script descobre a pasta base pelo próprio endereço e carrega `desafios.json` e `dicionario/` dali. Também dá para montar manualmente: `Tintim.montar('#tintim', { base: '/jogos/tintim/' })`.

## Créditos e licenças

- Dicionário: Wikcionário (CC BY-SA 4.0), via kaikki.org / wiktextract.
- Fontes: Libre Caslon Text, Libre Caslon Display e Courier Prime (SIL Open Font License; textos em `fontes/`).
