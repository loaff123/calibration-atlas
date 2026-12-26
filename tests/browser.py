"""Playwright native downloads and keyboard gate, from the source directory."""
import json
import os
from pathlib import Path
import shutil
import tempfile
import subprocess
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright

with tempfile.TemporaryDirectory() as td, sync_playwright() as pw:
    root=Path(td)
    shutil.copytree('site',root/'calibration-atlas')
    http=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=td))
    Thread(target=http.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{http.server_port}/calibration-atlas/'
    browser=pw.chromium.launch(headless=True)
    results=[]
    for width,height in [(1320,960),(390,844)]:
        page=browser.new_page(viewport=dict(width=width,height=height),accept_downloads=True)
        errors=[]
        page.on('pageerror',lambda exc:errors.append(str(exc)))
        page.on('console',lambda msg:errors.append(msg.text) if msg.type in ['error','warning'] else None)
        page.on('requestfailed',lambda req:errors.append(req.url))
        page.on('response',lambda res:errors.append(res.url) if res.status>=400 else None)
        page.goto(url)
        page.reload()
        assert page.locator('.range').count()==2
        page.locator('#slider').focus()
        before=page.locator('#reading').input_value()
        page.keyboard.press('ArrowRight')
        assert before!=page.locator('#reading').input_value()
        page.select_option('#sample','pontius')
        assert '1705105.6' in page.inner_text('#intervals')
        with page.expect_download() as saved:
            page.locator('#save').focus()
            page.keyboard.press('Enter')
        path=root/saved.value.suggested_filename
        saved.value.save_as(path)
        data=json.loads(path.read_text())
        assert data['result']==json.loads(subprocess.check_output(['node','cli.cjs']))['result']
        page.reload()
        checks=json.loads(page.evaluate(Path('tests/interaction.js').read_text()))
        page.wait_for_function('window.blobTest === true')
        page.screenshot(path=f'evidence/chromium-{width}.png',full_page=True)
        assert not errors,errors
        results.append(dict(checks=checks,filename=path.name,bytes=path.stat().st_size,errors=errors))
        page.close()
    browser.close()
    http.shutdown()
    Path('evidence/browser.json').write_text(json.dumps(results,indent=2))
