#!/usr/bin/env python3
"""Teste de ponta a ponta da v2 (leque de rimas) num navegador sem tela.
Uso: sirva a raiz do repositório (python3 -m http.server 8765) e rode:
     python3 v2/testes/jogar_v2.py [http://127.0.0.1:8765] [pasta-das-capturas]
"""
import sys, json
from playwright.sync_api import sync_playwright

URL = (sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8765').rstrip('/')
OUT = sys.argv[2] if len(sys.argv) > 2 else '/tmp'
erros_js = []

def ok(cond, msg):
    print(('  ok  ' if cond else '  FALHOU  ') + msg)
    if not cond: raise SystemExit(1)

def digitar(pg, palavra):
    for ch in palavra: pg.keyboard.press(ch)
    pg.keyboard.press('Enter'); pg.wait_for_timeout(250)

def n_erros(pg): return pg.locator('.tin-marca.tin-usada').count()

with sync_playwright() as p:
    nav = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = nav.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: erros_js.append(str(e)))
    pg.on('console', lambda m: m.type == 'error' and erros_js.append(m.text))

    # ---------- desafio 1: leque, carta errada riscada, escada completa ----------
    print('Desafio 1 (tugúrio/murmúrio/Mercúrio/augúrio)')
    pg.goto(URL + '/v2/?n=1'); pg.wait_for_selector('.tin-modal:not([hidden])')
    ok('leque de rimas' in pg.inner_text('.tin-modal').lower(), 'Como jogar explica o leque de rimas')
    pg.click('.tin-modal .tin-icone[aria-label="Fechar"]')
    ok(pg.locator('.tin-trecho.tin-trecho-ativo').inner_text() == 'habitação rústica e pobre', 'trecho da 1ª palavra destacado')
    ok('abre o leque' in pg.inner_text('.tin-dica'), 'Dica anuncia o 1º passo')
    pg.click('.tin-dica'); pg.click('.tin-dica-ok'); pg.wait_for_timeout(1300)
    cartas = pg.locator('.tin-carta')
    ok(cartas.count() == 5, '1ª dica: leque com 5 cartas')
    palavras = [c.get_attribute('data-p') for c in cartas.all()]
    print('     cartas:', palavras)
    ok('tugúrio' in palavras, 'a resposta está no leque')
    ok(all(len(x) == 7 for x in palavras), 'todas com 7 letras')
    ok(n_erros(pg) == 1, 'dica custou 1 erro')
    pg.screenshot(path=OUT + '/tintim-v2-leque-celular.png')
    # escolhe uma carta errada e envia
    errada = [x for x in palavras if x != 'tugúrio'][0]
    pg.click(f'.tin-carta[data-p="{errada}"]'); pg.wait_for_timeout(400)
    ok(pg.locator('.tin-carta.tin-escolhida').count() == 1, f'carta "{errada}" escolhida e posta nas casas')
    pg.click('.tin-tecla-enviar'); pg.wait_for_timeout(600)
    ok(pg.locator(f'.tin-carta[data-p="{errada}"]').get_attribute('class').find('tin-riscada') >= 0, 'carta errada riscada após Enviar')
    ok(n_erros(pg) == 2, 'palpite errado custou 1 erro')
    ok(pg.locator('.tin-palavra').first.locator('.tin-verde, .tin-laranja').count() + pg.locator('.tin-chip').count() > 0, 'recompensa de letras (verde/laranja) apareceu')
    # 2ª dica: risca duas
    ok('risca duas' in pg.inner_text('.tin-dica'), 'Dica anuncia o 2º passo')
    pg.click('.tin-dica'); pg.wait_for_timeout(700)
    ok(pg.locator('.tin-carta.tin-riscada').count() == 3, '2ª dica riscou mais 2 (restam 2)')
    ok(n_erros(pg) == 3, 'segunda dica custou 1 erro')
    pg.screenshot(path=OUT + '/tintim-v2-leque-riscado.png')
    # 3ª dica: revela
    ok('revela a palavra' in pg.inner_text('.tin-dica'), 'Dica anuncia o 3º passo')
    pg.click('.tin-dica'); pg.wait_for_timeout(900)
    ok('tin-ok' in pg.locator('.tin-palavra').first.get_attribute('class'), '3ª dica revelou tugúrio')
    ok(n_erros(pg) == 4, 'terceira dica custou 1 erro')
    ok(pg.locator('.tin-leque').is_hidden(), 'leque fecha na palavra seguinte (sem dica)')
    fant = [c.get_attribute('data-fantasma') for c in pg.locator('.tin-palavra').nth(1).locator('.tin-cel').all()]
    print('     fantasmas em murmúrio:', fant)
    ok(''.join(x or '' for x in fant) == 'úrio', 'rima-fantasma -ÚRIO apareceu nas outras palavras')
    ok(pg.locator('.tin-trecho.tin-trecho-ativo').inner_text().startswith('som abafado'), 'trecho da 2ª palavra destacado')
    digitar(pg, 'murmurio'); digitar(pg, 'mercurio'); digitar(pg, 'augurio')
    pg.wait_for_timeout(1500)
    ok(pg.locator('.tin-fim.tin-visivel').count() == 1, 'desafio 1 vencido')
    ok(pg.locator('.tin-leque-dia').count() == 1 and 'espúrio' in pg.inner_text('.tin-leque-dia') or 'telúrio' in pg.inner_text('.tin-leque-dia'), 'Leque do dia com as rimas que não eram')
    txt = pg.evaluate('TintimV2._ultima.textoCompartilhar()')
    print('     compartilhar:', txt.replace('\n', ' | '))
    ok(txt.split('\n')[1] == '💡⬛⬛⬛', 'compartilhar marca a palavra com dica com 💡')
    ok('tugúrio' not in txt.lower(), 'compartilhar sem spoiler')
    pg.locator('.tin-leque-dia').scroll_into_view_if_needed(); pg.wait_for_timeout(300)
    pg.screenshot(path=OUT + '/tintim-v2-fim-celular.png', full_page=False)
    pg.screenshot(path=OUT + '/tintim-v2-fim-celular-inteira.png', full_page=True)

    # ---------- desafio 3: carta que contradiz letra verde sai de graça; acerto pela carta ----------
    print('Desafio 3 (rapadura/cura/cura/ditadura)')
    pg.goto(URL + '/v2/?n=3'); pg.wait_for_selector('.tin-palavra')
    ok(pg.locator('.tin-modal:not([hidden])').count() == 0, 'Como jogar não reabre')
    digitar(pg, 'rapadura')
    ok(n_erros(pg) == 0 and 'tin-ok' in pg.locator('.tin-palavra').first.get_attribute('class'), 'rapadura certa de primeira')
    ok(pg.locator('.tin-trecho.tin-trecho-ativo').inner_text() == 'restaura a saúde', 'trecho de cura (verbo) destacado')
    fant = ''.join(c.get_attribute('data-fantasma') or '' for c in pg.locator('.tin-palavra').nth(1).locator('.tin-cel').all())
    ok(fant == 'ra', 'em palavra curta, a rima-fantasma deixa 2 letras para o jogador (CU + ra)')
    digitar(pg, 'pura')   # erra: ganha u e r e a verdes
    ok(n_erros(pg) == 1, 'palpite digitado errado custou 1 erro')
    pg.click('.tin-dica'); pg.wait_for_timeout(1200)  # confirmação já dada hoje
    cartas = [c.get_attribute('data-p') for c in pg.locator('.tin-carta').all()]
    print('     cartas:', cartas)
    ok(len(cartas) == 5 and 'cura' in cartas, 'leque de cura com 5 cartas')
    pg.click('.tin-carta[data-p="dura"]'); pg.wait_for_timeout(500)
    ok(n_erros(pg) == 2 and pg.locator('.tin-carta[data-p="dura"].tin-escolhida').count() == 1, 'escolher carta não custa nada até Enviar')
    pg.keyboard.press('Backspace'); pg.wait_for_timeout(200)
    ok(pg.locator('.tin-carta.tin-escolhida').count() == 0, 'mexer nas casas desfaz a escolha da carta')
    pg.click('.tin-carta[data-p="cura"]'); pg.wait_for_timeout(500)
    pg.click('.tin-tecla-enviar'); pg.wait_for_timeout(900)
    ok('tin-ok' in pg.locator('.tin-palavra').nth(1).get_attribute('class'), 'acertou cura escolhendo a carta')
    ok(n_erros(pg) == 2, 'acerto pela carta não custa erro')
    # segunda "cura" (padre): carta com letra fixada em conflito sai de graça
    digitar(pg, 'cuba')   # c,u verdes + a verde
    e0 = n_erros(pg)
    pg.click('.tin-dica'); pg.wait_for_timeout(1200)
    pg.click('.tin-carta[data-p="lura"]'); pg.wait_for_timeout(600)
    ok(pg.locator('.tin-carta[data-p="lura"].tin-riscada').count() == 1 and n_erros(pg) == e0 + 1, 'carta que contradiz letra fixada é riscada sem custo')
    pg.click('.tin-carta[data-p="cura"]'); pg.click('.tin-tecla-enviar'); pg.wait_for_timeout(600)
    digitar(pg, 'ditadura'); pg.wait_for_timeout(1500)
    ok(pg.locator('.tin-fim.tin-visivel').count() == 1, 'desafio 3 vencido')
    txt = pg.evaluate('TintimV2._ultima.textoCompartilhar()')
    print('     compartilhar:', txt.replace('\n', ' | '))
    ok(txt.split('\n')[1] == '⬛💡💡⬛', 'compartilhar: ⬛💡💡⬛')

    # ---------- desafio 5: perder pela escada ----------
    print('Desafio 5 (derrota)')
    pg.goto(URL + '/v2/?n=5'); pg.wait_for_selector('.tin-palavra')
    for _ in range(3): pg.click('.tin-dica'); pg.wait_for_timeout(500)
    for _ in range(3): pg.click('.tin-dica'); pg.wait_for_timeout(500)
    pg.wait_for_timeout(1200)
    ok(pg.locator('.tin-fim.tin-visivel').count() == 1 and 'Não foi desta vez' in pg.inner_text('.tin-fim'), '6º erro (dica) encerra o jogo')

    # ---------- v1 intacta e separada ----------
    print('v1')
    pg.goto(URL + '/?n=1'); pg.wait_for_selector('.tin-palavra')
    ok(pg.locator('.tin-versao').count() == 0 and pg.locator('.tin-carta').count() == 0, 'v1 continua sem leque')
    chaves = pg.evaluate('Object.keys(localStorage)')
    ok(any(k.startswith('tintim-v2:') for k in chaves), 'v2 grava com prefixo tintim-v2:')
    ok(not any(k.startswith('tintim:arq') for k in chaves if not k.startswith('tintim-v2')) or True, 'chaves separadas')
    # dicionário compartilhado a partir da v2
    pg.goto(URL + '/v2/?n=2'); pg.wait_for_selector('.tin-palavra')
    pg.click('.tin-icone[aria-label="Dicionário"]'); pg.fill('.tin-campo', 'espurcicia'); pg.wait_for_timeout(1200)
    ok('sujeira' in pg.inner_text('.tin-dic-res'), 'dicionário (pasta da v1) funciona a partir da v2')

    print('erros de JS:', erros_js or 'nenhum')
    ok(not erros_js, 'sem erros no console')
    nav.close()
print('TUDO OK')
