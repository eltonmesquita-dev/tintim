# Tintim v3: rima que se espalha, retorno completo e dica em degraus (em teste)

Versão 3, ao lado da v1 (raiz) e da v2 (`/v2/`), que continuam como estavam.
Endereço: https://eltonmesquita-dev.github.io/tintim/v3/ (`?n=1` … `?n=10` abre um desafio do arquivo).

## O que muda em relação à v2

- **A rima se espalha (travada):** acertou uma palavra, a terminação comum da frase (sem acento, de 2 a 4 letras, deixando sempre pelo menos 2 letras abertas) fica **preenchida e travada** nas outras, em cinza-escuro sublinhado. O cursor pula essas casas, o apagar não as remove e o palpite só precisa das casas abertas.
- **Retorno completo, como no Wordle:** todo palpite colore todas as letras: verde (sublinhada) = lugar certo; laranja (com ponto) = está em outro lugar; cinza = não está. Letras repetidas seguem a regra do Wordle; acento e cedilha não contam. Substitui a regra antiga de "até 3 letras".
- **Histórico** dos palpites da palavra selecionada embaixo da frase, e **teclado pintado** com o que se sabe da palavra selecionada (muda quando a seleção muda).
- **Só valem palavras que existem** no dicionário (consulta rápida a um pedaço do dicionário). Palavra inexistente ou palpite repetido: a palavra treme e não conta erro. Cartas do leque dispensam a consulta.
- **Dica em degraus**, por palavra, cada degrau −1: **pista** (classe e origem, escrita à mão em `ferramentas/gerar_desafios.py`) → **leque** de 5 rimas → **risca duas** → **revela**. Mantidos: escolher a carta com dois toques (carta + Enviar), carta errada riscada, carta que contradiz a rima travada riscada de graça.
- **O dicionário sai da partida:** o ícone some durante o jogo e volta no fim, junto com "Palavras de hoje", o "Leque do dia" e um botão "Dicionário" para busca livre.

## Pontuação

6 erros por desafio; o 6º encerra a partida. Custam 1 erro: palpite errado de palavra que existe (digitado ou carta) e cada degrau da dica. Não custam: palavra inexistente, palpite repetido, escolher carta (antes do Enviar), carta riscada de graça, acerto.

## Arquivos

- `index.html`, `tintim-v3.js`, `tintim-v3.css` (fontes e dicionário vêm de `../fontes` e `../dicionario`).
- `desafios.json`: gerado por `python3 v3/ferramentas/gerar_desafios.py` (na raiz), que confere leques, trechos e pistas.
- `testes/jogar_v3.py`: teste de ponta a ponta (Playwright). Com `python3 -m http.server 8765` na raiz: `python3 v3/testes/jogar_v3.py`.
- Progresso em `localStorage` com prefixo `tintim-v3:`; objeto global `TintimV3`.
