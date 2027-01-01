---
title: "Invitar con un código QR – Diseño de pantallas"
template: ux-epic
label: "Epic UX Design"
version: 1.0.0
category: delivery
status: final
created: "2027-01-01"
updated: "2027-01-01"
sources:
  - ../epic-invitar-con-qr.md
  - ../../../ux-system-caromagotchi/EXPERIENCE.md
  - ../../../ux-system-caromagotchi/DESIGN.md
  - ../arch-epic-invitar-con-qr/arch-epic-invitar-con-qr.md
---

# Invitar con un código QR – Diseño de pantallas

## Table of Contents

- [Alcance y estado](#alcance-y-estado) – qué manda y hasta cuándo
- [Quien invita](#quien-invita) – «Mi Familia», Clan (administración) y la pantalla del código QR
- [Quien llega](#quien-llega) – unirse y crear una Familia
- [Código de Familia](#código-de-familia) – el campo de siempre
- [Aspecto y arte](#aspecto-y-arte) – el código QR y el icono `invite`
- [Accesibilidad](#accesibilidad) – nombres, foco, 320 px y colores forzados
- [Qué cambia en otros documentos](#qué-cambia-en-otros-documentos) – filas que se enmiendan al construir
- [Decisiones y preguntas](#decisiones-y-preguntas) – UXQ-168 a UXQ-173

## Alcance y estado

Este documento fija pantallas, estados y textos de E12. Usa los componentes y la voz de [EXPERIENCE.md](../../../ux-system-caromagotchi/EXPERIENCE.md) y [DESIGN.md](../../../ux-system-caromagotchi/DESIGN.md), que mandan en todo lo que aquí no se dice. Sus filas pasan a esos dos documentos en el commit de contratos de cada historia; desde entonces mandan ellos (D-E12-35).

**Nada de esto está aprobado por el responsable de producto.** Aprueba las pantallas, los textos y el arte una sola vez, con capturas en local, antes del push de la épica.

## Quien invita

### «Invitación» en «Mi Familia» y en la tarjeta de una Familia (12.1)

En «Mi Familia», una `card` encima de los Miembros. En Clan (administración), dentro de la tarjeta de cada Familia, debajo de los botones del código. Es la misma pieza.

| Estado | Qué se ve | Acciones |
|---|---|---|
| Leyendo | En «Mi Familia», el hueco `skeleton`. En la tarjeta llega con la lista | Ninguna |
| Sin código vigente, «Mi Familia» | «Falta el código. Pídelo a quien lleva el clan.» | Ninguna |
| Sin código vigente, Clan | «Para invitar, emite un código.» | Las del código, que están al lado |
| Sin invitación viva | – | «Invitar» con `invite` |
| Con una viva | «Invitación abierta», «Vale hasta el 8 ene» y «Ha entrado 1 dispositivo» o «Han entrado 2 dispositivos»; con cero, «Aún no ha entrado nadie» | «Hacer otra» y «Anular» |
| Creando o anulando | «Un momento…» en el sitio del mensaje; los botones, desactivados | – |
| Falla | «No ha podido ser» y «Reintentar» | – |
| Otra persona ha hecho una entre medias | «Ya hay otra invitación»; la pieza se vuelve a leer | Las de una viva |
| 20 creadas en un día | «Ya has hecho muchas. Prueba mañana.» | – |
| Anulada, o ya había caducado o caído | «Hecho» | «Invitar» |
| Al anular, ya habían entrado los 20 | «Ya han entrado 20 dispositivos» | «Invitar» |

- **PIN:** «Invitar», «Hacer otra» y «Anular» piden el PIN si no es reciente, como el resto de la administración, y siguen solas después.
- **«Hacer otra»:** «¿Hacer otra invitación? La anterior deja de valer.», «Hacer otra» y «No», con «No» enfocado.
- **«Anular»:** «¿Anular la invitación? Quien ya entró sigue dentro.», «Anular» (`button-danger`) y «No», con «No» enfocado.
- **Tras retirar a un Miembro** en «Mi Familia», si hay una viva: «Avisa a quien lleva el clan y anula la invitación». Sin ella, el texto de hoy. Quien lleva el clan ya recibe la pregunta por el código, que corta también la invitación.
- **Quién no lo ve:** un Miembro sin cargo no tiene ninguna de estas pantallas.

### Pantalla del código QR (12.2)

Ocupa la pantalla, como «Solo se ve ahora». De arriba abajo:

| Pieza | Unirse a una Familia | Crear una Familia (12.3) |
|---|---|---|
| «Atrás» y título (`title`) | El nombre de la Familia | «Familia nueva» |
| Frase (`body`) | «Apunta con la cámara» | «Para un adulto: apunta con la cámara» |
| Código QR | El enlace `j1` | El enlace `f1` |
| Plazo | «Vale hasta el 8 ene» | «Vale hasta el 4 ene, una sola vez» |
| Código para escribir | `7K3MQ-9XW2T`, con «O escribe este código» encima | No hay |
| Aviso, con el icono de aviso | «Quien lo tenga puede entrar» | «Quien lo tenga llevará una familia» |
| Aviso, con el icono de aviso | «Solo se ve ahora» | «Solo se ve ahora» |
| `button-primary`, si se puede | «Compartir», con `install-share` | Igual |
| `button-secondary` | «Copiar enlace»; después, «Hecho» | Igual |

- Sin `navigator.share`, «Copiar enlace» pasa a `button-primary`.
- Lo que se comparte: título «Caromagotchi», texto «Te invito a jugar a Caromagotchi» o «Crea tu familia en Caromagotchi» y el enlace. Cancelar no dice nada. Otro fallo: «No ha podido ser».
- El nombre de la Familia está en la pantalla y **no** en el código QR, en el enlace ni en el mensaje.
- «Atrás» cierra y olvida. La pieza queda en «con una viva».
- Sin conexión sigue a la vista y se puede copiar.
- En la 12.1 esta pantalla es provisional: el código, «Copiar enlace» y los avisos, sin dibujo. Nunca llega a nadie, porque la épica se sube entera.

### «Invitaciones» en Clan (administración) (12.3)

Dos botones tras «Crear familia»: «Invitar a una familia nueva», con `invite`, e «Invitaciones», que despliega la lista.

| Situación | Texto |
|---|---|
| Pendiente | «Pendiente», «Vale hasta el 4 ene» y «Anular» |
| Usada | «Usada el 3 ene» y «Creó Olivo Dos», con el nombre actual de la Familia |
| Caducada | «Caducó el 4 ene» |
| Anulada | «Anulada el 2 ene» |
| Vacía | «Aún no hay invitaciones» |
| Ya hay 5 pendientes | «Ya hay 5 sin usar. Anula una.»; la lista se despliega sola |
| Ya hay 20 Familias, al invitar o al crear | «Ya hay 20 familias. No caben más.» |
| Al anular una que se acaba de usar | «Ya la han usado. Mira qué familia es.» |

- Primero las pendientes; después las demás, de la más reciente a la más antigua, hasta 30 días atrás.
- «Anular» pregunta «¿Anular la invitación? El enlace deja de valer.».

### «Cambiar nombre» de una Familia (12.3)

Botón en la tarjeta de cada Familia, tras «Cerrar sesiones». Despliega «Nombre de la familia», con el nombre actual, y «Guardar», como «Cambiar nombre» del Clan. Errores de siempre: «Ese nombre no vale» y «Esa familia ya está». Al acabar, «Hecho» y la lista ordenada con el nombre nuevo.

## Quien llega

La llegada usa la pantalla de carga de siempre como base: el huevo, un título y dos botones. No lleva barra de pestañas ni nombra al Clan, a la Familia ni a nadie que no juegue ya en ese dispositivo.

### Unirse a una Familia (12.1)

| Estado | Título y texto | Botones, el principal primero |
|---|---|---|
| Comprobando quién juega aquí | «Un momento…» | – |
| Nadie tiene sesión | «¡Te invitan a jugar!» | «Entrar» y «Ahora no» |
| Con sesión | «¡Te invitan a jugar!», el dibujo y «Ahora juega Leo. Si entras, saldrá.» | «Seguir con Leo» y «Entrar» |
| Sin conexión | Banda «No hay conexión», «¡Te invitan a jugar!» | «Entrar», desactivado, y «Ahora no» |
| Entrando | «Un momento…» | «Entrar», hundido |
| No vale | «Este enlace ya no vale», «Pide otro.» | «Escribir un código»; con sesión, «Seguir con Leo» |
| Muchos intentos | «Vas muy deprisa. Espera un minuto.» | «Entrar», desactivado ese minuto, y «Ahora no» |
| Fallo | «No ha podido ser» | «Reintentar» y «Ahora no» |

- «Entrar» lleva a «Elegir perfil», con «Soy nuevo» (PQ-E12-4). «Atrás» desde allí va a «Código de Familia», como hoy.
- «Ahora no» y «Seguir con Leo» olvidan la invitación y siguen donde se estaba: la pantalla que había, Casa, los perfiles o el código. No tocan la sesión ni el pase.
- «Atrás» hace lo mismo cuando la llegada se abrió sobre el juego en marcha. Con la página recién abierta, sale de la página, como en cualquier primera pantalla.
- Familia llena: se entra a los perfiles y «Soy nuevo» responde lo de hoy, «La familia está completa».
- Ninguna negativa dice si caducó, se gastó, se anuló o nunca existió.

### Crear una Familia (12.3)

| Paso | Título y texto | Botones |
|---|---|---|
| 1. Llegada | «¡Crea tu familia!» y «Esto lo hace un adulto.» Con sesión, además, «Ahora juega Leo. Si la creas, saldrá.» | «Empezar» y «Ahora no»; con sesión, «Seguir con Leo» y «Empezar» |
| 2. La Familia | «Tu familia», campo «Nombre de la familia» | «Seguir» y «Atrás» |
| 3. Quien la lleva | «¿Y tú?», campo «Tu nombre» y «Elige tu dibujo» | «Seguir» y «Atrás» |
| 4. El PIN, dos veces | Las pantallas de «Soy nuevo» | «Atrás» |
| 5. Enviando | «Un momento…» | – |
| 6. Creada | Pendiente de PQ-E12-9: no se construye hasta que el responsable de producto responda | – |

| Qué sale mal | Dónde | Qué se ve |
|---|---|---|
| No vale al tocar «Empezar» | Paso 1 | Lo mismo que al unirse |
| Nombre de Familia no válido | Paso 2 | «Ese nombre no vale» |
| Nombre de Familia repetido, tras enviar | Vuelve al paso 2 | «Esa familia ya está». Lo escrito en el paso 3 se conserva; el PIN se pide otra vez (D-E12-30) |
| PIN débil | Paso 4 | Lo de hoy |
| Ya hay 20 Familias, tras enviar | Paso 1 | «Ya no caben más familias» y «Pide ayuda a quien lleva el clan.», con «Ahora no» |
| Respuesta perdida, o negativa después de haber enviado | Pantalla propia | «Puede que ya esté creada», «Pide ayuda a quien lleva el clan.» y «Ver si ya está» |
| Muchos intentos | El paso que sea | «Vas muy deprisa. Espera un minuto.» |

- **«Ver si ya está»** no crea nada. Si este dispositivo quedó dentro, abre Casa. Si la invitación sigue sin gastar, vuelve al paso 3 con «No se ha creado. Prueba otra vez.». Si no, la pantalla se queda y ofrece además «Escribir un código». Quien lleva el clan ve en «Invitaciones» qué Familia se creó y puede invitar a esa persona a ella, donde su perfil ya la espera con su PIN.
- Hasta que se envía no hay nada guardado: salir a mitad no gasta la invitación.

## Código de Familia

- El campo acepta un Código de Familia, el código de una invitación o un enlace pegado. Su etiqueta no cambia.
- Un enlace para crear una Familia abre su llegada.
- El error no cambia: «Ese código no vale. Pide otro.».
- En la aplicación instalada, la ayuda pasa a «¿No tienes el código? Pídelo a quien te invitó».

## Aspecto y arte

**Código QR.** `ink` sobre `cream`, módulos cuadrados de un número entero de píxeles, 4 módulos de margen y nada encima ni en el centro. Va centrado en una `card` `cream` con borde `ink` de 2 px, para que el margen claro se vea también sobre `paper`. De 245 a 287 px de lado en un móvil de 320 px; en pantallas grandes, hasta 8 px por módulo. Ya parece pixel art: no se decora.

**`invite` (16×16)** – un sobre con un corazón. A ×2 en los botones, oculto al lector, con `inTextColour` `outline`. Leyenda de [DESIGN.md](../../../ux-system-caromagotchi/DESIGN.md#fuente-en-texto-y-leyenda).

```text
................
................
.KKKKKKKKKKKKKK.
.KKCCCCCCCCCCKK.
.KCKCCCCCCCCKCK.
.KCCKCCCCCCKCCK.
.KCCCKCCCCKCCCK.
.KCCCCKCCKCCCCK.
.KCCCCHKKHCCCCK.
.KCCCHHHHHHCCCK.
.KCCCCHHHHCCCCK.
.KCCCCCHHCCCCCK.
.KCCCCCCCCCCCCK.
.KKKKKKKKKKKKKK.
................
................
```

**«Compartir»** usa `install-share`, el dibujo aprobado en E09 para la misma idea (D-E12-31). No hay más arte nuevo: la llegada usa el huevo de la pantalla de carga.

## Accesibilidad

| Tema | Regla |
|---|---|
| Nombre del código QR | Imagen «Código QR para entrar en la familia» o «Código QR para crear una familia». Nunca lleva el secreto |
| Código para escribir | Texto, leído carácter a carácter como el Código de Familia de hoy |
| Botones de la tarjeta | Descritos por el nombre de su Familia, como los del código |
| Foco al abrir la llegada | El título. Con sesión, «Seguir con Leo» |
| Foco tras una negativa | El aviso, que está en una región educada, y «Escribir un código» detrás |
| Foco al cerrar la pantalla del código QR | «Hacer otra», que ocupa el sitio de «Invitar» |
| Doble toque | La llegada no admite toques durante 400 ms si se abre sobre el juego en marcha: el toque iba a otra cosa |
| Teclado | Todo se usa con teclado; «Copiar enlace» y el código bastan sin cámara |
| 320 px y texto al 200 % | El código QR no crece ni encoge con el texto; los botones se apilan; sin desplazamiento horizontal |
| Ventana baja | La pantalla se desplaza; el código QR cabe entero en la ventana |
| Colores forzados | El código QR sigue oscuro sobre claro |
| Menos movimiento | El huevo de la llegada no se mueve |

## Qué cambia en otros documentos

| Documento | Fila o sección | Cambio | Historia |
|---|---|---|---|
| `EXPERIENCE.md` | Information Architecture: «Código de Familia», «Mi Familia» y «Clan (administración)» | La ayuda nueva; «Invitación» en las dos; «Mi Familia» sigue sin acciones de **código** | 12.1 y 12.3 |
| `EXPERIENCE.md` | Filas nuevas: «Llegada», «Código QR», «Crear una Familia» | Las de este documento | La de cada una |
| `EXPERIENCE.md` | Component Patterns: «Códigos de Familia», «Confirmaciones de administración» y «Tras retirar a un Miembro» | Remiten a la invitación | 12.1 |
| `EXPERIENCE.md` | State Patterns: «Código no válido» y «Aplicación instalada sin pase (E09)» | El enlace que no vale; la ayuda nueva | 12.1 |
| `EXPERIENCE.md` | UJ-1 | Un camino con código QR | 12.2 |
| `DESIGN.md` | Components e iconos | El código QR y el mapa `invite` | 12.2 |
| E09, E09-REQ-34 | La línea de ayuda | «Pídelo a quien te invitó» | 12.1 |

## Decisiones y preguntas

Decididas por el orquestador; pendientes de revisión del responsable de producto, que las ve en las capturas.

| ID | Pregunta | Resuelto así |
|---|---|---|
| UXQ-168 | ¿Qué se cuenta al administrador? | Dispositivos, no personas ni nombres |
| UXQ-169 | Con sesión abierta, ¿qué botón va primero? | «Seguir con {nombre}» (D-E12-29) |
| UXQ-170 | ¿La llegada dice de qué Familia es? | No, ni antes ni en la negativa |
| UXQ-171 | ¿La pantalla del código QR se cierra sola? | No: se usa con la familia alrededor |
| UXQ-172 | ¿«Compartir» lleva un dibujo propio? | No, `install-share` (D-E12-31) |
| UXQ-173 | ¿Qué dice la ayuda del código en la aplicación instalada? | «Pídelo a quien te invitó» (D-E12-37) |

Abiertas, en la [épica](../epic-invitar-con-qr.md#preguntas-abiertas-para-el-responsable-de-producto): **PQ-E12-9**, qué ve quien acaba de crear su Familia, y **PQ-E12-10**, cuántas invitaciones vivas por Familia.
