# Single-use inverse calibration · engineering report

## Decision

Suppose a sensor has a response maximum. A measurement below that maximum can have two explanations. Showing only the numerically first root can silently put the user on the wrong side of the peak. Atlas reports every compatible interval on the closed observed domain. If no reading fits, it returns an empty set. If a set reaches the endpoints, it states that the extrapolated portion has not been examined.

## Calculation and architecture

The shared JS kernel fits a polynomial of degree 1 or 2. The browser and CLI call the same kernel. Only test scripts depend on Python. The plot samples the fit at 201 points for display. The inverse solver never samples that plot.

Let v be the column of powers from 0 to d, X the design, G = XᵀX, h(x) = vᵀG⁻¹v, s² = SSE/(n−d−1), m the number of new independent measurements at the same input and z their mean. Invert the pointwise prediction test

    (vᵀb − z)² − t² s² (h(x) + 1/m) ≤ 0

on the observed x span. For fixed true x in that span, a fixed correct model and normal iid errors, including the unknown x is equivalent to accepting its two-sided t test. The 1/m term is essential for new noisy readings. Calibration residuals alone estimate variance. The new readings contribute no residual degrees of freedom. This construction does not assign posterior probabilities to branches.

Nine-decimal integer parsing, a translated origin, exact Gram sums and adjugates avoid cancellation in the normal equations. There are only two or three columns. A continued-fraction beta CDF supplies t via bisection. Its square is rounded to 12 decimal places. Clearing positive denominators gives a degree ≤4 polynomial on normalized u in [0,1]. JSON preserves the primitive integer coefficients as strings. A signed pseudo-remainder Sturm sequence uses right limits, counting roots on (a,b]. We add a left endpoint root separately and classify open pieces by the sign after each zero. This retains singleton contacts and closed boundaries. A 64-step dyadic isolation grid separates distinct roots, with a rejection path for unresolved roots. This is an integer sign calculation for the rounded critical value. It is not exact inference in real arithmetic. Projected endpoints, diagnostics and graph use doubles.

A replicated lack-of-fit F test partitions SSE into within-level and remaining components. It needs positive degrees of freedom for both. The 5% alert is a model diagnostic. Choosing an alternative after seeing this alert changes the inference. No correction is made for that selection.

## Evaluation · 26 December 2026

| Gate | Result and evidence |
|---|---|
| Published example | Values in evidence/pontius.json differ from the three rounded handbook numbers by less than 1 load unit each. All three coefficients and s meet 1e−8 relative tolerance. Linear fit gives a 3200.63 unit larger point estimate and lack-of-fit p below 1e−18. |
| Independent oracle | Seed 526839. NumPy SVD least squares, pseudoinverse and companion roots with SciPy t and F. In 600 cases on [0,1], 70 were empty, 307 connected and 223 split. No count mismatches. Maximum absolute endpoint difference 4.05e−12 or less. Maximum diagnostic p difference below 3.4e−13. |
| Baselines | On the same 600 fits, a 1,001-node uniform scan of the identical band miscounted 16 sets and missed the NIST interval on its separate test. No refinement or extra observations. This comparison concerns fixed grid resolution. Adaptive bracketing can do better. There is no claim of faster computation. |
| Negative and boundary checks | Removing the second interval fails the oracle count check. See the exact damaged sample in evidence/oracle.json. 12 unit tests plus 1,430 signed factored polynomials with 670 singleton components tested via node tests/factors.cjs. The lattice includes exterior and repeated roots. |
| Simulated coverage | 5,000 trials each, x = 0.81, 18 rows, SD 0.08, nominal 95%. Linear 94.62%, quadratic 94.42%. Keeping the first component ties on the line and gives 0% on this deliberately right-branch quadratic case. This is a stress case, not an average user error rate. |
| Model failure | A sine perturbation outside the quadratic model gave 100% coverage and 5,000 warnings in 5,000 simulations. The inflated residual variance can make the ranges misleadingly wide. Correct linear and quadratic simulations also produced 227 and 267 warnings. |
| Resources | Linux, Node 24.24.0, AMD EPYC 7763, 20 calls including parsing, 250 copies of the NIST table per call. P95 59.46 ms and peak process RSS 129.59 MiB. This stresses row count, not many distinct levels or browser paint cost. See evidence/bench.json. |
| Interface | Qt WebEngine 5.15.2, Chromium 83 on Linux. Local project subpath, 1320×1100 and 390×844, 17 checks per size, reload, focus and native right-arrow, two languages, invalid row recovery, JSON blob and real saved NIST comparison, file-mode bundled HTML. Five local requests by path. See evidence/qt.json and PNGs. |

## Review and boundaries

The second pass challenged tangencies, repeated roots, precision collapse, invalid pasted tables, the thin NIST interval, weak signals and false precision. A non-dyadic contact originally rounded one ulp to the wrong side of 1/3 in an exact equality test. Increasing bisection depth and converting the integer midpoint only once fixed this case. Extreme response offsets could collapse plotted values even while the algebra succeeded. The kernel now rejects spans ≤1e−7 of the absolute minimum coordinate or response and normalized leverage coefficients above 1e7. Rescale before fitting. These are conservative display guards, not a statistical validity test.

CSV is a numeric subset only. The application uses no analytics, remote computation, cookies or persistent storage. Exports contain raw measurements. The chart includes a numeric accessible name and a text result. Slider access was moved next to the chart after phone review. Keyboard and labels were checked, not full screen reader conformance. The host logged system device-monitor warnings outside the JS application. The optional stand-alone Playwright Chromium could not be installed in this environment. Current Chromium, Firefox, physical phones, touch, live Pages and independent field use remain unverified. Only the bounded model and the recorded environments are claimed.
