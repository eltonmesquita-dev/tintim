#!/usr/bin/env python3
"""Teste de ponta a ponta da v3 num navegador sem tela (Playwright + Chrome).
Uso: sirva a raiz do repositório (python3 -m http.server 8765) e rode:
     python3 v3/testes/jogar_v3.py [http://127.0.0.1:8765] [pasta-das-capturas]
"""
import sys
from playwright.sync_api import sync_playwright

URL = (sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8765').rstrip('/')
OUT = sys.argv[2] if len(sys.argv) > 2 else '/tmp'
erros_js = []

def ok(cond, msg):
    print(('  ok  ' if cond else '  FALHOU  ') + msg)
    if not cond: raise SystemExit(1)

def digitar(pg, palavra, espera=700):
    for ch in palavra: pg.keyboard.press(ch)
    pg.keyboard.press('Enter'); pg.wait_for_timeout(espera)

def n_erros(pg): return pg.locator('.tin-marca.tin-usada').count()
def classes(loc): return loc.get_attribute('class') or ''

with sync_playwright() as p:
    nav = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = nav.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: erros_js.append(str(e)))
    pg.on('console', lambda m: m.type == 'error' and erros_js.append(m.text))

    print('Desafio 1: validação, retorno completo, teclado, degraus, rima travada')
    pg.goto(URL + '/v3/?n=1'); pg.wait_for_selector('.tin-modal:not([hidden])')
    ok('dica, em degraus' in pg.inner_text('.tin-modal').lower(), 'Como jogar explica os degraus')
    pg.click('.tin-modal .tin-icone[aria-label="Fechar"]')
    ok(pg.locator('.tin-icone[aria-label="Dicionário"]').is_hidden(), 'dicionário escondido durante a partida')
    digitar(pg, 'xqzwkvb')
    ok(n_erros(pg) == 0 and 'não está no dicionário' in pg.inner_text('.tin-aviso'), 'palavra inexistente não conta erro')
    for _ in range(7): pg.keyboard.press('Backspace')
    digitar(pg, 'armario')
    ok(n_erros(pg) == 1, 'palpite válido errado custa 1 erro')
    linha = [classes(c) for c in pg.locator('.tin-hist .tin-mini').all()]
    ok(len(linha) == 7, 'histórico mostra o palpite')
    fb = ''.join('v' if 'mini-v' in c else 'l' if 'mini-l' in c else 'c' for c in linha)
    print('     armario x tugurio:', fb)
    ok(fb == 'cccc' + 'vvv' or fb == 'ccccvvv', 'retorno completo com regra de letras repetidas (r repetido fica cinza)')
    ok('tin-tec-v' in classes(pg.locator('.tin-tecla', has_text='r').first) and 'tin-tec-c' in classes(pg.locator('.tin-tecla', has_text='a').first), 'teclado pintado (r verde, a cinza)')
    ok(pg.locator('.tin-palavra').first.locator('.tin-ausente').count() == 4, 'casas da palavra mostram o cinza do palpite')
    pg.locator('.tin-palavra').nth(1).click(); pg.wait_for_timeout(200)
    ok(pg.locator('.tin-tec-v, .tin-tec-l, .tin-tec-c').count() == 0 and pg.locator('.tin-hist').is_hidden(), 'trocar de palavra troca o teclado e o histórico')
    pg.locator('.tin-palavra').first.click(); pg.wait_for_timeout(200)
    ok('dá uma pista' in pg.inner_text('.tin-dica'), 'Dica anuncia o degrau 1 (pista)')
    pg.click('.tin-dica'); pg.click('.tin-dica-ok'); pg.wait_for_timeout(700)
    ok(n_erros(pg) == 2 and 'tegere' in pg.inner_text('.tin-pista'), 'degrau 1: pista aparece, custa 1')
    ok('abre o leque' in pg.inner_text('.tin-dica'), 'próximo degrau: leque')
    pg.click('.tin-dica'); pg.wait_for_timeout(1300)
    ok(pg.locator('.tin-carta').count() == 5 and n_erros(pg) == 3, 'degrau 2: leque de 5, custa 1')
    pg.screenshot(path=OUT + '/tintim-v3-pista-leque.png')
    pg.click('.tin-carta[data-p="tugúrio"]'); pg.wait_for_timeout(500); pg.click('.tin-tecla-enviar'); pg.wait_for_timeout(1200)
    ok('tin-ok' in classes(pg.locator('.tin-palavra').first) and n_erros(pg) == 3, 'acertou pela carta, sem custo')
    rimas = [c.inner_text() for c in pg.locator('.tin-palavra').nth(1).locator('.tin-cel.tin-rima').all()]
    print('     murmúrio travado:', rimas)
    ok(''.join(rimas).lower() == 'úrio', 'a rima se espalhou: -ÚRIO preenchido e travado')
    pg.keyboard.press('m'); [pg.keyboard.press('Backspace') for _ in range(5)]
    ok(pg.locator('.tin-palavra').nth(1).locator('.tin-cel.tin-rima').count() == 4, 'apagar não remove a rima travada')
    digitar(pg, 'murm')
    ok('tin-ok' in classes(pg.locator('.tin-palavra').nth(1)), 'palpite só com as casas abertas (MURM + ÚRIO)')
    digitar(pg, 'perj')   # perjúrio: palavra que existe, errada
    ok(n_erros(pg) == 4, 'perjúrio conta como erro')
    pg.screenshot(path=OUT + '/tintim-v3-retorno-rima.png')
    digitar(pg, 'merc'); digitar(pg, 'aug', 1800)
    ok(pg.locator('.tin-fim.tin-visivel').count() == 1 and 'Muito bem' in pg.inner_text('.tin-fim'), 'desafio 1 vencido')
    ok(pg.locator('.tin-icone[aria-label="Dicionário"]').is_visible(), 'dicionário volta no fim')
    fim = pg.inner_text('.tin-fim')
    ok('PALAVRAS DE HOJE' in fim.upper() and 'LEQUE DO DIA' in fim.upper(), 'fim com Palavras de hoje e Leque do dia')
    txt = pg.evaluate('TintimV3._ultima.textoCompartilhar()')
    print('     compartilhar:', txt.replace('\n', ' | '))
    ok(txt.startswith('Tintim v3') and txt.split('\n')[1] == '💡⬛🔳⬛', 'compartilhar: 💡⬛🔳⬛')
    pg.locator('.tin-fim .tin-btn', has_text='Dicionário').click(); pg.fill('.tin-campo', 'tugurio'); pg.wait_for_timeout(1200)
    ok('habitação' in pg.inner_text('.tin-dic-res') or 'cabana' in pg.inner_text('.tin-dic-res') or 'choupana' in pg.inner_text('.tin-dic-res'), 'busca livre no dicionário depois do jogo')
    pg.keyboard.press('Escape')
    pg.locator('.tin-fim').scroll_into_view_if_needed(); pg.wait_for_timeout(300)
    pg.screenshot(path=OUT + '/tintim-v3-fim.png')

    print('Desafio 2: palavra com hífen e conferência no dicionário')
    pg.goto(URL + '/v3/?n=2'); pg.wait_for_selector('.tin-palavra')
    pg.locator('.tin-palavra').nth(3).click()
    digitar(pg, 'insistencia', 1200)
    ok(n_erros(pg) == 1, 'insistência (existe) conta como erro na casa de sub-reptícia')
    digitar(pg, 'subrepticia', 1500)
    ok('tin-ok' in classes(pg.locator('.tin-palavra').nth(3)), 'sub-reptícia aceita sem digitar o hífen')

    print('Desafio 5: derrota pela escada (4 degraus + 2)')
    pg.goto(URL + '/v3/?n=5'); pg.wait_for_selector('.tin-palavra')
    for _ in range(6): pg.click('.tin-dica'); pg.wait_for_timeout(450)
    pg.wait_for_timeout(1200)
    ok(pg.locator('.tin-fim.tin-visivel').count() == 1 and 'Não foi desta vez' in pg.inner_text('.tin-fim'), '6º erro encerra o jogo')

    print('Versões antigas e separação')
    pg.goto(URL + '/v2/?n=1'); pg.wait_for_selector('.tin-palavra')
    ok(pg.locator('.tin-hist').count() == 0, 'v2 continua como era')
    ks = pg.evaluate('Object.keys(localStorage)')
    ok(any(k.startswith('tintim-v3:') for k in ks), 'v3 grava com prefixo tintim-v3:')
    print('erros de JS:', erros_js or 'nenhum')
    ok(not erros_js, 'sem erros no console')
    nav.close()
print('TUDO OK')
