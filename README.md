# Algoritmos de clasificación

Juan Nicolás Muñoz Tavera · Ingeniería Informática

Presentación de una comparación de ocho familias de clasificadores sobre tres problemas que no se parecen entre sí: composición de vidrio, diagnóstico de cáncer de mama y precio de vivienda. La pregunta no es qué algoritmo es el mejor en abstracto. Es cuál generaliza en cada problema cuando la regla de decisión, los pliegues y la selección de variables están fijados de antemano.

Este repositorio contiene solo las diapositivas. Los ARFF, los scripts de Weka y los informes de cada fase no van aquí. Las cifras de las láminas salen de ese estudio y no se recalculan en el navegador.

El criterio de victoria es el kappa. Si dos filas empatan en kappa, gana el mayor porcentaje de aciertos. El cambio se informa en puntos porcentuales y en instancias, no solo en un porcentaje.

## Datos

| Conjunto | Instancias | Problema | Clases | Protocolo |
|---|---:|---|---|---|
| Glass | 214 | 9 atributos químicos, sin `Ca_Mg` | 6 tipos de vidrio. Cuatro clases tienen menos de 30 instancias | 10 repeticiones de validación cruzada estratificada de 10 pliegues, semillas 1 a 10 |
| Breast Cancer Wisconsin | 699 | 9 atributos enteros de 1 a 10, sin ausentes en las filas | Benigna 458, maligna 241 | El mismo 10×10 |
| Ames Housing | 2.930 | 80 predictores. `Sale_Price` discretizado | 5 intervalos de precio, casi del mismo tamaño | Una validación cruzada estratificada de 5 pliegues, semilla 1 |

El entrenamiento se hizo con Weka 3.8.7. Glass tiene una puerta contra un resultado ya conocido: J48 por defecto, 5 pliegues, semilla 1, 140 de 214 aciertos (65,42 %). Esa puerta no es el estudio. El estudio de Glass es el 10×10.

## Diseño

Las ocho familias son J48, REPTree, JRip, RandomForest, Naive Bayes, un perceptrón multicapa, Bagging y AdaBoostM1. En cada una se parte del esquema por defecto de Weka y se prueban cambios de un factor. El combinado junta los valores que ganan por separado. Si esa unión repite una fila ya medida, no se vuelve a ejecutar. En J48 de Glass, `-M 1` (kappa 0,572) queda por encima del combinado con `-C 0,4` (kappa 0,571): ganar por separado no implica ganar juntos.

La selección de atributos ocurre dentro de cada pliegue. El pliegue de test no participa en la selección y el fichero no se filtra entero antes de evaluar. La rejilla de selectores se corre solo sobre Naive Bayes por defecto. La técnica que gana esa rejilla, y solo esa, se propaga a los modelos previstos. `-K` y `-D` de Naive Bayes van aparte y nunca juntos: no entran en el concurso de selectores.

Los cortes del Ranker se fijaron antes de ver los aciertos: `-N 7` y `-N 5` en Glass y Wisconsin, `-N 20` en Ames. En Ames el wrapper no usa BestFirst. Con 80 atributos se usa una búsqueda lineal hacia adelante sobre los 50 atributos de cabeza.

El tiempo de construcción es un entrenamiento sobre todas las filas, aparte de la validación. En Ames ese coste es parte del diseño: el perceptrón completo tarda 1.329 s, frente a 0,015 s de Naive Bayes. Por eso no se entrenó otra red ni se aplicó el selector al perceptrón. Repetir el 10×10 en Ames tampoco era viable. La única repetición posterior es la de AdaBoost, descrita abajo.

## Resultados

La mejor fila de cada conjunto, por kappa y después por acierto:

| Conjunto | Modelo | Acierto | Kappa | Qué no lleva |
|---|---|---:|---:|---|
| Glass | RandomForest `-I 300` | 79,77 % ± 1,39 | 0,722 ± 0,019 | Selector |
| Wisconsin | Naive Bayes `-K` | 97,45 % ± 0,11 | 0,944 ± 0,003 | Selector |
| Ames, hoja principal | AdaBoostM1 con J48, `-I 30` | 69,93 % | 0,624 | Selector. Una sola semilla |
| Ames, repetición | El mismo AdaBoost con `-I 100` | 71,67 % ± 0,45 | 0,646 ± 0,006 | Selector. 10×5 pliegues |

En la repetición de Ames, `-I 30` queda en 70,51 % ± 0,56 y kappa 0,631 ± 0,007. Subir a 100 iteraciones suma 1,16 puntos, unas 34 casas, y gana en 9 de las 10 semillas. La fila original de una sola partición no se ha sustituido: las dos cifras responden a experimentos distintos.

Ninguna familia gana en los tres conjuntos. Donde el margen es real, gana un ensemble con una base fuerte: RandomForest en Glass y AdaBoost con J48 en Ames. En Wisconsin el problema ya está casi separado y gana un Naive Bayes con núcleo. El bosque por defecto (96,64 %, kappa 0,926) queda por debajo de ese Bayes y también del Bayes discreto `-D` (97,20 %, kappa 0,939).

## Selección de variables

La técnica que gana la rejilla de Bayes no es la que gana el conjunto, y propagarla puede empeorar a los modelos fuertes.

En Glass el único selector que supera al Bayes gaussiano es el wrapper: de 49,44 % a 58,32 % (kappa de 0,327 a 0,408), +8,88 puntos y +19 instancias. Ese mismo wrapper baja el MLP de partida (−7,48 puntos, −16 instancias), el Bagging (−8,32 puntos, −17,8) y el AdaBoost con J48 y 30 iteraciones, de 77,48 % a 63,97 %. El mejor Bayes de Glass no es ese wrapper: es `-D`, con 72,06 % y kappa 0,617.

En Wisconsin gana ReliefF con Ranker `-N 7`: el Bayes gaussiano pasa de 96,12 % a 96,57 % (kappa de 0,915 a 0,925), +0,44 puntos y +3,1 instancias. No se acerca a Naive Bayes `-K`. En el AdaBoost combinado, ese ReliefF baja el acierto.

En Ames gana el wrapper con búsqueda lineal hacia adelante: el Bayes pasa de 63,75 % a 65,43 % (kappa de 0,547 a 0,568), +1,67 puntos y +49 casas. ReliefF con `-N 20` pierde 5,49 puntos y 161 casas. El AdaBoost que encabeza la hoja, al recibir ese wrapper, baja de 69,93 % a 67,85 % (kappa de 0,624 a 0,598).

La selección ayuda a Naive Bayes. No se transfiere a los ensembles de forma predecible.

## Cómo abrirla

```powershell
npm install
npm run dev
```

Abre http://localhost:3000. La tecla **F**, o el botón **Presentar**, oculta la barra y la dirección. **Escape** sale de ese modo. Flechas o espacio avanzan. En los bordes izquierdo y derecho también se puede retroceder y avanzar.

Los gráficos distinguen el tipo de comparación. El tamaño de las clases y el tiempo de Ames van en barras horizontales; el tiempo, en escala logarítmica. Acierto y kappa de las ocho familias van en barras agrupadas: el kappa, de 0 a 1, ocupa la misma longitud que un acierto del 0 % al 100 %. El salto de AdaBoost en Glass y la selección que sube o baja van en gráficos de pendiente. En Wisconsin ese eje está ajustado al tramo alto, porque de cero a cien las cuatro líneas se verían planas. La lámina lo dice.
