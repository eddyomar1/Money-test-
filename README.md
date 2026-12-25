# Money Test

An interactive, hypothetical financial cash-flow simulator for comparing strategies over time. The project uses fictional demo data, editable inputs, and no bank or exchange integrations. It is not financial advice and does not execute transactions.

## Ejecutar

Node 24 y npm. Desde la raíz, ejecutar `npm ci` y `npm run dev`. Abrir la dirección local que indica Vite. React, TypeScript, SVG y Decimal.js, sin servidor de datos. Comprobaciones independientes con `npm run lint`, `npm run typecheck`, `npm test` y `npm run build`. La compilación estática queda en docs/. Para la prueba de navegador, mantener Vite en http://localhost:5173 y ejecutar `npm run smoke` en otra terminal. Requiere Chromium en /usr/bin/chromium o indicar su ruta con CHROME_PATH. Playwright usa contextos nuevos a 390 y 1440 px.

Los cambios aplicados se guardan en una sola ranura local por origen. En Supuestos, exportar JSON antes de probar otra variante. Importar sustituye la ranura tras validar los datos. Borrar y reiniciar elimina esa ranura y restaura la demo. No hay cifrado ni sincronización. Usar solo datos ficticios, especialmente en equipos compartidos.

## Recorrido de seis meses

1. En Resumen, seleccionar Q1. El salario de 600 USD financia el cambio de 450 USD y la compra periódica de 45 USD de BTC. Las acciones suben a 55,000 DOP. El préstamo del 60 % entrega 33,000 DOP y el margen entrega el 30 % de 845 USD. Inspeccionar ambos pasivos y el certificado.
2. Seleccionar Q5 para ver el pago de margen y la cuota. Los pagos de marzo acaban en 30,685.60 DOP frente al tope de 22,000. Q7 libera dos certificados y cancela el préstamo cooperativo. El patrimonio de cierre en Q12 es 320,074.40 DOP. Incumplir el límite genera una advertencia aun cuando se pueda pagar.
3. Elegir Patrimonio comparado. Sin préstamos elimina las disposiciones nuevas y el pago de margen, conserva los demás eventos y las cuotas preexistentes. Faltan 5,270 DOP en Q1 para gastos básicos. El patrimonio resultante excluye gastos omitidos, así que no representa una alternativa viable. Estrés sustituye el cambio para todo el horizonte y aplica una caída adicional al BTC existente al inicio de Q2.
4. En Acciones seleccionar Q1 y copiar a Q4. Verificar el bloqueo por deuda. Reiniciar desde Supuestos y copiar Q1 a Q8 para abrir un nuevo ciclo. La copia solo incluye operaciones únicas de la quincena de origen. Para cerrar el nuevo margen, añadir una acción en Q12, elegir Pagar margen y aplicar con un máximo de 500 USD. Ampliar a 12 meses para ver vencimientos posteriores. Los pasos ya realizados se conservan si falla otro. La copia comprueba deuda al inicio y detiene los pasos restantes al fallar. La repetición individual expresa órdenes independientes, sin esa condición de grupo.
5. Para ensayar falta de liquidez, añadir un gasto único de 999,999 DOP en Q2 y aplicar. Recargar, inspeccionar el primer déficit, exportar y probar reinicio e importación.

## Convenciones y límites

- Dos pagos por mes, con segundo día recortado al fin de mes. Se toman dos quincenas por mes de horizonte desde el primer pago igual o posterior al inicio. Q designa el índice de pago. Un mes contractual equivale a dos pagos, sin cómputo diario ni ajustes festivos.
- Saldos en centavos enteros. Productos y divisiones decimales con redondeo al centavo más próximo, empates hacia afuera. Cambio único en DOP por USD. Comisión porcentual sobre DOP brutos. Activos = efectivo en ambas monedas + BTC valorado + acciones + principal bloqueado. Patrimonio = activos menos capital cooperativo pendiente, intereses cooperativos vencidos y margen con interés capitalizado. El efectivo agregado no permite pagar en la otra moneda sin cambio.
- Orden de cada Q: estrés, interés del margen (tasa nominal anual / 24), salario, vencimientos, eventos en orden, necesidades, cuotas existentes en el segundo pago del mes y cuotas cooperativas. El margen se paga manualmente en USD. El BTC se modela por valor, sin unidades ni precio en vivo. LTV = deuda de margen / valor BTC al cierre. No hay liquidación, impuestos, diferenciales ni penalidades.
- Una deuda por producto. Acciones elegibles al 100 %, prenda igual al capital original hasta cancelación total. Cuotas de capital dividido entre meses restantes más interés sobre saldo al inicio de cada mes (tasa nominal anual / 12). Calendario fijo, sin interés moratorio. Una cuota impagada sigue pendiente y se reintenta íntegra cada Q. El indicador de servicio mensual cuenta cuotas exigibles, atrasos una vez por mes y pagos de margen solicitados hasta el saldo. Las cuotas existentes son compromisos externos sin capital inicial conocido, se tratan como salidas de caja.
- Los pagos sin fondos se omiten completos y se señala la diferencia. Salvo las cuotas cooperativas, no se arrastran ni generan crédito. Los certificados devengan interés simple anual por meses / 12, reconocido al vencer. No hay rescate anticipado ni venta de acciones o BTC. Los límites de entrada son 120 meses, 500 acciones, importes de hasta 10 millones y tasas de hasta 100 %. Los resultados dependen de los supuestos y no verifican productos reales.

## Ejemplo manual

Partir de 1,000 DOP líquidos y 1,000 en acciones, sin otros movimientos. Pedir 1,000 DOP al 12 % anual por tres meses. Activos 3,000 menos deuda 1,000 dejan el mismo patrimonio de 2,000. En Q3 se pagan 333.33 de capital y 10 de interés. En Q5 se pagan 333.34 y 6.67. En Q7 se pagan 333.33 y 3.33. El capital suma 1,000 y los intereses 20. Quedan 980 líquidos y 1,000 en acciones. Sin préstamo quedan los 2,000 iniciales. Por separado, convertir 50 USD a 60 con comisión del 1 % entrega 3,000 menos 30 = 2,970 DOP.

## GitHub Pages

Origen de publicación: main, carpeta /docs. Ejecutar `npm run build` y guardar docs junto con cada cambio. Para probar la publicación con un contexto temporal aislado, ejecutar `TEST_URL=https://eddyomar1.github.io/Money-test-/ npm run smoke`.
