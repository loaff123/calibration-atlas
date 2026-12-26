"""Run via Slicer 5.12.4's built-in Qt WebEngine on an isolated local test site."""
import qt, slicer, os
from pathlib import Path
w=slicer.qSlicerWebWidget()
w.resize(1320,1100)
w.url='http://127.0.0.1:8314/calibration-atlas/'
w.show()
standalone=slicer.qSlicerWebWidget()
standalone.resize(420,800)
standalone.url=(Path('www')/'standalone.html').resolve().as_uri()
def report(a,b):
    print('ATLAS',b,flush=True)
w.connect('evalResult(QString,QString)',report)
def desktop():
    w.grab().save('desktop.png')
    w.evalJS(Path('tests/interaction.js').read_text())
    qt.QTimer.singleShot(500, mobile)
def mobile():
    w.evalJS("JSON.stringify({blob:window.blobTest,lang:document.documentElement.lang})")
    w.resize(390,844)
    qt.QTimer.singleShot(650,phone)
def phone():
    w.grab().save('mobile.png')
    w.evalJS("JSON.stringify({lang:document.documentElement.lang,width:innerWidth,overflow:document.body.scrollWidth>innerWidth,summary:document.getElementById('summary').textContent})")
    w.evalJS('location.reload()')
    qt.QTimer.singleShot(800,reloaded)
def reloaded():
    w.evalJS(Path('tests/interaction.js').read_text())
    qt.QTimer.singleShot(500,finish)
def finish():
    w.evalJS("JSON.stringify({blob:window.blobTest,lang:document.documentElement.lang})")
    w.evalJS('document.getElementById("slider").focus()')
    qt.QTimer.singleShot(350,keypress)
def keypress():
    try:
        target=slicer.app.focusWidget()
        for ev in [qt.QEvent.KeyPress,qt.QEvent.KeyRelease]:
            slicer.app.sendEvent(target,qt.QKeyEvent(ev,qt.Qt.Key_Right,qt.Qt.NoModifier))
    except Exception as exc: print('KEY',str(exc),flush=True)
    qt.QTimer.singleShot(300,download)
def download():
    standalone.connect('evalResult(QString,QString)',report)
    standalone.evalJS("JSON.stringify({offline:location.protocol,initial:document.querySelectorAll('.range').length})")
    w.evalJS('JSON.stringify({afterKey:document.getElementById("reading").value})')
    w.evalJS('document.getElementById("sample").value="pontius";document.getElementById("sample").dispatchEvent(new Event("change"));document.getElementById("save").click()')
    qt.QTimer.singleShot(600,confirm)
    qt.QTimer.singleShot(1200,save_dialog)
    qt.QTimer.singleShot(4100,lambda:slicer.util.exit())
def confirm():
    for t in slicer.app.topLevelWidgets():
        if t.visible and t.inherits("QMessageBox") and t.windowTitle=="Web download":
            print('DL choices', [b.text for b in t.buttons()],flush=True)
            for b in t.buttons():
                if b.text.replace('&','') in ('Save...',):
                    b.click()
                    break
def save_dialog():
    for t in slicer.app.topLevelWidgets():
        if t.visible and t.inherits("QFileDialog"):
            t.selectFile(str(Path.home()/'Downloads'/'calibration-atlas.json'))
            t.accept()
qt.QTimer.singleShot(1600,desktop)
