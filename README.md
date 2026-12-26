# Calibration Atlas

**[Open the interactive workbench](https://loaff123.github.io/calibration-atlas/)** · [在线体验](https://loaff123.github.io/calibration-atlas/)

Deployment check on 26 December 2026, after the offline report. All six served files matched the tested build. The live two-branch example merged at 9.0, and the NIST case gave 1705105.6 in the Chinese mobile view.

An offline inverse calibration workbench for people who measure a response and need to infer the input. A single crossing can hide a second solution. A coarse plot can hide the entire answer. Atlas returns a union of closed ranges restricted to the observed reference span, along with the fitted crossings, lack-of-fit warning and the integer polynomial behind the decision.

## Try it

Open **site/index.html** in a modern browser with BigInt, or run **node cli.cjs** with Node 20+ for the measured NIST example. No installation or network access is required for either route. The browser starts with an intentionally ambiguous simulation. Change 6.2 to 9.0 to merge the two branches, or switch to NIST and compare quadratic with linear. Use Tab, arrow keys and Enter. The export contains the complete calibration table. It stays on your device unless shared.

```sh
node cli.cjs
node cli.cjs arch 6.2 2 95 1
node cli.cjs weak
node cli.cjs my.csv 1.239722 2 95 1
```

Arguments are source, mean response, degree, percent confidence and count of independent new readings. Use 1 if you measured once. The model is fitted to all calibration rows. Do not average the calibration rows first. The CSV format is deliberately strict. Use one plain decimal pair per line, optional x,y header, leading zero for fractions, up to ten integer and nine fractional digits. No quoting, units, spreadsheet expressions, missing entries or exponents. Limit 10,000 rows and 500,000 characters. CLI files are limited to 500,000 bytes.

```csv
x,y
0,1.1
0,0.9
1,3.1
1,2.9
2,5.1
2,4.9
```

For this small example use **node cli.cjs my.csv 3 1 95 1**. The point estimate is 1. The built-in **pontius** case gives 1705105.56885 and a 95% set of [1704513.37294, 1705697.76362]. In JSON, estimates=null indicates that the fitted curve coincides with the target throughout the domain. Empty bounds mean no compatible input in the observed span. A flag of lack means the nominal level is suspect.

## Evidence and scope

- **node --test tests/unit.cjs** runs the regression tests. **node tests/bench.cjs** measures a repeated 10,000-row dataset on Linux.
- With Python 3.12 and the pinned verification packages in requirements.lock, run **python3 tests/oracle.py**. It streams 600 independently checked cases and 15,000 simulation trials through the actual Node kernel. Set OPENBLAS_NUM_THREADS=1 to match the recorded run.
- **python3 tests/bundle.py Atlas.html** builds one self-contained file. The complete Pages payload is the contents of site/ including .nojekyll. Copy only that directory to the project path. **bash tests/qt.sh** exercises the local subpath with Slicer 5.12.4 and its Qt WebEngine on Linux. Set SLICER to the executable if installed elsewhere. The test starts a loopback-only server on port 8314. A second harness **python3 tests/browser.py** needs Playwright's separately installed Chromium binary.
- Review [criteria](ACCEPTANCE.md), [method and limits](REPORT.md), [data credits](NOTICE.md), [measurements](evidence/) and [license](LICENSE).

Use a preselected linear or quadratic model, fixed accurate standards and independent equal-variance normal errors. One calibration covers one unknown. Multiple explorations have no joint guarantee. Check for drift, bias, outliers and changing variance independently. Atlas rejects rank deficiency, zero residual variance and some poorly scaled inputs. No extrapolation, safety certification or automatic model selection. The plot is illustrative. Trust the numeric ranges over its pixel widths.

---

## 简体中文

**Calibration Atlas** 把仪器读数反推为参考量程内的所有相容区间。二次曲线可能在左右两侧都符合读数，单次求根容易漏掉另一侧。窄到不足一个像素的区间也会列出数值。可导出包含原始数据、拟合参数、失拟提示和判定多项式的 JSON，分享前请检查原始记录。

直接打开 **site/index.html**，右上角切换简体中文。默认双解模拟中，把读数从 6.2 改到 9.0 看两个区间合并。选择 NIST 实测案例，切换线性与二次模型，观察失拟警告。Tab 键移动焦点，方向键调整滑块。离线运行无需安装依赖。

使用 Node 20 或更新版本执行 **node cli.cjs** 可复算 NIST 实例。结果约为 1705105.57，95% 置信集约为 [1704513.37, 1705697.76]。自备数据可照抄上面的六行 CSV 示例，保存为 my.csv 后执行 **node cli.cjs my.csv 3 1 95 1**，点估计为 1。五项参数依次为数据源、读数或均值、模型次数、置信水平、新测量的独立重复次数。校准行逐条输入，无需预先求平均。

每行两列普通十进制数，整数最多十位，小数最多九位，允许表头 x,y。最多一万行，五十万字符，命令行文件最多五十万字节。模型应预先确定。假设参考值无误差，测量误差独立、正态且等方差，覆盖率只针对单次推断。失拟警告出现时不能依赖标称覆盖率。量程外不外推，不能替代仪器认证。

复跑单元测试用 **node --test tests/unit.cjs**，性能测试用 **node tests/bench.cjs**。独立数值复核用 **python3 tests/oracle.py**。依赖版本、浏览器复核、独立网页打包命令见上方英文部分。详细方法、实测数据与反例见 REPORT.md 和 evidence 目录。
