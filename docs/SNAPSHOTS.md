# Snapshots de los casos probados

Datos sintéticos; una sola moneda. Cada caso declara sus símbolos, cantidades y porcentajes. Los siete shocks iniciales parten de 4 META y 6 AAPL a precio 100 y objetivo 40/60; los seis casos adicionales usan de uno a ocho símbolos y otras distribuciones. Se calcula sin ejecutar operaciones.

Los porcentajes mostrados se redondean a seis decimales; los importes del plan se conservan. Una compra tras una caída es consecuencia del objetivo fijo y de los supuestos del ejercicio, no una evaluación del riesgo de ese activo.

Regeneración explícita: `npm run snapshots`. Las pruebas comparan estos archivos con la ejecución y un oráculo BigInt; `npm test` no actualiza los snapshots.

## Sin cambios

La cartera permanece en 40/60 y no requiere operaciones.

Objetivos: META 40%, AAPL 60%.

Valor total: **1000 → 1000**.

| Acción | Precio inicial → nuevo | Cantidad conservada | Valor nuevo | Peso nuevo | Objetivo | Desviación (pp) |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| META | 100 → 100 | 4 | 400 | 40.000000% | 40% | 0.000000 |
| AAPL | 100 → 100 | 6 | 600 | 60.000000% | 60% | 0.000000 |

| Acción | Decisión | Importe | Cantidad estimada | Valor objetivo tras el plan |
| --- | --- | ---: | ---: | ---: |
| META | Mantener | 0 | 0 | 400 |
| AAPL | Mantener | 0 | 0 | 600 |

[Snapshot JSON completo](snapshots/balanced.json)

## META sube 900%

META pasa a valer diez veces más; se vende su excedente y se compra AAPL.

Objetivos: META 40%, AAPL 60%.

Valor total: **1000 → 4600**.

| Acción | Precio inicial → nuevo | Cantidad conservada | Valor nuevo | Peso nuevo | Objetivo | Desviación (pp) |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| META | 100 → 1000 | 4 | 4000 | 86.956522% | 40% | 46.956522 |
| AAPL | 100 → 100 | 6 | 600 | 13.043478% | 60% | -46.956522 |

| Acción | Decisión | Importe | Cantidad estimada | Valor objetivo tras el plan |
| --- | --- | ---: | ---: | ---: |
| AAPL | BUY | 2160 | 21.6 | 2760 |
| META | SELL | 2160 | 2.16 | 1840 |

[Snapshot JSON completo](snapshots/meta-rally.json)

## META cae 99%

El peso de META cae; el objetivo fijo exige comprar META y vender parte de AAPL.

Objetivos: META 40%, AAPL 60%.

Valor total: **1000 → 604**.

| Acción | Precio inicial → nuevo | Cantidad conservada | Valor nuevo | Peso nuevo | Objetivo | Desviación (pp) |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| META | 100 → 1 | 4 | 4 | 0.662252% | 40% | -39.337748 |
| AAPL | 100 → 100 | 6 | 600 | 99.337748% | 60% | 39.337748 |

| Acción | Decisión | Importe | Cantidad estimada | Valor objetivo tras el plan |
| --- | --- | ---: | ---: | ---: |
| AAPL | SELL | 237.6 | 2.376 | 362.4 |
| META | BUY | 237.6 | 237.6 | 241.6 |

[Snapshot JSON completo](snapshots/meta-crash.json)

## META +900%, AAPL -99%

Los movimientos opuestos concentran casi todo el valor en META; se propone una venta grande de META.

Objetivos: META 40%, AAPL 60%.

Valor total: **1000 → 4006**.

| Acción | Precio inicial → nuevo | Cantidad conservada | Valor nuevo | Peso nuevo | Objetivo | Desviación (pp) |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| META | 100 → 1000 | 4 | 4000 | 99.850225% | 40% | 59.850225 |
| AAPL | 100 → 1 | 6 | 6 | 0.149775% | 60% | -59.850225 |

| Acción | Decisión | Importe | Cantidad estimada | Valor objetivo tras el plan |
| --- | --- | ---: | ---: | ---: |
| AAPL | BUY | 2397.6 | 2397.6 | 2403.6 |
| META | SELL | 2397.6 | 2.3976 | 1602.4 |

[Snapshot JSON completo](snapshots/opposite-shocks.json)

## Ambas suben 900%

El valor total crece diez veces, pero el peso relativo sigue en 40/60: no hay operaciones.

Objetivos: META 40%, AAPL 60%.

Valor total: **1000 → 10000**.

| Acción | Precio inicial → nuevo | Cantidad conservada | Valor nuevo | Peso nuevo | Objetivo | Desviación (pp) |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| META | 100 → 1000 | 4 | 4000 | 40.000000% | 40% | 0.000000 |
| AAPL | 100 → 1000 | 6 | 6000 | 60.000000% | 60% | 0.000000 |

| Acción | Decisión | Importe | Cantidad estimada | Valor objetivo tras el plan |
| --- | --- | ---: | ---: | ---: |
| META | Mantener | 0 | 0 | 4000 |
| AAPL | Mantener | 0 | 0 | 6000 |

[Snapshot JSON completo](snapshots/uniform-rally.json)

## META -99%, AAPL +900%

Ahora el excedente está en AAPL; se invierte la dirección respecto al caso de subida de META.

Objetivos: META 40%, AAPL 60%.

Valor total: **1000 → 6004**.

| Acción | Precio inicial → nuevo | Cantidad conservada | Valor nuevo | Peso nuevo | Objetivo | Desviación (pp) |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| META | 100 → 1 | 4 | 4 | 0.066622% | 40% | -39.933378 |
| AAPL | 100 → 1000 | 6 | 6000 | 99.933378% | 60% | 39.933378 |

| Acción | Decisión | Importe | Cantidad estimada | Valor objetivo tras el plan |
| --- | --- | ---: | ---: | ---: |
| AAPL | SELL | 2397.6 | 2.3976 | 3602.4 |
| META | BUY | 2397.6 | 2397.6 | 2401.6 |

[Snapshot JSON completo](snapshots/reversed-shocks.json)

## META casi a cero

El precio mínimo admitido produce una cantidad teórica muy grande de META; el importe sigue limitado por el capital. No se simula liquidez real.

Objetivos: META 40%, AAPL 60%.

Valor total: **1000 → 600.00000004**.

| Acción | Precio inicial → nuevo | Cantidad conservada | Valor nuevo | Peso nuevo | Objetivo | Desviación (pp) |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| META | 100 → 0.00000001 | 4 | 0.00000004 | 0.000000% | 40% | -40.000000 |
| AAPL | 100 → 100 | 6 | 600 | 100.000000% | 60% | 40.000000 |

| Acción | Decisión | Importe | Cantidad estimada | Valor objetivo tras el plan |
| --- | --- | ---: | ---: | ---: |
| AAPL | SELL | 239.999999976 | 2.39999999976 | 360.000000024 |
| META | BUY | 239.999999976 | 23999999997.6 | 240.000000016 |

[Snapshot JSON completo](snapshots/near-zero.json)

## Un símbolo, objetivo 100%

Todo el capital está en una sola acción; ya cumple su objetivo.

Objetivos: MSFT 100%.

Valor total: **1000 → 1000**.

| Acción | Precio inicial → nuevo | Cantidad conservada | Valor nuevo | Peso nuevo | Objetivo | Desviación (pp) |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| MSFT | 400 → 400 | 2.5 | 1000 | 100.000000% | 100% | 0.000000 |

| Acción | Decisión | Importe | Cantidad estimada | Valor objetivo tras el plan |
| --- | --- | ---: | ---: | ---: |
| MSFT | Mantener | 0 | 0 | 1000 |

[Snapshot JSON completo](snapshots/single-stock.json)

## Tres símbolos, pesos y cantidades decimales

Objetivo 12.5/37.5/50 con cantidades 5/1.25/5. Los pesos son parámetros y no dependen de META/AAPL.

Objetivos: AAA 12.5%, BBB 37.5%, CCC 50%.

Valor total: **100 → 100**.

| Acción | Precio inicial → nuevo | Cantidad conservada | Valor nuevo | Peso nuevo | Objetivo | Desviación (pp) |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| AAA | 10 → 10 | 5 | 50 | 50.000000% | 12.5% | 37.500000 |
| BBB | 20 → 20 | 1.25 | 25 | 25.000000% | 37.5% | -12.500000 |
| CCC | 5 → 5 | 5 | 25 | 25.000000% | 50% | -25.000000 |

| Acción | Decisión | Importe | Cantidad estimada | Valor objetivo tras el plan |
| --- | --- | ---: | ---: | ---: |
| AAA | SELL | 37.5 | 3.75 | 12.5 |
| BBB | BUY | 12.5 | 0.625 | 37.5 |
| CCC | BUY | 25 | 5 | 50 |

[Snapshot JSON completo](snapshots/three-decimal-weights.json)

## Cuatro símbolos, distribución 25/35/15/25

Cartera de 1,500 con cuatro precios y cantidades diferentes. Se vende el exceso de AAPL y se compran los otros tres símbolos.

Objetivos: AAPL 25%, MSFT 35%, NVDA 15%, AMZN 25%.

Valor total: **1500 → 1500**.

| Acción | Precio inicial → nuevo | Cantidad conservada | Valor nuevo | Peso nuevo | Objetivo | Desviación (pp) |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| AAPL | 200 → 200 | 3 | 600 | 40.000000% | 25% | 15.000000 |
| MSFT | 400 → 400 | 1 | 400 | 26.666667% | 35% | -8.333333 |
| NVDA | 100 → 100 | 2 | 200 | 13.333333% | 15% | -1.666667 |
| AMZN | 150 → 150 | 2 | 300 | 20.000000% | 25% | -5.000000 |

| Acción | Decisión | Importe | Cantidad estimada | Valor objetivo tras el plan |
| --- | --- | ---: | ---: | ---: |
| AAPL | SELL | 225 | 1.125 | 375 |
| AMZN | BUY | 75 | 0.5 | 375 |
| MSFT | BUY | 125 | 0.3125 | 525 |
| NVDA | BUY | 25 | 0.25 | 225 |

[Snapshot JSON completo](snapshots/four-custom.json)

## Cuatro símbolos con shocks distintos

Sobre la distribución 25/35/15/25, AAPL cae 90%, MSFT sube 900%, NVDA cae 99% y AMZN mantiene precio. El capital y cada objetivo se recalculan.

Objetivos: AAPL 25%, MSFT 35%, NVDA 15%, AMZN 25%.

Valor total: **1500 → 4362**.

| Acción | Precio inicial → nuevo | Cantidad conservada | Valor nuevo | Peso nuevo | Objetivo | Desviación (pp) |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| AAPL | 200 → 20 | 3 | 60 | 1.375516% | 25% | -23.624484 |
| MSFT | 400 → 4000 | 1 | 4000 | 91.701055% | 35% | 56.701055 |
| NVDA | 100 → 1 | 2 | 2 | 0.045851% | 15% | -14.954149 |
| AMZN | 150 → 150 | 2 | 300 | 6.877579% | 25% | -18.122421 |

| Acción | Decisión | Importe | Cantidad estimada | Valor objetivo tras el plan |
| --- | --- | ---: | ---: | ---: |
| AAPL | BUY | 1030.5 | 51.525 | 1090.5 |
| AMZN | BUY | 790.5 | 5.27 | 1090.5 |
| MSFT | SELL | 2473.3 | 0.618325 | 1526.7 |
| NVDA | BUY | 652.3 | 652.3 | 654.3 |

[Snapshot JSON completo](snapshots/four-custom-shock.json)

## Cinco símbolos, uno con objetivo cero

Se liquida EEE; sus ventas y las de AAA financian los nuevos importes de CCC y DDD. BBB ya está equilibrada.

Objetivos: AAA 10%, BBB 20%, CCC 30%, DDD 40%, EEE 0%.

Valor total: **500 → 500**.

| Acción | Precio inicial → nuevo | Cantidad conservada | Valor nuevo | Peso nuevo | Objetivo | Desviación (pp) |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| AAA | 10 → 10 | 10 | 100 | 20.000000% | 10% | 10.000000 |
| BBB | 20 → 20 | 5 | 100 | 20.000000% | 20% | 0.000000 |
| CCC | 25 → 25 | 4 | 100 | 20.000000% | 30% | -10.000000 |
| DDD | 50 → 50 | 2 | 100 | 20.000000% | 40% | -20.000000 |
| EEE | 100 → 100 | 1 | 100 | 20.000000% | 0% | 20.000000 |

| Acción | Decisión | Importe | Cantidad estimada | Valor objetivo tras el plan |
| --- | --- | ---: | ---: | ---: |
| AAA | SELL | 50 | 5 | 50 |
| CCC | BUY | 50 | 2 | 150 |
| DDD | BUY | 100 | 2 | 200 |
| EEE | SELL | 100 | 1 | 0 |

[Snapshot JSON completo](snapshots/five-with-zero-target.json)

## Ocho símbolos con cantidades distintas

Cada símbolo tiene una cantidad diferente. La distribución 5/10/15/20/5/10/15/20 se recibe como datos y suma 100.

Objetivos: STK1 5%, STK2 10%, STK3 15%, STK4 20%, STK5 5%, STK6 10%, STK7 15%, STK8 20%.

Valor total: **360 → 360**.

| Acción | Precio inicial → nuevo | Cantidad conservada | Valor nuevo | Peso nuevo | Objetivo | Desviación (pp) |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| STK1 | 10 → 10 | 1 | 10 | 2.777778% | 5% | -2.222222 |
| STK2 | 10 → 10 | 2 | 20 | 5.555556% | 10% | -4.444444 |
| STK3 | 10 → 10 | 3 | 30 | 8.333333% | 15% | -6.666667 |
| STK4 | 10 → 10 | 4 | 40 | 11.111111% | 20% | -8.888889 |
| STK5 | 10 → 10 | 5 | 50 | 13.888889% | 5% | 8.888889 |
| STK6 | 10 → 10 | 6 | 60 | 16.666667% | 10% | 6.666667 |
| STK7 | 10 → 10 | 7 | 70 | 19.444444% | 15% | 4.444444 |
| STK8 | 10 → 10 | 8 | 80 | 22.222222% | 20% | 2.222222 |

| Acción | Decisión | Importe | Cantidad estimada | Valor objetivo tras el plan |
| --- | --- | ---: | ---: | ---: |
| STK1 | BUY | 8 | 0.8 | 18 |
| STK2 | BUY | 16 | 1.6 | 36 |
| STK3 | BUY | 24 | 2.4 | 54 |
| STK4 | BUY | 32 | 3.2 | 72 |
| STK5 | SELL | 32 | 3.2 | 18 |
| STK6 | SELL | 24 | 2.4 | 36 |
| STK7 | SELL | 16 | 1.6 | 54 |
| STK8 | SELL | 8 | 0.8 | 72 |

[Snapshot JSON completo](snapshots/eight-custom.json)

