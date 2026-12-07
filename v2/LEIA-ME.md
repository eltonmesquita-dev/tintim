# Tintim v2: leque de rimas (em teste)

Versão 2 do Tintim, ao lado da versão 1 (que continua intacta na raiz do repositório).
Endereço planejado: https://eltonmesquita-dev.github.io/tintim/v2/ (`?n=1` … `?n=10` abre um desafio do arquivo).

## O que muda em relação à v1

- **Dica = leque de rimas, em escada, por palavra.** O botão **Dica (−1)** (no cabeçalho) vale para a palavra selecionada e mostra embaixo qual é o próximo passo:
  1. *abre o leque*: 5 cartas (às vezes 4) com palavras que rimam e têm **o mesmo número de letras** da resposta; só uma é a certa;
  2. *risca duas*: duas cartas erradas são riscadas;
  3. *revela a palavra*.
  Cada passo conta como **um erro** (−1).
- **Escolher uma carta** põe a palavra nas casas (com som de datilografia); o jogador confirma com **↵ Enviar**. Se errar, é um erro normal (com a recompensa de até 3 letras verdes/laranja) e a carta é riscada. Escolher não custa nada; só o Enviar conta.
- Carta que contradiz uma letra já fixada (verde) é **riscada de graça** ao ser tocada: a dedução já foi do jogador.
- **Rima como cruzamento:** depois da primeira palavra certa, a terminação comum da frase (até 4 letras, e sempre deixando pelo menos 2 letras para o jogador) aparece clarinha nas casas vazias das outras palavras.
- **Trecho da descrição:** ao escolher uma palavra, a parte da descrição que fala dela fica destacada; as já resolvidas ganham um sublinhado pontilhado.
- **Leque do dia:** no fim, as rimas que não eram, com definições curtas (do dicionário); os leques não abertos ficam num "Ver os leques de hoje".
- **Compartilhar:** `⬛` certa sem erro, `🔳` certa com erro, `💡` resolvida com dica, `⬜` não resolvida.
- Progresso e estatísticas separados da v1 (chaves `tintim-v2:*` no `localStorage`).

## Arquivos

- `index.html`, `tintim-v2.js`, `tintim-v2.css`: o jogo (as fontes e o dicionário vêm da pasta da v1, `../fontes` e `../dicionario`).
- `desafios.json`: **gerado** por `ferramentas/gerar_leques.py` a partir do `desafios.json` da v1 + a curadoria dos leques e trechos (dentro do script). Para mudar um leque, edite o script e rode `python3 v2/ferramentas/gerar_leques.py` na raiz; ele confere tamanho, rima, existência no dicionário e se nenhuma opção falsa é resposta do próprio desafio.
- `testes/jogar_v2.py`: teste de ponta a ponta (Playwright). Com `python3 -m http.server 8765` rodando na raiz: `python3 v2/testes/jogar_v2.py`.
- `teste-iframe.html`: página hospedeira simulada.

## Embutir

Igual à v1, trocando os nomes: `<script src=".../v2/tintim-v2.js" data-auto="#tintim">` ou `TintimV2.montar('#tintim', { base: '/jogos/tintim/v2/', dicBase: '/jogos/tintim/' })`. O iframe informa a altura com a mesma mensagem `tintim:altura`.
