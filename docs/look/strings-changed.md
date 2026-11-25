# Strings changed in the friendly look

Every student-facing string this branch (`step-t-friendly-look`) changed or added, in English and Spanish, so the pull
request can quote one complete list. Keys and placeholders (`{n}`, `{skill}`, …) never changed. A trailing `·` marks a
string that ends with a space (the page adds the next sentence after it).

## Step 6: warmer words

The tone of a friendly tutor: specific, plain, never empty praise. What drove the changes:

- **Solve lines are one sentence now.** The verdict's title already says "Every step checks out", so each finished
  line says what makes the work finished ("x is by itself, so you solved it.") and the kind line of a solve
  (step 4) is the second sentence. "You got there with some help, and that counts as practice." became one sentence
  for the same reason, with the same meaning.
- **At most one exclamation mark per screen.** The Spanish solve lines ended with "¡Lo resolviste!" on every solve,
  next to "¡Terminaste «…»!" when a skill was finished; they end with a full stop now. The same for "Thanks!" under
  an explanation, the Regents choice "That’s it!" (shown with "You finished …!"), the launch, the quest, "Ready for
  launch!" (several missions can show at once) and "Welcome back!" on the tree tab, the Regents end screen's
  "Nice work!" (its title keeps "You finished the set!") and "nice work!" in the tree strip.
- **Gender-neutral Spanish.** "Listo cuando tú quieras" and "¡Listo para despegar!" became "Cuando quieras, empezamos"
  and "Todo listo para despegar"; "Veamos la línea {n}" has no "juntos".
- **No empty praise.** "Good effort." went; "Thanks for trying each one." became what the screen shows next.

No mistake hint, engine message or worked example was changed: none read as plainly cold.

### Verdicts and solve lines

| Key | English: old → new | Spanish: old → new |
|---|---|---|
| `sr-ok` | Correct step → This step checks out | Paso correcto → Este paso está bien |
| `lead` | Everything through line {n} is correct.· → Your work through line {n} checks out.· | Todo hasta la línea {n} está bien.· → Tu trabajo hasta la línea {n} está bien.· |
| `unread-t` | I can’t read line {n} → I can’t read line {n} yet | No puedo leer la línea {n} → Todavía no puedo leer la línea {n} |
| `done-sys-one` | Every step is correct, and you found both {a} and {b}. You solved it. → You found both {a} and {b}, so you solved it. | Todos los pasos están bien, y encontraste {a} y {b}. ¡Lo resolviste! → Encontraste {a} y {b}, así que lo resolviste. |
| `done-sys-special` | Every step is correct, and you named what kind of answer the system has. You solved it. → You named what kind of answer the system has, so you solved it. | Todos los pasos están bien, y dijiste qué tipo de respuesta tiene el sistema. ¡Lo resolviste! → Dijiste qué tipo de respuesta tiene el sistema, así que lo resolviste. |
| `done-factor` | It’s factored, and every step is correct. → It’s factored, and that finishes it. | Está factorizado, y todos los pasos están bien. → Está factorizado, y con eso terminaste. |
| `done-simplify` | It’s fully simplified, and every step is correct. → It’s fully simplified, and that finishes it. | Está simplificado del todo, y todos los pasos están bien. → Está simplificado del todo, y con eso terminaste. |
| `done-story` | Every step is correct, and your last line answers the question. You solved it. → Your last line answers the question, so you solved it. | Todos los pasos están bien, y tu última línea responde la pregunta. ¡Lo resolviste! → Tu última línea responde la pregunta, así que lo resolviste. |
| `done-prime` | Every step is correct, and your last line shows it can’t be factored. You solved it. → Your last line shows it can’t be factored, so you solved it. | Todos los pasos están bien, y tu última línea muestra que no se puede factorizar. ¡Lo resolviste! → Tu última línea muestra que no se puede factorizar, así que lo resolviste. |
| `done-solve` | Every step is correct, and {v} is by itself. You solved it. → {v} is by itself, so you solved it. | Todos los pasos están bien, y {v} quedó sola. ¡Lo resolviste! → {v} quedó sola, así que lo resolviste. |
| `done-none` | Every step is correct, and your last line shows there is no solution. You solved it. → Your last line shows there is no solution, so you solved it. | Todos los pasos están bien, y tu última línea muestra que no hay solución. ¡Lo resolviste! → Tu última línea muestra que no hay solución, así que lo resolviste. |
| `done-all` | Every step is correct, and your last line shows every number works. You solved it. → Your last line shows every number works, so you solved it. | Todos los pasos están bien, y tu última línea muestra que cualquier número funciona. ¡Lo resolviste! → Tu última línea muestra que cualquier número funciona, así que lo resolviste. |
| `done-all-except` | Every step is correct, and your last line shows which numbers work. You solved it. → Your last line shows which numbers work, so you solved it. | Todos los pasos están bien, y tu última línea muestra qué números funcionan. ¡Lo resolviste! → Tu última línea muestra qué números funcionan, así que lo resolviste. |
| `done-write` | Every step is correct, and your line says what the problem asks. You wrote it. → Your line says just what the problem asks, so you’re done. | Todos los pasos están bien, y tu línea dice lo que pide el problema. ¡La escribiste! → Tu línea dice justo lo que pide el problema, así que terminaste. |
| `done-words` | It matches the words, and every step is correct. → It matches the words, and that finishes it. | Coincide con las palabras, y todos los pasos están bien. → Coincide con las palabras, y con eso terminaste. |
| `done-vertex-form` | It’s in vertex form, and every step is correct. → It’s in vertex form, and that finishes it. | Está en forma de vértice, y todos los pasos están bien. → Está en forma de vértice, y con eso terminaste. |
| `done-vertex-point` | Every step is correct, and your answer is complete. → Your answer is complete, so you’re done. | Todos los pasos están bien, y tu respuesta está completa. → Tu respuesta está completa, así que terminaste. |
| `done-exp-write` | Every step is correct, and the formula is finished. You wrote it. → The formula is finished, so you’re done. | Todos los pasos están bien, y la fórmula está terminada. ¡La escribiste! → La fórmula está completa, así que terminaste. |
| `done-func-value` | You found the value, and every step is correct. → You found the value, so you’re done. | Encontraste el valor, y todos los pasos están bien. → Encontraste el valor, así que terminaste. |
| `done-func-rule` | The new rule is fully simplified, and every step is correct. → The new rule is fully simplified, so you’re done. | La nueva regla está simplificada del todo, y todos los pasos están bien. → La nueva regla está simplificada del todo, así que terminaste. |
| `cele-help` | You got there with some help. That counts as practice. → You got there with some help, and that counts as practice. | Llegaste con un poco de ayuda. Eso también cuenta como práctica. → Llegaste con un poco de ayuda, y eso también cuenta como práctica. |
| `cl-why-yes` | (unchanged) | Sí, esa es la razón. ¡Bien pensado! → Sí, esa es la razón. Bien pensado. |
| `explain-saved` | Thanks! You can read it with your teacher. → Thanks for explaining. You can read it with your teacher. | ¡Gracias! Puedes leerlo con tu maestro. → Gracias por explicarlo. Puedes leerlo con tu maestro. |
| `strip-guess` | {skill}: right on a later try, nice work! Only a right first try counts toward done here. → {skill}: right on a later try, and that’s good practice. Only a right first try counts toward done here. | {skill}: bien en otro intento, ¡buen trabajo! Aquí solo cuenta para «hecha» si sale bien al primer intento. → {skill}: bien en otro intento, y eso es buena práctica. Aquí solo cuenta para «hecha» si sale bien al primer intento. |
| `warm-good` | Nice. → Nice, that works. | Bien. → Bien, eso funciona. |
| `fd-back-partial` | Good effort. Let’s do the next one with a little help. → Let’s do the next one with a little help, one step at a time. | Buen esfuerzo. Hagamos el siguiente con un poco de ayuda. → Hagamos el siguiente con un poco de ayuda, paso a paso. |
| `rg-mc-right` | That’s it! On the Regents, this earns {n} credits. → Yes, that’s it. On the Regents, this earns {n} credits. | ¡Eso es! En el Regents, esto gana {n} créditos. → Sí, eso es. En el Regents, esto gana {n} créditos. |

### The coach box’s opening lines

| Key | English: old → new | Spanish: old → new |
|---|---|---|
| `look-t` | Take another look at line {n} → Let’s look at line {n} together | Vuelve a mirar la línea {n} → Veamos la línea {n} |

### Empty states and the empty sheet

| Key | English: old → new | Spanish: old → new |
|---|---|---|
| `ready-t` | (unchanged) | Listo cuando tú quieras → Cuando quieras, empezamos |
| `ready-b` | Write one step per line, then press Check my work. The checker looks at each step in order. → Write one step per line, then press Check my work. I’ll look at each step in order. | Escribe un paso por línea y presiona Revisar mi trabajo. El revisor mira cada paso en orden. → Escribe un paso por línea y presiona Revisar mi trabajo. Voy a mirar cada paso en orden. |
| `stale-b` | Press Check my work to check it again. → Press Check my work when you’re ready. | Presiona Revisar mi trabajo para revisarlo otra vez. → Presiona Revisar mi trabajo cuando quieras. |
| `tx-search-none` | No skill matches. → No skill matches that. Try a shorter word. | Ninguna habilidad coincide. → Ninguna habilidad coincide. Intenta con una palabra más corta. |

### Done screens

| Key | English: old → new | Spanish: old → new |
|---|---|---|
| `diag-done-title` | Check-up done → You finished the check-up | Revisión terminada → Terminaste la revisión |
| `diag-done-some` | You already know {n} skills. They are marked done on your tree. → You already know {n} skills. They’re marked done, so you can skip them. | Ya sabes {n} habilidades. Están marcadas como hechas en tu árbol. → Ya sabes {n} habilidades. Están marcadas como hechas, así que puedes saltarlas. |
| `diag-done-one` | You already know 1 skill. It is marked done on your tree. → You already know 1 skill. It’s marked done, so you can skip it. | Ya sabes 1 habilidad. Está marcada como hecha en tu árbol. → Ya sabes 1 habilidad. Está marcada como hecha, así que puedes saltarla. |
| `diag-done-none` | Your tree is ready. Start with an open skill. → Your tree is ready. Any open skill is a good place to start. | Tu árbol está listo. Empieza con una habilidad abierta. → Tu árbol está listo. Cualquier habilidad abierta es un buen lugar para empezar. |
| `diag-stopped` | You stopped the check-up. The skills found so far are marked done. → You stopped for now. The skills you showed so far are marked done. | Paraste la revisión. Las habilidades encontradas hasta ahora están marcadas como hechas. → Paraste por ahora. Las habilidades que mostraste hasta ahora están marcadas como hechas. |
| `qc-done-some` | You already know {n} skills. They are marked done on your tree. → You already know {n} skills. They’re marked done, so you can skip them. | Ya sabes {n} habilidades. Están marcadas como hechas en tu árbol. → Ya sabes {n} habilidades. Están marcadas como hechas, así que puedes saltarlas. |
| `qc-done-one` | You already know 1 skill. It is marked done on your tree. → You already know 1 skill. It’s marked done, so you can skip it. | Ya sabes 1 habilidad. Está marcada como hecha en tu árbol. → Ya sabes 1 habilidad. Está marcada como hecha, así que puedes saltarla. |
| `ss-close-title` | That’s today’s session → You finished today’s session | Esa fue la sesión de hoy → Terminaste la sesión de hoy |
| `ss-close-notyet` | Today’s last problem needs another look next time. → Today’s last problem is a good place to start next time. | El último problema de hoy necesita otra mirada la próxima vez. → El último problema de hoy es un buen lugar para empezar la próxima vez. |
| `ss-close-unsure` | You weren’t sure, and you solved it on your own. → You weren’t sure, and you still solved it on your own. | No tenías mucha confianza, y lo resolviste por tu cuenta. → No tenías mucha confianza, y aun así lo resolviste por tu cuenta. |
| `rv-done-some` | Review done. Thanks for trying each one. → Review done. The skills to refresh are listed below. | Repaso terminado. Gracias por intentar cada una. → Repaso terminado. Abajo están las habilidades para refrescar. |
| `rg-end-practice-none` | Nothing to practice from this set. Nice work! → Nothing to practice from this set. Nice work. | Nada que practicar de esta serie. ¡Buen trabajo! → Nada que practicar de esta serie. Buen trabajo. |
| `quest-done` | Quest done! You earned {xp} XP today. → Quest done. You earned {xp} XP today. | ¡Reto terminado! Ganaste {xp} XP hoy. → Reto terminado. Ganaste {xp} XP hoy. |
| `mission-ready` | Ready for launch! → Ready for launch | ¡Listo para despegar! → Todo listo para despegar |
| `game-launch` | Launch! You finished the {branch} mission. → Liftoff: you finished the {branch} mission. | ¡Despegue! Terminaste la misión de {branch}. → Despegue: terminaste la misión de {branch}. |
| `save-loaded` | Welcome back! Your tree is loaded with {n} done skills. → Welcome back. Your tree is loaded with {n} done skills. | ¡Hola de nuevo! Tu árbol está cargado con {n} habilidades hechas. → Hola de nuevo. Tu árbol está cargado con {n} habilidades hechas. |
| `save-loaded-kept` | Welcome back! Your tree is loaded with {n} done skills, and the XP you earned today still counts. → Welcome back. Your tree is loaded with {n} done skills, and the XP you earned today still counts. | ¡Hola de nuevo! Tu árbol está cargado con {n} habilidades hechas, y la XP que ganaste hoy sigue contando. → Hola de nuevo. Tu árbol está cargado con {n} habilidades hechas, y la XP que ganaste hoy sigue contando. |
| `save-loaded-one` | Welcome back! Your tree is loaded with 1 done skill. → Welcome back. Your tree is loaded with 1 done skill. | ¡Hola de nuevo! Tu árbol está cargado con 1 habilidad hecha. → Hola de nuevo. Tu árbol está cargado con 1 habilidad hecha. |

### Button labels

| Key | English: old → new | Spanish: old → new |
|---|---|---|
| `btn-sample` | Load sample work → Show me sample work | Cargar trabajo de muestra → Ver un trabajo de muestra |
| `rv-start` | Start → Start the review | Empezar → Empezar el repaso |
| `rv-check` | Check → Check my answer | Revisar → Revisar mi respuesta |
| `warm-check` | Check → Check my answer | Revisar → Revisar mi respuesta |
| `ss-close-btn` | Close → Done for today | Cerrar → Terminar por hoy |

### Check-up, review and session intros

| Key | English: old → new | Spanish: old → new |
|---|---|---|
| `qc-intro` | Show what you already know, so you can skip it. About {minutes} minutes. → Show what you already know, so you can skip ahead. It takes about {minutes} minutes. | Muestra lo que ya sabes para saltarlo. Unos {minutes} minutos. → Muestra lo que ya sabes para avanzar más rápido. Toma unos {minutes} minutos. |
| `rv-offer-body` | These are from skills you finished before. No hints here, just what you remember. → A few questions from skills you finished before. No hints here, just see what you remember. | Son de habilidades que ya terminaste. Aquí no hay pistas, solo lo que recuerdas. → Unas preguntas de habilidades que ya terminaste. Aquí no hay pistas, solo mira qué recuerdas. |
| `ss-intro` | Today’s skill: {skill}. You will see an example, practice, and then try one more on your own. → Today’s skill: {skill}. First an example, then some practice, then one more on your own. | La habilidad de hoy: {skill}. Verás un ejemplo, practicarás y luego harás uno más por tu cuenta. → La habilidad de hoy: {skill}. Primero un ejemplo, luego práctica y al final uno más por tu cuenta. |

### Mistake hints, engine messages and worked examples

| Key | English: old → new | Spanish: old → new |
|---|---|---|
| (none) | | |

Also in step 6: the button's first words in `src/shell.html` (shown before the page fills in its language) follow
`btn-sample`, and `docs/screen-reader-checklist.md` quotes the new words.

## Changed or added earlier in this branch

From `git diff ebbc664 HEAD -- src/strings.js`, by the step that made each change. Step 6 kept their meaning;
`cele-help` is the only one it polished (see above).

### Step 1 (warm design tokens), adc6433

| Key | English | Spanish |
|---|---|---|
| `photo-check-unclear` | Check that each line matches your paper (lines marked in blue were hard to read). Then press Check my work. → Check that each line matches your paper (some lines say “Hard to read in the photo”). Then press Check my work. | Revisa que cada línea sea igual a tu hoja (las líneas marcadas en azul eran difíciles de leer). Luego presiona Revisar mi trabajo. → Revisa que cada línea sea igual a tu hoja (algunas líneas dicen “Difícil de leer en la foto”). Luego presiona Revisar mi trabajo. |

### Step 3 (restyle), 74defcd

| Key | English | Spanish |
|---|---|---|
| `tx-back-map` | ← World map → World map | ← Mapa del mundo → Mapa del mundo |
| `tx-prev` | ← Before: {name} → Before: {name} | ← Antes: {name} → Antes: {name} |
| `tx-next` | Next: {name} → → Next: {name} | Siguiente: {name} → → Siguiente: {name} |

### Step 4 (celebrations and sound), ded91fb

| Key | English | Spanish |
|---|---|---|
| `snd-on` | new: Sound on | new: Sonido activado |
| `snd-off` | new: Sound off | new: Sonido desactivado |
| `snd-teacher` | new: Sound off (teacher) | new: Sonido desactivado (maestro) |
| `snd-on-aria` | new: Sound on. Press to turn it off. | new: Sonido activado. Presiona para apagarlo. |
| `snd-off-aria` | new: Sound off. Press to turn it on. | new: Sonido desactivado. Presiona para encenderlo. |
| `snd-teacher-aria` | new: Sound off (teacher). Your teacher turned sound off on this device. | new: Sonido desactivado (maestro). Tu maestro apagó el sonido en este dispositivo. |
| `cele-alone` | new: You did every step on your own. | new: Hiciste cada paso por tu cuenta. |
| `cele-help` | new: You got there with some help. That counts as practice. | new: Llegaste con un poco de ayuda. Eso también cuenta como práctica. |
| `cele-given` | new: You finished the steps after line 1 on your own. | new: Terminaste por tu cuenta los pasos después de la línea 1. |
| `tree-fb-done` | Skill tree: “{skill}” is done! → You finished “{skill}”! | Árbol de habilidades: ¡«{skill}» está hecha! → ¡Terminaste «{skill}»! |
| `strip-done` | {skill}: done! → {skill}: done. | {skill}: ¡hecha! → {skill}: hecha. |
| `game-quest` | Today’s quest is done! → Today’s quest is done. | ¡El reto de hoy está terminado! → El reto de hoy está terminado. |

### Step 5 (Display panel), 6e4258d

| Key | English | Spanish |
|---|---|---|
| `dp-btn` | new: Display | new: Pantalla |
| `dp-title` | new: Display | new: Pantalla |
| `dp-note` | new: Your choices last until you close this page. | new: Tus opciones duran hasta que cierres esta página. |
| `dp-close` | new: Close | new: Cerrar |
| `dp-accent` | new: Color | new: Color |
| `dp-accent-teal` | new: Teal | new: Verde azulado |
| `dp-accent-coral` | new: Coral | new: Coral |
| `dp-accent-violet` | new: Violet | new: Violeta |
| `dp-accent-blue` | new: Blue | new: Azul |
| `dp-accent-green` | new: Green | new: Verde |
| `dp-theme` | new: Light or dark | new: Claro u oscuro |
| `dp-theme-device` | new: Same as my device | new: Como mi dispositivo |
| `dp-theme-light` | new: Light | new: Claro |
| `dp-theme-dark` | new: Dark | new: Oscuro |
| `dp-text` | new: Text size | new: Tamaño del texto |
| `dp-text-default` | new: Default | new: Normal |
| `dp-text-large` | new: Large | new: Grande |
| `dp-text-xl` | new: Extra large | new: Muy grande |
| `dp-sound` | new: Sound | new: Sonido |
| `dp-sound-on` | new: On | new: Activado |
| `dp-sound-off` | new: Off | new: Desactivado |
| `dp-sound-teacher` | new: Your teacher turned sound off on this device. | new: Tu maestro apagó el sonido en este dispositivo. |

### Teacher-only words (English only, not in `src/strings.js`)

Step 4 added one switch to the tutor view in `src/app.js` (teacher text, English only, like the rest of that view):
"Sounds off for everyone on this device". It turns the header's sound button to `snd-teacher` for the visit.

## Counts

- Step 6: 114 strings changed (58 keys; English and Spanish counted separately).
- Earlier in this branch: 76 strings changed or added (38 keys), plus the tutor view's one English switch.

## The optional check-up (branch `step-u-optional-checkup`, on #73)

The owner's request: make the quick check-up optional. "Start today's session" is the one filled way in on both tabs,
for a new student too; the check-up is an outlined button that says it is optional, with a short note under it, on
Practice (right under the session's box) and on the tree tab (its card, right before "Today's session"). The old title
"New here? Start with a quick check-up" pushed it as the start, so it is the plain name now, and the minutes moved from
the intro to the note under the button. The Spanish uses the tú form and no gendered word ("saltarla": la revisión).

| Key | English: old → new | Spanish: old → new |
|---|---|---|
| `qc-title` | New here? Start with a quick check-up → Quick check-up | ¿Primera vez aquí? Empieza con una revisión rápida → Revisión rápida |
| `qc-intro` | Show what you already know, so you can skip ahead. It takes about {minutes} minutes. → Show what you already know, so you can skip ahead. | Muestra lo que ya sabes para avanzar más rápido. Toma unos {minutes} minutos. → Muestra lo que ya sabes para avanzar más rápido. |
| `qc-start` | Start the quick check-up → Check what I already know (optional) | Empezar la revisión rápida → Ver lo que ya sé (opcional) |
| `qc-optional-note` | new: About {minutes} minutes. Skip it if you like. | new: Unos {minutes} minutos. Puedes saltarla si quieres. |
| `qc-optional-back` | new: Back to the quick check-up | new: Volver a la revisión rápida |
| `diag-title` | New here? Start with a quick check-up → Check-up | ¿Primera vez aquí? Empieza con una revisión rápida → Revisión completa |
| `diag-start` | Start the check-up → Check what I already know (optional) | Empezar la revisión → Ver lo que ya sé (opcional) |
| `diag-optional-back` | new: Back to the check-up | new: Volver a la revisión completa |

`diag-` is the longer check-up the tutor can switch to in the tutor view; its intro (`diag-text`) keeps its minutes.
`qc-optional-back` is the Practice button while a check-up is open or stopped for now (it used to say `qc-keep-going`,
"Keep going", under the old title). Keys kept as they were: `qc-again-title`, `qc-again-text`, `qc-again`,
`qc-keep-going`, `diag-again`.

- This change: 16 strings (8 keys; English and Spanish counted separately), 3 of the keys new.
