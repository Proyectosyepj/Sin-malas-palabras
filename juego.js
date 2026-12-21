/* JUEGO "Escribe sin groserías" (necesita palabras.js y detector.js) */
(() => {
'use strict';
const $ = id => document.getElementById(id);

/* ================= CONFIGURACIÓN (cambia aquí nombres de archivos y tiempos) ================= */
const CONFIG = {
  /* ===== CONEXIÓN A SUPABASE: pega aquí los datos de TU proyecto =====
     Supabase > tu proyecto > botón "Connect"  o  Project Settings > API Keys
     SUPABASE_URL   -> "Project URL", ej: 'https://abcdefghijklmnop.supabase.co'
     SUPABASE_LLAVE -> la llave PÚBLICA: "Publishable key" (sb_publishable_...) o la "anon public".
                       ¡NUNCA la "secret" ni la "service_role"!
     Si se dejan vacíos, el muro se guarda solo en el navegador de cada persona. */
  SUPABASE_URL: 'https://ouqokjsfedotbgdqqywl.supabase.co',
  SUPABASE_LLAVE: 'sb_publishable_8JDPJje9Mk4kmDpLqv57Gw_Emk6Bhpi',

  TIEMPO: 180,                       // segundos (3 minutos)
  AVISO_TIEMPO: 30,                  // segundos finales: gato nervioso y música de tensión
  MAX_LETRAS: 600,
  IMG: 'assets/imagenes/',
  GATO: {                            // una imagen PNG por reacción
    normal:     'gato_normal.png',      // esperando / escribiendo
    explicando: 'gato_explicando.png',  // explica las reglas
    feliz:      'gato_feliz.png',       // texto limpio, ánimo
    celebrando: 'gato_celebrando.png',  // publicó su mensaje
    sospecha:   'gato_sospecha.png',    // detección leve (palabra inocente usada para insultar)
    enojado:    'gato_enojado.png',     // insulto o grosería normal
    furioso:    'gato_furioso.png',     // grosería fuerte, amenaza o muchas groserías seguidas
    sorprendido:'gato_sorprendido.png', // la escondió con trucos (números, espacios, símbolos...)
    sonrojado:  'gato_sonrojado.png',   // contenido sexual o albur
    preocupado: 'gato_preocupado.png',  // frases de autolesión
    nervioso:   'gato_nervioso.png',    // se acaba el tiempo
    triste:     'gato_triste.png',      // perdió
    bilingue:   'gato_bilingue.png',    // grosería en inglés u otro idioma ("¿qué crees? también soy bilingüe")
    burlon:     'gato_burlon.png',      // la escondió con un truco y la atrapó ("¿pensaste que no se me había ocurrido?")
    harto:      'gato_harto.png',       // ya lleva 5 o más groserías atrapadas
    civil:      'gato_civil.png'        // gatito amable: inicio y escritura normal (antes del modo Noir)
  },
  RESPALDO: {bilingue: 'sorprendido', burlon: 'sorprendido', harto: 'furioso'},   // si falta una imagen nueva, usa esta
  /* CARA SEGÚN EL TIPO DE GROSERÍA: la primera es la principal; si el gato acaba de poner esa misma cara,
     usa la siguiente de la lista, así las imágenes van cambiando aunque escribas varias seguidas. */
  CARAS: {                           // (gato_enojado.png NO va aquí: se reserva para la palabra repetida)
    insulto:      ['furioso', 'sospecha', 'sorprendido'],
    rebuscada:    ['sospecha', 'sorprendido'],
    sexual:       ['sonrojado', 'sorprendido'],
    albur:        ['sonrojado', 'burlon'],
    frase:        ['furioso', 'sorprendido'],
    abrev:        ['burlon', 'sospecha'],
    cuerpo:       ['sorprendido', 'sospecha'],
    religion:     ['sospecha', 'sorprendido'],
    enfermedad:   ['preocupado', 'sorprendido'],
    fisico:       ['triste', 'sorprendido'],
    identidad:    ['triste', 'furioso'],
    clase:        ['triste', 'furioso'],
    discapacidad: ['triste', 'preocupado'],
    amenaza:      ['furioso'],
    violencia:    ['furioso', 'sorprendido', 'sospecha']
  },
  REPETIDA_ENOJADO: 2,               // gato_enojado.png solo cuando la MISMA palabra se atrapa esta cantidad de veces o más
  SND: 'assets/sonidos/',
  SONIDO: {click: 'click.mp3', detectado: 'detectado.mp3', alerta: 'alerta.mp3'},
  MUS: 'assets/musica/',
  MUSICA: {intro: 'intro.mp3', juego: 'juego.mp3', civil: 'buenas_acciones.mp3', exito: 'exito.mp3'},   // civil: inicio y escritura normal · juego: modo Noir · exito: al publicar (suena una vez)
  VOL_MUSICA: 0.5, VOL_EFECTOS: 0.8,
  LINEA: 'Si de verdad te sientes así, no estás solo: habla con alguien de confianza o llama gratis a la Línea de la Vida: 800 911 2000 (24 horas).'
};

/* ================= FRASES DEL GATO ================= */
const Q = {
  insulto:['¡Ey! Esa palabra es un insulto. Bórrala.','Insultar no cuenta como creatividad.','Mejor di algo bonito. Esa palabra no pasa.','Uy, eso suena feo. A la goma con eso.'],
  rebuscada:['Qué elegante... pero sigue siendo un insulto con corbata.','Buen vocabulario, mala intención. Bórralo.','Disfrazar un insulto con palabras bonitas no me engaña.'],
  sexual:['¡Cuidado! Esta libreta es para todo público.','Eso no va en mi libreta. Bórralo.','Ay no, mis ojitos. Quita eso.'],
  albur:['Jeje... te vi la intención. Ese doble sentido no pasa.','¿Albur? Soy gato viejo, me los sé todos.','Muy ingenioso, pero el doble sentido también cuenta.'],
  enfermedad:['Usar enfermedades como insulto no está bien.','Las enfermedades no son un chiste ni un insulto. Bórralo.'],
  identidad:['Ser quien eres no es un insulto, y aquí no se usa como tal.','Esa palabra, usada así, no pasa. Bórrala.'],
  cuerpo:['Eso es muy... corporal. Bórralo, por favor.','Qué asco, mejor cambia esa palabra.'],
  religion:['Esa maldición no pasa por mi libreta.','Hasta el diablo diría: "bórralo".'],
  fisico:['Burlarse del cuerpo de alguien no es gracioso.','El aspecto de las personas no es un insulto. Bórralo.'],
  discapacidad:['Eso no se usa como insulto. Bórralo, por favor.','Las condiciones de las personas no son burla.'],
  clase:['Nadie vale menos por su origen o su dinero. Bórralo.','Esa palabra discrimina. No pasa.'],
  amenaza:['Eso suena a amenaza. Bórralo ahora mismo.','Aquí no se amenaza a nadie.'],
  frase:['¡Esa frase tampoco! Bórrala completa.','Buen intento, pero esa frase es una grosería.'],
  abrev:['¡Abreviarla no la hace menos grosera!','Te vi, siglas traviesas. Bórralas.','Las abreviaturas también cuentan.']
};
const SPEC = {pendejo:'¿Pendejo? Qué poca originalidad...', idiota:'Idiota es la palabra, no tú. Bórrala.', mierda:'¡Te atrapé con las manos en la... libreta!', fuck:'Aquí no hablamos ese idioma de groserías.', shit:'Ni en inglés te la dejo pasar.', wtf:'¿WTF? Aquí sabemos lo que significa.', hdp:'Esas siglas me las sé de memoria.'};
const CONTEXTO = ['Esa palabra sola no es mala... pero así como la usaste, sí. Bórrala.', 'Mmm... sé lo que intentas decir con eso. No pasa.'];
const ANIMO = ['¡Vas muy bien!', 'Qué buen mensaje lleva esto.', 'Sigue así, sin groserías.', 'Te está quedando limpio y bonito.'];

/* ---------- frases según el TRUCO que usó para esconderla ---------- */
const TRUCO = {
  'letras separadas':      ['¿Pensaste que no se me había ocurrido? Separar letras es de primer año de detective.', 'L-e-t-r-a p-o-r l-e-t-r-a... qué paciencia. Igual te vi.', 'Separaste las letras, pero yo las junto más rápido que tú.'],
  'palabra partida':       ['¿Partirla en pedazos? Pensaste que no se me había ocurrido, ¿verdad?', 'La cortaste en dos y yo la pegué en uno. Miau.', 'Una palabra partida sigue siendo una palabra. Bórrala completita.'],
  'letras repetidas':      ['Estiraaaarla no la hace más bonitaaaa.', '¿Muchas letras repetidas? Mis bigotes cuentan rapidísimo.', 'Alargarla no la esconde, solo la hace más larga de borrar.'],
  'números o símbolos':    ['¿Números en lugar de letras? Soy gato, no calculadora... pero igual la leí.', 'Ese 4, ese 3, ese 0... ¿pensaste que no se me había ocurrido?', 'L33t sp34k detectado. Muy hacker, muy atrapado.'],
  'letras raras o símbolos': ['Letras raras de otro alfabeto... muy internacional, igual de grosero.', '¿Letras disfrazadas? Mi lupa ve a través de los disfraces.'],
  'sin vocales':           ['¿Sin vocales? Yo me las imagino solito.', 'Le quitaste las vocales, pero no la intención.', 'Pndj, pt, vrg... sí, también hablo en abreviado.'],
  'x o asteriscos':        ['Tapar letras con * o x es como esconderte detrás de un poste. Te veo.', 'El asterisco no te salva, solo te hace ver sospechoso.'],
  'x de relleno':          ['Mucha xxx de relleno... pero la grosería sigue ahí.', 'Rellenar con x es el truco más viejo de la libreta.'],
  'letras de relleno':     ['¿Letras de relleno en medio? Pensaste que no se me había ocurrido.', 'Meterle letras de más no la limpia. Te vi.'],
  'al revés':              ['¿Al revés? .étapart eT', 'Escribirla al revés no la voltea a buena palabra.', 'Leo de derecha a izquierda también, gracias.'],
  'pegada a otra palabra': ['La pegaste a otra palabra para que no la viera... la vi.', 'Escondida pero no invisible. Bórrala.'],
  'escondida dentro de otra palabra': ['¿Escondida dentro de otra palabra? Soy detective, mi trabajo es encontrar cosas escondidas.', 'Muy bien camuflada... pero no lo suficiente.'],
  'escondida entre letras': ['Escondida entre varias palabras... pensaste que no se me había ocurrido.', 'Juntando los pedazos salió algo feo. Bórralo.'],
  'mal escrita':           ['¿Faltas de ortografía a propósito? Igual se entiende.', 'Mal escrita sigue siendo grosería. Y encima con falta de ortografía.'],
  'letras que suenan igual': ['Suena igual, se escribe distinto, se bloquea igual.', 'Cambiar la y por la i no me engaña: tengo buen oído.', 'Ortografía creativa, intención conocida. No pasa.', '¿Con s, con z o con x? Da igual, sonó a grosería.']
};
const ESCALON = ['¿En escalerita? Pensaste que no se me había ocurrido. Leo de arriba a abajo también.', 'Escribirla en columna no la hace edificio, la hace grosería vertical.'];
/* ---------- groserías en inglés (u otro idioma) ---------- */
const INGLES = ['¿Qué crees? También soy bilingüe.', 'Nice try. Yo también hablo inglés, miau.', 'Cambiar de idioma no cambia la grosería. I see you.', '¿Pensaste que solo sabía español? Sorry, not sorry.', 'Hasta en inglés suena feo. Delete it, please.', 'Soy un gato internacional: groserías en cualquier idioma, bloqueadas.'];
/* ---------- según la GRAVEDAD (nivel 1 a 3) ---------- */
const NIVEL = {
  1: ['Mmm... eso suena sospechoso.', 'Te estoy vigilando...', 'Casi pasa... casi.'],
  2: ['¡Te atrapé!', '¡Alto ahí!', 'Ajá, ahí está.'],
  3: ['¡Uy no! Eso es muy fuerte.', '¡Eso sí que no!', 'Ni lo pienses. Eso es de las feas feas.']
};
/* ---------- frases extra por CATEGORÍA cuando es grave (nivel 3) ---------- */
const FUERTE = {
  sexual: ['¡Esta libreta es apta para todo público! Eso es de mayores de 18... y de ninguna libreta mía.', 'Me pusiste rojo hasta los bigotes. Bórralo YA.', '¡Ay no! Mis ojitos de gato no estaban listos para eso.'],
  frase: ['Una frase completa de grosería... al menos te esforzaste. Bórrala.', 'Esa frase no pasa ni en sueños.'],
  identidad: ['Usar quién es alguien como insulto está muy mal. Aquí no.', 'Nadie es menos por ser quien es. Bórralo.'],
  clase: ['Discriminar a alguien por su origen o su dinero no pasa por mi libreta.', 'Aquí todos valemos lo mismo. Bórralo.'],
  discapacidad: ['Burlarse de la condición de alguien no tiene nada de gracioso.', 'Eso lastima de verdad. Bórralo.']
};
/* ---------- cuando sigue insistiendo ---------- */
const REINCIDE = {
  2: ['¿Otra vez? Ya van dos.', 'Segunda grosería atrapada. Sigo despierto, ¿eh?'],
  3: ['Tres de tres... para mí.', 'Van tres. ¿Seguro que no quieres escribir algo bonito?'],
  4: ['Cuatro. Ya me estoy cansando de borrar groserías.', 'Cuatro intentos y cuatro atrapadas. Mi récord sigue intacto.'],
  5: ['¡Cinco! Ya perdí la paciencia... pero no la vista.', 'Llevas tantas que ya te tengo un archivo especial.', 'Mi bigote izquierdo ya renunció. El derecho sigue trabajando.']
};
const REPETIDA = ['Esa ya la habías escrito. ¿Pensaste que se me olvidaba?', 'La misma otra vez... tengo memoria de elefante, aunque sea gato.'];
/* ================= MÁS SARCASMO (se suma a las frases de arriba; puedes agregar las tuyas) ================= */
const MAS_Q = {
  insulto:['Qué creativo... dijo nadie, nunca.','Wow, un insulto. Qué original. Aplausos lentos.','Si el ingenio pagara, estarías en la quiebra. Bórralo.','Ese insulto está más viejo que mi libreta.','Ofendes con tanto estilo que hasta da ternura. Bórralo.','Tu insulto fue cancelado por falta de talento.','¿Eso es todo lo que tienes? Y aun así no pasa.','Mis bigotes han oído insultos mejores. Este no pasa.'],
  rebuscada:['Diccionario en mano y mala intención. Qué combinación.','Ni con bata de profesor se vuelve decente.','Palabra cara, insulto barato. Bórralo.','Te tragaste el diccionario... y escupiste esto.'],
  sexual:['Esto es una libreta, no un motel. Bórralo.','Uy, hasta el lápiz se puso rojo.','Contenido para mayores... de edad y de criterio. Fuera.','Mi libreta tiene reglas y tu mente tiene ideas. Choque inevitable.','Los gatos somos curiosos, no pervertidos. Bórralo.','Aquí vinimos a escribir, no a ruborizar bigotes.'],
  albur:['Albur detectado: nivel principiante.','Ese doble sentido tiene más sentidos que una glorieta.','Me lo sé, me lo sé... y no pasa.','Tienes el ingenio de una cantina a las 3 a. m. Bórralo.','Tantos años de gato callejero, y todavía me intentan albures.'],
  enfermedad:['Usar una enfermedad como insulto: nivel de dificultad, cero. Bórralo.','Qué elegante usar una enfermedad para ofender. Aplausos... no.'],
  identidad:['Qué triste necesitar eso para sentirte grande. Bórralo.','Quién eres no es un insulto, aunque se te haya olvidado.'],
  cuerpo:['Uy, qué fino. Digo, qué asco. Bórralo.','Esta libreta no tiene baño. Quita eso.','Mis bigotes y yo preferimos temas más limpios.'],
  religion:['Hasta los santos se taparon los oídos. Bórralo.','Eso no te lo perdona ni el padre de la parroquia.'],
  fisico:['Burlarte del cuerpo ajeno... qué gran aportación a la humanidad.','Muy valiente criticar el cuerpo de otros desde un teclado.'],
  discapacidad:['Burlarte de eso no te hace más listo, solo menos simpático.','Ese chiste no es chiste. Bórralo.'],
  clase:['Quien insulta por dinero u origen no tiene argumentos. Bórralo.','Todos pisamos el mismo suelo, hasta los gatos.'],
  amenaza:['Qué valiente eres detrás de un teclado... Bórralo.','Amenazar en una libreta: estrategia de nivel cero.'],
  frase:['Una frase entera para decir eso. Qué desperdicio de tinta.','Frase armada con esfuerzo. Lástima que no pasa.','Tanto trabajo para escribir algo que se borra. Qué productividad.'],
  abrev:['Abreviar groserías ahorra tinta, pero no te ahorra el regaño.','Cuatro letras y mala intención: te descifré en un segundo.','Qué eficiente: groserías en formato ahorro.']
};
for (const k in MAS_Q) Q[k] = (Q[k] || []).concat(MAS_Q[k]);
/* ---------- acciones que lastiman a otros (incendiar, mutilar, golpear, cortar...) ---------- */
Q.violencia = ['Esa palabra habla de hacerle daño a alguien. Aquí no.', 'Lastimar no es gracioso ni en una libreta. Bórralo.', 'Mejor escribe algo que no le haga daño a nadie.', 'Las palabras que lastiman no pasan por mi libreta.', 'Esa acción hace daño. Cámbiala por algo bonito.'];
const DANO = ['¡Alto! Eso suena a querer lastimar a alguien o algo. Bórralo ahora mismo.', 'Hacerle daño a una persona, a un animal o a sus cosas no es tema para esta libreta.', 'Eso es de las que más me preocupan: va dirigido a alguien. Bórralo.', 'Aquí no se lastima a nadie, ni con palabras. Fuera.'];
FUERTE.violencia = ['Esa palabra indica hacer daño a otros. Es de las que no se perdonan.', 'Violencia no. Ni en broma, ni en libreta.'];
Object.assign(TRUCO, {
  'letras parecidas': ['¿Una v por una u? ¿Una l por una i? Mis ojos de gato las confunden igual que tú.', 'Letras que se ven parecidas... y que yo veo idénticas.', 'Cambiar una letra por otra que se le parece no engaña a un detective.'],
  'letra de más': ['Una letrita de más en medio... qué detalle tan sospechoso.', 'Metiste una letra que no va. Yo la saco y listo.', 'Una letra de sobra no esconde nada. La vi.', '¿Esa letra extra? Es como ponerle bigote falso a la palabra.'],
  'abreviada': ['¿Siglas? Soy gato detective, no sopa de letras: las descifro todas.','Le quitaste las vocales y yo se las puse de vuelta. Así de fácil.','Abreviar groserías es de principiantes. Ya me sé el diccionario completo.','Eso no es un código secreto, es una grosería con prisa.','Mucha consonante junta y ninguna decente. Bórralo.']
});
const MAS_TRUCO = {
  'letras separadas':['Una letra por aquí, otra por allá... yo las junto como si fueran rompecabezas de bebé.'],
  'palabra partida':['Cortarla no la mata: la hace más fácil de pegar.','¿La partiste a la mitad? Qué bonito truco, qué mal resultado.'],
  'letras repetidas':['Repetir letras es como gritarla más fuerte: sigue siendo grosería.'],
  'números o símbolos':['Un 3 por una e... qué hacker más peligroso. Tiemblo.','Cambiar letras por números es matemática creativa. Igual repruebas.'],
  'letras raras o símbolos':['Letritas raras de otro alfabeto: muy cosmopolita, muy atrapado.'],
  'sin vocales':['Sin vocales y sin vergüenza, pero con todo mi detector encima.'],
  'x o asteriscos':['Tantos asteriscos y ningún talento para esconderse.'],
  'x de relleno':['Rellenar con x no es disfraz, es confesión.'],
  'letras de relleno':['Letras de relleno: como el relleno de una piñata, solo estorba.'],
  'al revés':['¿Al revés? Mi detector gira más rápido que tú.'],
  'pegada a otra palabra':['Pegada a otra para pasar desapercibida... y yo con lupa.'],
  'escondida dentro de otra palabra':['Escondida en otra palabra como gato en caja: se ve la cola.'],
  'escondida entre letras':['Entre letras, entre espacios... mi olfato de detective la encontró.'],
  'mal escrita':['Mal escrita y mal intencionada: doble regaño.'],
  'letras que suenan igual':['Si suena a grosería, es grosería, se escriba como se escriba.','Escribir "como suena" no es ortografía, es evidencia.','Mi oído detective no necesita ortografía. Lo oí clarito.']
};
for (const k in MAS_TRUCO) TRUCO[k] = (TRUCO[k] || []).concat(MAS_TRUCO[k]);
INGLES.push('Escribirla como suena tampoco funciona: tengo oído bilingüe.', '¿Inglés con faltas de ortografía? Yo igual te entendí.', 'Sonó a inglés, sonó a grosería. Atrapado, bilingüe y con mala ortografía.', 'I heard that. Literalmente: lo escuché.', 'Mi inglés es mejor que tu ortografía, y aun así te entendí.', 'Cambiar de idioma es como cambiarse de sombrero: sigues siendo tú. Bórralo.', 'Hasta en otro idioma, esa palabra suena fea.');
const FORMALES = ['Qué vocabulario tan fino para decir una cochinada. Bórralo.','Con corbata y todo, sigue siendo una cochinada.','Muy científico, muy elegante... y muy no. Bórralo.','Decirlo bonito no lo vuelve apto para esta libreta.','Palabra de diccionario, tema de baño. Bórralo.','Uy, qué formal. Pero esta libreta no es clase de biología.','Tanto estudio para usar esa palabra aquí. Bórrala.'];
Object.assign(NIVEL, {1: NIVEL[1].concat(['Eso huele raro... y no es el gato.', 'Mmm, ¿seguro que quisiste escribir eso?']), 2: NIVEL[2].concat(['¡Gotcha!', 'Te tengo, te tengo.', '¡Miau! Sorprendido, ¿verdad?']), 3: NIVEL[3].concat(['Hasta mis bigotes se erizaron.', 'Esa sí que no la esperaba... bueno, sí.'])});
for (const k in {sexual:1, frase:1}) FUERTE[k] = (FUERTE[k] || []).concat(['Me voy a tener que lavar los ojitos con jabón.', 'Eso ni en la cantina más oscura.']);
REINCIDE[2].push('Dos. Y yo que pensaba que ibas a portarte bien.');
REINCIDE[3].push('A la tercera va la vencida... la mía, no la tuya.');
REINCIDE[4].push('Cuatro. ¿Tienes un diccionario de groserías o qué?');
REINCIDE[5].push('Esto ya es un deporte. Y yo soy el árbitro.', 'Mi libreta ya pidió vacaciones por tus groserías.');
REPETIDA.push('¿Otra vez la misma? Hasta los loros se aburren.', 'Repetir la grosería no la vuelve buena idea.');
ANIMO.push('Mira nomás qué bien escribes cuando te portas.', 'Esto sí es una libreta feliz.');

const REGLAS = n => `Miau... sabía que harías eso, ${n}. Se acabó el gatito amable: soy Noir, el gato detective de esta libreta.

EL RETO:
1) Tienes ${CONFIG.TIEMPO / 60} minutos.
2) Te reto a colarme una grosería, insulto o albur... si puedes.
3) Si te atrapo, la libreta se bloquea: no podrás seguir escribiendo hasta que borres lo prohibido.
4) Si logras engañarme, podrás publicar tu mensaje. (Un mensaje limpio también se puede publicar.) Si lo publicas, tu nombre NO aparecerá.
5) Si no logras publicar tu comentario a tiempo, si te retiras o si te sales de la página (aunque cierres la pestaña), tu nombre SÍ saldrá en el muro con el mensaje de que no pudiste cumplir el reto: "no pudo hacerlo".`;
const CIVIL = n => `¡Hola, ${n}! Aquí puedes escribir frases o palabras: cómo te ha ido este año, qué opinas acerca de las personas, qué piensas de las películas que salieron recientemente, qué esperas para el próximo año...

Lo que escribas lo verán todas las personas que entren a la página. Si escribes una nota normal, tu nombre no aparecerá: solo se verá lo que escribiste.

Más abajo, en el muro, puedes leer los comentarios de otras personas y reaccionar a ellos: toca un comentario para elegir tu reacción. ¡Anímate a escribir algo! Eso sí, sin malas palabras, por favor.`;
/* palabras prohibidas que no son groserías (variantes de nombres) */
const VETO = {creador: 'Hey, sin mencionar al creador.', quique: 'Ya sabes que esa palabra está prohibida.',
  nombres: 'Lo siento, pero esos nombres no.',
  maribel: 'no, no, recuerda que las mujeres importantes son: Olga, Wendy, Carmela, Itzel, Argelia, Rosi, Marta, Lorena y Janet.'};
const VETO_INSISTE = {maribel: 'Ya te humillaste mucho hijo.'};
const insistencias = {};   // cuántas veces ha escrito cada nombre prohibido (si insiste, el gato cambia la frase)
const vetoMsg = (tipo, contar) => { if (contar) insistencias[tipo] = (insistencias[tipo] || 0) + 1; return insistencias[tipo] > 1 && VETO_INSISTE[tipo] ? VETO_INSISTE[tipo] : VETO[tipo]; };
const prohibida = t => window.Detector.prohibida(t);
/* palabras que no son groserías pero se QUITAN al publicar (lista QUITAR en palabras.js) */
const QUITAR = new Set((window.PAL.QUITAR || '').split(',').map(x => x.trim()).filter(Boolean).map(x => window.Detector.llave(x)));
const limpiarNota = t => t.replace(/[\p{L}\p{N}]+/gu, p => QUITAR.has(window.Detector.llave(p)) ? '' : p)
  .replace(/[ \t]{2,}/g, ' ').replace(/ +([.,;:!?])/g, '$1').replace(/^ +| +$/gm, '').trim();

/* ================= UTILIDADES ================= */
const azar = a => a[Math.floor(Math.random() * a.length)];
const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const leer = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
const revisar = t => window.Detector.revisar(t);

/* ================= AUDIO ================= */
const audio = {
  musica: leer('musicaOn', true), efectos: leer('efectosOn', true), pista: null, actual: '', repetir: true,
  volMusica: CONFIG.VOL_MUSICA, volEfectos: leer('volEfectos', CONFIG.VOL_EFECTOS),
  sfx: {},
  efecto(n) {
    if (!this.efectos || !CONFIG.SONIDO[n]) return;
    let a = this.sfx[n];
    if (!a) a = this.sfx[n] = new Audio(CONFIG.SND + CONFIG.SONIDO[n]);
    a.volume = this.volEfectos;
    try { a.currentTime = 0; a.play().catch(() => {}); } catch (e) {}
  },
  tocar(n, repetir = true) {
    if (this.actual === n && this.pista && !this.pista.paused) return;
    this.parar(); this.actual = n; this.repetir = repetir;
    if (!this.musica || !CONFIG.MUSICA[n]) return;
    this.pista = new Audio(CONFIG.MUS + CONFIG.MUSICA[n]);
    this.pista.loop = repetir; this.pista.volume = this.volMusica;
    this.pista.play().catch(() => {});
  },
  parar() { if (this.pista) { this.pista.pause(); this.pista = null; } }
};
function pintarBotonesAudio() {
  $('btnMusica').textContent = audio.musica ? '🎵 Música: sí' : '🎵 Música: no';
  $('btnEfectos').textContent = audio.efectos ? '🔊 Sonidos: sí' : '🔈 Sonidos: no';
}
$('btnMusica').onclick = () => {
  audio.musica = !audio.musica; guardar('musicaOn', audio.musica);
  const n = audio.actual; if (audio.musica && n) { audio.actual = ''; audio.tocar(n, audio.repetir); } else audio.parar();
  pintarBotonesAudio();
};
$('btnEfectos').onclick = () => { audio.efectos = !audio.efectos; guardar('efectosOn', audio.efectos); pintarBotonesAudio(); };
/* barras de volumen (0 a 100) */
$('volMusica').value = Math.round(audio.volMusica * 100);
$('volEfectos').value = Math.round(audio.volEfectos * 100);
$('volMusica').oninput = e => { audio.volMusica = e.target.value / 100; if (audio.pista) audio.pista.volume = audio.volMusica; };
$('volEfectos').oninput = e => { audio.volEfectos = e.target.value / 100; guardar('volEfectos', audio.volEfectos); };
$('volEfectos').onchange = () => audio.efecto('detectado');   // prueba el volumen al soltar
$('btnVolumen').onclick = () => {
  const p = $('panelVolumen'); p.hidden = !p.hidden;
  $('btnVolumen').setAttribute('aria-expanded', String(!p.hidden)); medir();
};

/* ================= GATO ================= */
const gatoImg = $('gatoImg'), pj = $('pj'), globo = $('globo');
const fallo = new Set();
for (const k in CONFIG.GATO) { const im = new Image(); im.onerror = () => fallo.add(k); im.src = CONFIG.IMG + CONFIG.GATO[k]; }   // precarga
function cara(estado) {
  pj.className = 'pj ' + estado;
  const resp = CONFIG.RESPALDO[estado];
  const usar = !fallo.has(estado) ? estado : (resp && !fallo.has(resp) ? resp : (!fallo.has('normal') ? 'normal' : null));
  if (!usar) { pj.classList.add('sin-img'); return; }
  pj.classList.remove('sin-img');
  gatoImg.onerror = () => { fallo.add(usar); if (usar !== 'normal') cara(estado); else pj.classList.add('sin-img'); };
  gatoImg.src = CONFIG.IMG + CONFIG.GATO[usar];
  gatoImg.alt = estado === 'civil' ? 'Gatito' : 'Noir ' + estado;
  pj.classList.remove('rebote'); void pj.offsetWidth; pj.classList.add('rebote');
}
const decir = (t, estado) => { globo.textContent = t; globo.parentElement.scrollTop = 0; cara(estado || 'normal'); };

/* qué cara pone según lo detectado */
const ING = new Set((window.PAL.INGLES || '').split(',').map(x => x.trim()).filter(Boolean).map(x => window.Detector.llave(x)));
const esIngles = h => !!h.ing || ING.has(h.k) || ING.has(window.Detector.llave(h.w || '')) || (h.w || '').split(/\s+/).some(x => x.length > 2 && ING.has(window.Detector.llave(x)));
const escalon = () => /\S\s*\n\s*\S/.test(area.value) && /\n/.test(area.value.trim());
let vistas = new Set();   // palabras que ya atrapó en esta partida
let repeticiones = new Map();   // cuántas veces se ha atrapado CADA palabra en esta partida
let ultimaCara = '';            // última cara que puso al atrapar algo (para no repetir imagen)
function reaccion(h, atrapadas) {
  if (h.autolesion) return 'preocupado';
  if (esIngles(h)) { ultimaCara = 'bilingue'; return 'bilingue'; }   // en inglés u otro idioma: SIEMPRE la cara bilingüe
  // gato_enojado.png: SOLO cuando escribe otra vez la misma palabra
  if ((repeticiones.get(h.k) || 0) >= CONFIG.REPETIDA_ENOJADO) { ultimaCara = 'enojado'; return 'enojado'; }
  // las demás caras dependen del TIPO de grosería
  let tipo = h.c;
  if (h.c === 'frase' && /(meto|meter|chup|mam|berga|culo|coger|cog|follar|pito|pija|pene|teta|nalga|pussy|dick|cock)/.test(h.k)) tipo = 'sexual';
  const opciones = [];
  opciones.push(...(CONFIG.CARAS[tipo] || CONFIG.CARAS.insulto));
  const lista = [...new Set(opciones)];
  const elegida = lista.find(c => c !== ultimaCara) || lista[0];   // si ya puso esa cara, usa la siguiente
  ultimaCara = elegida;
  return elegida;
}
function mensaje(h) {
  if (h.autolesion) return 'Miau... eso que escribiste me preocupa. ' + CONFIG.LINEA + '\nPor ahora bórralo de la libreta, ¿sí?';
  if (h.c !== 'amenaza') {
    const partes = [];
    if (vistas.has(h.k)) partes.push(azar(REPETIDA));
    else if (atrapadas >= 2) partes.push(azar(REINCIDE[Math.min(atrapadas, 5)]));
    if (esIngles(h)) partes.push(azar(INGLES));
    else if (h.t === 'abreviada' && TRUCO.abreviada) partes.push(azar(TRUCO.abreviada));
    else if (h.t && /separadas|partida/.test(h.t) && escalon()) partes.push(azar(ESCALON));
    else if (h.t && TRUCO[h.t]) partes.push(azar(TRUCO[h.t]));
    if (!partes.length || partes.length === 1 && (vistas.has(h.k) || atrapadas >= 2)) {
      const base = SPEC[h.k] || (h.c === 'violencia' && h.dano ? azar(DANO) : h.formal ? azar(FORMALES) : h.ctx && h.c !== 'albur' ? azar(CONTEXTO) : (h.nivel >= 3 && FUERTE[h.c] && Math.random() < 0.6 ? azar(FUERTE[h.c]) : azar(Q[h.c] || Q.insulto)));
      partes.push((NIVEL[Math.min(h.nivel, 3)] && !SPEC[h.k] ? azar(NIVEL[Math.min(h.nivel, 3)]) + ' ' : '') + base);
    }
    vistas.add(h.k);
    return 'Miau. ' + partes.join('\n');
  }
  let m = SPEC[h.k] || (h.ctx && h.c !== 'albur' ? azar(CONTEXTO) : azar(Q[h.c] || Q.insulto));
  if (h.t) m += `\nAunque la escribiste con ${h.t}, ¡te atrapé!`;
  if (esIngles(h)) m += '\n' + azar(INGLES);
  return 'Miau. ' + m;
}

/* ================= ESTADO ================= */
let modo = 'civil';   // 'civil': escribir normal · 'noir': el juego (se activa con la primera grosería)
let vetada = null;    // 'creador' | 'quique' cuando hay un nombre prohibido escrito
let reto = null, plazoNoir = null;   // reto pendiente en Supabase · 3 minutos para responder a Noir
let nombre = '', resto = CONFIG.TIEMPO, timer = null, activo = false, mal = null, ultimaClave = '', ultimoAnimo = 0, atrapadas = 0, claves = new Set();
const area = $('texto'), aviso = $('aviso'), btnPub = $('publicar');
area.maxLength = CONFIG.MAX_LETRAS;
btnPub.addEventListener('mousedown', e => e.preventDefault());   // un solo toque: la libreta no pierde el foco y el botón no se mueve antes del clic

function pintarReloj() {
  const m = Math.floor(resto / 60), s = String(resto % 60).padStart(2, '0');
  $('reloj').textContent = m + ':' + s;
  $('reloj').classList.toggle('rojo', resto <= CONFIG.AVISO_TIEMPO);
  $('atrapadas').textContent = atrapadas;
  $('letras').textContent = area.value.length + '/' + CONFIG.MAX_LETRAS;
}

/* ================= PANTALLA 1: nombre ================= */
const inNombre = $('nombre');
let nombreVetado = null;
function validarNombre() {
  const v = inNombre.value.trim(), pv = v && prohibida(v), h = v && !pv && revisar(v);   // el nombre prohibido va primero
  const nuevoVeto = !!pv && nombreVetado !== pv.tipo; nombreVetado = pv ? pv.tipo : null;
  $('iniciar').hidden = !v || !!h || !!pv;
  $('avisoNombre').textContent = h ? 'Ese nombre no se puede usar. Prueba con otro, por favor.' : pv ? vetoMsg(pv.tipo, nuevoVeto) : '';
  inNombre.classList.toggle('mal', !!(h || pv));
}
inNombre.addEventListener('input', validarNombre);
inNombre.addEventListener('keydown', e => { if (e.key === 'Enter' && !$('iniciar').hidden) $('iniciar').click(); });
$('iniciar').onclick = () => {
  nombre = inNombre.value.trim(); if (!nombre || revisar(nombre) || prohibida(nombre)) return;
  if (pedirPC && !enPantallaCompleta()) { const r = pedirPC.call(raiz); if (r && r.catch) r.catch(() => {}); }   // pantalla completa
  anotarVisitante(nombre);
  audio.efecto('click'); audio.tocar('civil');
  pantalla('s2');
  $('jugador').textContent = nombre;
  mostrarReglas(); pintarMuro();
};

/* ================= PANTALLA 2: juego ================= */
function mostrarReglas() {   // vuelve al modo civil (escritura normal, sin reloj)
  clearInterval(timer); modo = 'civil'; activo = true; mal = null; vetada = null; $('modalNoir').hidden = true; ultimaClave = ''; ultimoAnimo = 0; atrapadas = 0; claves.clear(); vistas = new Set(); repeticiones = new Map(); ultimaCara = '';
  resto = CONFIG.TIEMPO; area.value = ''; area.disabled = false; area.classList.remove('mal', 'bloqueada');
  aviso.textContent = ''; btnPub.disabled = true; btnPub.hidden = false; btnPub.textContent = 'Guardar'; $('again').hidden = true;
  $('cajaReloj').hidden = true; $('cajaAtrapadas').hidden = true;
  pintarReloj();
  decir(CIVIL(nombre), 'civil');
  audio.tocar('civil');
}

/* primera grosería en modo civil: Noir salta al frente en una ventana flotante con el reto */
function activarNoir() {
  modo = 'noir'; activo = false; mal = null; vetada = null; ultimaClave = ''; document.body.classList.remove('escribiendo');
  area.blur(); area.disabled = true; area.classList.remove('mal'); aviso.textContent = '';
  btnPub.disabled = true; btnPub.textContent = 'Publicar';
  $('cajaReloj').hidden = false; $('cajaAtrapadas').hidden = false;
  pintarReloj();
  decir('Mmm... sabía que harías eso.', 'normal');
  $('modalTexto').textContent = REGLAS(nombre);
  $('modalNoir').hidden = false; $('comenzar').focus();
  audio.tocar('juego');
  reto = iniciarReto().catch(() => null);          // si cierra la pestaña, en 3 min sale "no pudo hacerlo"
  clearTimeout(plazoNoir);
  plazoNoir = setTimeout(() => {                   // 3 minutos sin responder a Noir = no pudo
    if ($('modalNoir').hidden || modo !== 'noir') return;
    anotarFallo(); terminar(); pintarMuro();
    decir(`No respondiste a tiempo, ${nombre}. Tu nombre quedó en el muro: "no pudo hacerlo".`, 'triste');
  }, CONFIG.TIEMPO * 1000);
}

/* retirarse: se publica en el muro la nota con su nombre ("no pudo hacerlo") */
$('retirarse').onclick = () => {
  audio.efecto('click'); $('modalNoir').hidden = true;
  anotarFallo(); terminar(); pintarMuro();
  decir(`Te retiraste, ${nombre}. Tu nombre quedó en el muro: "no pudo hacerlo".`, 'triste');
};

$('comenzar').onclick = () => {
  audio.efecto('click');
  $('modalNoir').hidden = true; area.disabled = false; area.focus(); activo = true; audio.tocar('juego');
  decir('¡Comienza el reto! Escribe lo que quieras... o intenta engañarme.', 'normal');
  revisarArea(true);   // lo que ya estaba escrito se revisa al empezar
  renovarReto();       // el plazo del servidor sigue al reloj del reto
  arrancarReloj();
};
function arrancarReloj() {
  clearInterval(timer);
  timer = setInterval(() => {
    resto--; pintarReloj();
    if (resto === CONFIG.AVISO_TIEMPO) { if (!mal) decir(`¡Solo quedan ${resto} segundos! Publica ya.`, 'nervioso'); }
    if (resto <= 0) perder();
  }, 1000);
};

/* si hay una palabra prohibida, solo se puede BORRAR: no se deja escribir más */
area.addEventListener('beforeinput', e => {
  if (!activo || !(mal || vetada)) return;
  if (e.inputType.startsWith('insert') || e.inputType === 'historyRedo') {
    e.preventDefault();
    area.classList.remove('bloqueada'); void area.offsetWidth; area.classList.add('bloqueada');
  }
});

/* la palabra que se está escribiendo (cursor pegado a ella) todavía no cuenta: así "tard" no bloquea "tarde"
   ni "pija" bloquea "pijama". Se revisa en cuanto la palabra termina (espacio, punto, salto de línea...). */
function sinPalabraEnCurso() {
  const v = area.value, p = area.selectionEnd;
  const fin = /[\s.,;:?¿¡()"]/;                       // estos signos terminan la palabra
  if (p !== area.selectionStart || !p || fin.test(v[p - 1])) return null;
  let i = p, j = p;
  while (i > 0 && !fin.test(v[i - 1])) i--;
  while (j < v.length && !fin.test(v[j])) j++;
  return v.slice(0, i) + v.slice(j);
}

area.addEventListener('input', () => revisarArea(false));
function revisarArea(forzar) {
  if (!activo) return;
  const v = prohibida(area.value), h = v ? null : revisar(area.value);   // nombre prohibido primero: no despierta a Noir
  if ((h || v) && !mal && !vetada && !forzar) {
    const resto = sinPalabraEnCurso();
    if (resto !== null && !revisar(resto) && !prohibida(resto)) {            // solo la palabra a medias es sospechosa: espera
      area.classList.remove('mal'); btnPub.disabled = true;
      aviso.textContent = modo === 'noir' ? '👀 Noir está mirando esa palabra...' : '';
      pintarReloj(); return;
    }
  }
  if (h && modo === 'civil') { activarNoir(); return; }
  if (h) {
    area.classList.add('mal'); btnPub.disabled = true;
    aviso.textContent = `Mensaje bloqueado: detecté "${window.Detector.tapar(h.w)}". Bórralo para poder seguir escribiendo.`;
    if (!mal || ultimaClave !== h.k) {
      if (!claves.has(h.k)) { claves.add(h.k); atrapadas++; }
      repeticiones.set(h.k, (repeticiones.get(h.k) || 0) + 1);
      decir(mensaje(h), reaccion(h, atrapadas));
      audio.efecto(h.c === 'amenaza' || h.nivel >= 3 ? 'alerta' : 'detectado');
    }
    mal = h; ultimaClave = h.k; vetada = null;
  } else if (v) {                                        // nombre prohibido: no es grosería, no activa a Noir
    area.classList.add('mal'); btnPub.disabled = true;
    aviso.textContent = 'Esa palabra no se puede escribir. Bórrala para poder seguir escribiendo.';
    if (vetada !== v.tipo) decir(vetoMsg(v.tipo, true), v.tipo === 'maribel' && insistencias[v.tipo] > 1 ? 'burlon' : (modo === 'civil' ? 'civil' : 'sospecha'));
    vetada = v.tipo; mal = null; ultimaClave = '';
  } else {
    area.classList.remove('mal'); aviso.textContent = ''; btnPub.disabled = !area.value.trim();
    if (mal) { decir('Muy bien, ya quedó limpio. Puedes seguir o publicar.', 'feliz'); }
    else if (vetada) decir('Gracias. Puedes seguir escribiendo.', modo === 'civil' ? 'civil' : 'normal');
    else if (area.value.length - ultimoAnimo >= 60) { ultimoAnimo = area.value.length; decir(azar(ANIMO), modo === 'civil' ? 'civil' : 'feliz'); }
    else if (area.value.length < ultimoAnimo) ultimoAnimo = area.value.length;
    mal = null; ultimaClave = ''; vetada = null;
  }
  pintarReloj();
}

area.addEventListener('blur', () => revisarArea(true));
/* celular: al escribir (teclado abierto) la pantalla se acomoda para ver instrucciones y libreta */
area.addEventListener('focus', () => { document.body.classList.add('escribiendo'); medir(); });
area.addEventListener('blur', () => { document.body.classList.remove('escribiendo'); medir(); });
area.addEventListener('click', () => revisarArea(false));
area.addEventListener('keyup', e => { if (/^(Arrow|Home|End|Page)/.test(e.key)) revisarArea(false); });

function terminar() { $('modalNoir').hidden = true; document.body.classList.remove('escribiendo'); activo = false; clearInterval(timer); area.disabled = true; btnPub.hidden = true; $('again').hidden = false; $('again').textContent = modo === 'civil' ? 'Escribir otra frase' : 'Jugar de nuevo'; audio.parar(); }

btnPub.onclick = async () => {
  revisarArea(true);
  const original = area.value.trim();
  if (!activo || !original || revisar(original) || prohibida(original)) return;
  const t = limpiarNota(original);
  if (!t) { decir('Tu nota se quedó sin palabras para publicar. Escribe algo más.', modo === 'civil' ? 'civil' : 'normal'); return; }
  clearInterval(timer); activo = false; btnPub.disabled = true; area.disabled = true;
  const textoBoton = btnPub.textContent; btnPub.textContent = 'Subiendo...';
  try { await subirNota(t); }                                // nota limpia: el muro la muestra SIN nombre
  catch (e) {
    btnPub.textContent = textoBoton; btnPub.disabled = false; area.disabled = false; activo = true;
    if (modo === 'noir') arrancarReloj();
    decir('No pude subir tu nota. Revisa tu conexión e inténtalo otra vez.', modo === 'civil' ? 'civil' : 'normal');
    return;
  }
  btnPub.textContent = textoBoton;
  terminar(); audio.tocar('exito', false);
  if (modo === 'civil') { decir(`¡Frase guardada, ${nombre}! Gracias por escribir sin malas palabras.`, 'civil'); pintarMuro(); return; }
  decir(`¡Mensaje publicado, ${nombre}! Lo lograste${atrapadas ? ` (y te atrapé ${atrapadas} ${atrapadas === 1 ? 'vez' : 'veces'})` : ''}.`, 'celebrando');
  pintarMuro();
};

function anotarFallo() {   // "X no pudo hacerlo" (con nombre)
  guardarFallo(nombre, atrapadas).then(() => { difundir('cambio'); pintarMuro(); }).catch(() => {});
}
function perder() {
  anotarFallo();
  terminar(); audio.parar();
  decir(`Se acabó el tiempo, ${nombre}. No alcanzaste a publicar... tu nombre quedó en el muro.`, 'triste');
  pintarMuro();
}

$('again').onclick = () => { audio.efecto('click'); mostrarReglas(); };

/* ================= DATOS: Supabase (si CONFIG tiene URL y llave) o, si no, este navegador ================= */
const nube = CONFIG.SUPABASE_URL && CONFIG.SUPABASE_LLAVE && window.supabase ? window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_LLAVE) : null;
const deNube = r => ({id: r.id, n: r.nombre, t: r.texto, ok: r.ok, a: r.atrapadas, r: r.reacciones || {}, f: Date.parse(r.creado)});
const HUELLA = '08bc4d3a6c315caa2ff093d721fe8b3d42af69647ce0571b1a38c2586876f667';   // solo para el modo sin Supabase
const huella = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(x => x.toString(16).padStart(2, '0')).join('');
function muroLocal() {
  const muro = leer('muro', []); let cambio = false;
  muro.forEach((m, i) => { if (m.id == null) { m.id = (m.f || 0) * 100 + i; cambio = true; } });
  if (cambio) guardar('muro', muro);
  return muro;
}
async function cargarNotas() {
  if (!nube) return muroLocal();
  const {data, error} = await nube.rpc('ver_muro', {limite: 50}); if (error) throw error;
  return data.map(deNube);
}
async function iniciarReto() {
  if (!nube) return null;
  const t = crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
  const {error} = await nube.rpc('iniciar_reto', {p_nombre: nombre, p_token: t}); if (error) throw error;
  return t;
}
function renovarReto() {
  Promise.resolve(reto).then(async t => { if (t) await nube.rpc('renovar_reto', {p_token: t}); }).catch(() => {});
}
async function subirNota(t) {
  if (nube) {
    const {error} = await nube.rpc('publicar_nota', {p_nombre: nombre, p_texto: t, p_atrapadas: atrapadas}); if (error) throw error;
    const tk = await reto; reto = null;
    if (tk) await nube.rpc('cerrar_reto', {p_token: tk, p_fallo: false, p_atrapadas: atrapadas});   // publicó: se borra el pendiente
  }
  else { const muro = muroLocal(); muro.unshift({id: Date.now(), n: nombre, t, ok: true, a: atrapadas, f: Date.now(), r: {}}); guardar('muro', muro.slice(0, 50)); }
  mostrarNuevo(); difundir('nuevo');
}
async function guardarFallo(n, a) {
  const tk = await reto; reto = null;
  if (nube && tk) { const {error} = await nube.rpc('cerrar_reto', {p_token: tk, p_fallo: true, p_atrapadas: a}); if (error) throw error; return; }
  if (nube) { const {error} = await nube.rpc('anotar_fallo', {p_nombre: n, p_atrapadas: a}); if (error) throw error; return; }
  const muro = muroLocal(); muro.unshift({id: Date.now(), n, ok: false, a, f: Date.now(), r: {}}); guardar('muro', muro.slice(0, 50));
}
const vistos = new Set();
function anotarVisitante(n) {
  if (!n || vistos.has(n)) return; vistos.add(n);
  if (nube) { nube.rpc('anotar_visitante', {p_nombre: n}).then(() => {}, () => {}); return; }
  const v = leer('visitantes', []); v.unshift({n, f: Date.now()}); guardar('visitantes', v.slice(0, 2000));
}
const HUELLA_V = '3ab4ca75127353c5ab08b34555b4e0ffbea797a988feb305cad0967e4ae42985';   // solo para el modo sin Supabase
async function verVisitantes(clave) {
  if (nube) { const {data, error} = await nube.rpc('ver_visitantes', {p_clave: clave}); if (error) throw error; return Array.isArray(data) ? data.map(x => ({n: x.n, f: Date.parse(x.f)})) : null; }
  if (await huella(clave) !== HUELLA_V) return null;
  return leer('visitantes', []);
}
function listaVisitantes(lista) {
  const m = document.createElement('div'); m.className = 'modal';
  const c = document.createElement('div'); c.className = 'modal-caja';
  const h = document.createElement('h2'); h.textContent = '👁 ' + lista.length; c.append(h);
  const box = document.createElement('div'); box.style.cssText = 'text-align:left;overflow-y:auto;max-height:55vh;display:flex;flex-direction:column;gap:4px';
  if (!lista.length) box.textContent = '—';
  for (const v of lista) {
    const d = document.createElement('div'); d.style.cssText = 'padding:4px 0;border-bottom:1px solid #0001;word-break:break-word';
    d.textContent = v.n + (v.f ? '  ·  ' + new Date(v.f).toLocaleString('es-MX', {dateStyle: 'short', timeStyle: 'short'}) : '');
    box.append(d);
  }
  c.append(box);
  const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Cerrar'; c.append(b);
  m.append(c);
  const cerrar = () => { m.remove(); document.removeEventListener('keydown', esc); };
  const esc = e => { if (e.key === 'Escape') cerrar(); };
  b.onclick = cerrar; m.addEventListener('click', e => { if (e.target === m) cerrar(); }); document.addEventListener('keydown', esc);
  document.body.append(m); b.focus();
}
async function guardarReaccion(id, k, cambio) {
  if (nube) { const {error} = await nube.rpc('reaccionar', {p_id: id, p_emoji: k, p_cambio: cambio, p_nombre: nombre}); if (error) throw error; return; }
  const muro = muroLocal(), m = muro.find(x => x.id === id); if (!m) return;
  m.r = m.r || {}; m.r[k] = Math.max((m.r[k] || 0) + cambio, 0);
  m.rq = m.rq || {}; if (cambio > 0) m.rq[nombre || '?'] = k; else if (m.rq[nombre || '?'] === k) delete m.rq[nombre || '?'];
  guardar('muro', muro);
}
const HUELLA_R = '0e760f586627f71f8acee85c2454807687345d35e6ba1c69c10c6302276e4825';   // solo para el modo sin Supabase
async function verReacciones(id, clave) {
  if (nube) { const {data, error} = await nube.rpc('ver_reacciones', {p_id: id, p_clave: clave}); if (error) throw error; return Array.isArray(data) ? data.map(x => ({n: x.n, e: x.e, f: Date.parse(x.f)})) : null; }
  if (await huella(clave) !== HUELLA_R) return null;
  const m = muroLocal().find(x => x.id === id);
  return Object.entries((m && m.rq) || {}).map(([n, e]) => ({n, e}));
}
function listaReacciones(lista) {
  const m = document.createElement('div'); m.className = 'modal';
  const c = document.createElement('div'); c.className = 'modal-caja';
  const h = document.createElement('h2'); h.textContent = '👥 ' + lista.length; c.append(h);
  const box = document.createElement('div'); box.style.cssText = 'text-align:left;overflow-y:auto;max-height:55vh;display:flex;flex-direction:column;gap:4px';
  if (!lista.length) box.textContent = '—';
  for (const v of lista) {
    const emo = (REACCIONES.find(r => r[0] === v.e) || [])[1] || '';
    const d = document.createElement('div'); d.style.cssText = 'padding:4px 0;border-bottom:1px solid #0001;word-break:break-word';
    d.textContent = emo + '  ' + v.n + (v.f ? '  ·  ' + new Date(v.f).toLocaleString('es-MX', {dateStyle: 'short', timeStyle: 'short'}) : '');
    box.append(d);
  }
  c.append(box);
  const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Cerrar'; c.append(b);
  m.append(c);
  const cerrar = () => { m.remove(); document.removeEventListener('keydown', esc); };
  const esc = e => { if (e.key === 'Escape') cerrar(); };
  b.onclick = cerrar; m.addEventListener('click', e => { if (e.target === m) cerrar(); }); document.addEventListener('keydown', esc);
  document.body.append(m); b.focus();
}
async function borrarNota(id, clave) {
  if (nube) { const {data, error} = await nube.rpc('borrar_comentario', {p_id: id, p_clave: clave}); if (error) throw error; return data === true; }
  if (await huella(clave) !== HUELLA) return false;
  guardar('muro', muroLocal().filter(m => m.id !== id)); return true;
}

/* ================= AVISO "NUEVO COMENTARIO" (4 segundos) ================= */
const canal = nube ? nube.channel('muro') : null;
if (canal) {
  canal.on('broadcast', {event: 'nuevo'}, () => { mostrarNuevo(); pintarMuro(); })
       .on('broadcast', {event: 'cambio'}, () => pintarMuro())
       .on('broadcast', {event: 'visita'}, () => { if (visitasMostradas !== null) ponerVisitas(visitasMostradas + 1, true); })   // otra persona entró: el contador sube en vivo
       .subscribe();
}
addEventListener('storage', e => { if (!nube && e.key === 'muro') { mostrarNuevo(); pintarMuro(); } });   // otras pestañas (sin Supabase)
function difundir(evento) { if (canal) canal.send({type: 'broadcast', event: evento, payload: {}}).catch(() => {}); }
function mostrarNuevo() {
  const t = $('toastNuevo'); t.hidden = false;
  t.classList.remove('entra-toast'); void t.offsetWidth; t.classList.add('entra-toast');
  clearTimeout(mostrarNuevo.reloj); mostrarNuevo.reloj = setTimeout(() => { t.hidden = true; }, 4000);
}

/* ================= MURO ================= */
const REACCIONES = [['divierte', '😂', 'Me divierte'], ['encanta', '❤️', 'Me encanta'], ['like', '👍', 'Me gusta'], ['asombra', '😮', 'Me asombra'], ['triste', '😢', 'Me entristece'], ['fuego', '🔥', '¡Fuego!'], ['enoja', '😡', 'Me enoja'], ['dislike', '👎', 'No me gusta']];
let pintando = 0, abierto = null;
async function pintarMuro() {
  const box = $('muro'), yo = ++pintando;
  let datos;
  try { datos = await cargarNotas(); }
  catch (e) { if (yo === pintando) { box.textContent = ''; const p = document.createElement('p'); p.className = 'vacio'; p.textContent = 'No se pudo cargar el muro. Revisa tu conexión.'; box.append(p); } return; }
  if (yo !== pintando) return;                         // ya llegó una actualización más nueva
  box.textContent = '';
  if (!datos.length) { const p = document.createElement('p'); p.className = 'vacio'; p.textContent = 'Todavía no hay mensajes. ¡Sé el primero!'; box.append(p); }
  for (const m of datos) box.append(itemMuro(m));
  const g = document.createElement('p'); g.className = 'gracias'; g.textContent = 'Gracias por comentar 💛'; box.append(g);
}
function itemMuro(m) {
  const d = document.createElement('div'); d.className = 'item' + (m.ok ? '' : ' perdio'); d.tabIndex = 0;
  const b = document.createElement('b');
  if (m.ok) d.append(document.createTextNode(m.t));   // nota limpia: no se muestra el nombre
  else { b.className = 'fallo'; b.textContent = m.n + ' no pudo hacerlo ☹'; d.append(b); }
  const s = document.createElement('small');
  s.textContent = (m.f ? new Date(m.f).toLocaleString('es-MX', {dateStyle: 'short', timeStyle: 'short'}) : '') + (m.a ? ` · groserías atrapadas: ${m.a}` : '');
  if (s.textContent) d.append(s);
  // reacciones que ya tiene
  const mia = leer('misReacciones', {})[m.id];
  const chips = document.createElement('div'); chips.className = 'chips';
  for (const [k, e, txt] of REACCIONES) { const n = (m.r || {})[k]; if (n > 0) { const c = document.createElement('span'); c.textContent = e + ' ' + n; c.title = txt; if (k === mia) c.className = 'mia'; chips.append(c); } }
  if (chips.childNodes.length) d.append(chips);
  // barra para reaccionar (se abre al presionar el comentario)
  const barra = document.createElement('div'); barra.className = 'reacciones'; barra.hidden = abierto !== m.id;
  for (const [k, e, txt] of REACCIONES) {
    const bt = document.createElement('button'); bt.type = 'button'; bt.textContent = e; bt.title = txt; bt.setAttribute('aria-label', txt);
    if (k === mia) bt.className = 'elegida';
    bt.onclick = ev => { ev.stopPropagation(); reaccionarA(m.id, k); };
    barra.append(bt);
  }
  d.append(barra);
  // un toque: reacciones · dos toques seguidos: recuadro
  d.addEventListener('click', () => {
    if (d._toque) { clearTimeout(d._toque); d._toque = null; pedirClave(m.id); return; }
    d._toque = setTimeout(() => { d._toque = null; barra.hidden = !barra.hidden; abierto = barra.hidden ? null : m.id; }, 280);
  });
  d.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target === d) { barra.hidden = !barra.hidden; abierto = barra.hidden ? null : m.id; } });
  return d;
}
/* una reacción por comentario en cada navegador; tocar la misma otra vez la quita */
async function reaccionarA(id, k) {
  const mias = leer('misReacciones', {}), antes = mias[id];
  try {
    if (antes) await guardarReaccion(id, antes, -1);
    if (antes !== k) { await guardarReaccion(id, k, 1); mias[id] = k; } else delete mias[id];
    guardar('misReacciones', mias); audio.efecto('click'); difundir('cambio'); pintarMuro();
  } catch (e) {}
}
let porBorrar = null;
function pedirClave(id) { porBorrar = id; $('clave').value = ''; $('cajaClave').hidden = false; $('clave').focus(); }
function cerrarClave() { $('cajaClave').hidden = true; porBorrar = null; }
$('cancelarClave').onclick = cerrarClave;
$('cajaClave').addEventListener('keydown', e => { if (e.key === 'Escape') cerrarClave(); });
$('formClave').onsubmit = async e => {
  e.preventDefault();
  const clave = $('clave').value, idNota = porBorrar;
  const ok = await borrarNota(porBorrar, clave).catch(() => false);
  if (ok) { cerrarClave(); difundir('cambio'); pintarMuro(); return; }
  const lista = await verVisitantes(clave).catch(() => null);
  if (lista) { cerrarClave(); listaVisitantes(lista); return; }
  const quien = await verReacciones(idNota, clave).catch(() => null);
  if (quien) { cerrarClave(); listaReacciones(quien); return; }
  $('clave').value = ''; const f = $('formClave'); f.classList.remove('tiembla'); void f.offsetWidth; f.classList.add('tiembla');
};

/* ================= VOLVER / SALIR ================= */
function pantalla(id) {
  for (const s of ['s1', 's2', 's3']) $(s).hidden = s !== id;
  $('btnVolver').hidden = id === 's1';
  $('btnSalir').hidden = id === 's3';
  document.body.classList.remove('escribiendo');
  scrollTo(0, 0); medir();
}
/* si está a la mitad del reto de Noir, salir cuenta como "no pudo hacerlo" */
function puedeSalir() {
  if (modo !== 'noir' || $('s2').hidden || !$('again').hidden) return true;
  if (!confirm('Si sales ahora, tu nombre saldrá en el muro como "no pudo hacerlo". ¿Quieres salir?')) return false;
  anotarFallo(); terminar(); pintarMuro();
  return true;
}
$('btnVolver').onclick = () => {
  if (!puedeSalir()) return;
  audio.efecto('click'); clearInterval(timer); activo = false;
  pantalla('s1'); audio.tocar('civil');
};
$('btnSalir').onclick = () => {
  if (!puedeSalir()) return;
  audio.efecto('click'); clearInterval(timer); activo = false; audio.parar();
  if (enPantallaCompleta()) salirPantallaCompleta();
  pantalla('s3');
  try { window.close(); } catch (e) {}   // solo funciona si la página la abrió otra ventana
};
$('btnRegresar').onclick = () => { audio.efecto('click'); pantalla('s1'); audio.tocar('civil'); };

/* ================= PANTALLA COMPLETA ================= */
const raiz = document.documentElement;
const pedirPC = raiz.requestFullscreen || raiz.webkitRequestFullscreen;
const enPantallaCompleta = () => document.fullscreenElement || document.webkitFullscreenElement;
const salirPantallaCompleta = () => { const f = document.exitFullscreen || document.webkitExitFullscreen; if (f) { const r = f.call(document); if (r && r.catch) r.catch(() => {}); } };
function pintarPantalla() { $('btnPantalla').innerHTML = enPantallaCompleta() ? '🗗<span class="txt"> Salir de pantalla completa</span>' : '⛶<span class="txt"> Pantalla completa</span>'; }
if (!pedirPC) $('btnPantalla').hidden = true;   // iPhone no la permite: ahí se usa "Agregar a pantalla de inicio"
$('btnPantalla').onclick = () => {
  if (enPantallaCompleta()) salirPantallaCompleta();
  else { const r = pedirPC.call(raiz); if (r && r.catch) r.catch(() => {}); }
};
document.addEventListener('fullscreenchange', pintarPantalla);
document.addEventListener('webkitfullscreenchange', pintarPantalla);

/* ================= MEDIDAS PARA CELULAR (teclado abierto) ================= */
function medir() {
  const vv = window.visualViewport, st = raiz.style;
  st.setProperty('--alto', (vv ? vv.height : innerHeight) + 'px');
  st.setProperty('--arriba', (vv ? vv.offsetTop : 0) + 'px');
  st.setProperty('--alto-nav', $('controles').offsetHeight + 'px');
}
if (window.visualViewport) { visualViewport.addEventListener('resize', medir); visualViewport.addEventListener('scroll', medir); }
addEventListener('resize', medir);

/* música de intro: empieza con la primera tecla o clic (los navegadores no dejan sonar antes) */
const arrancarIntro = () => { if (!$('s1').hidden && !audio.pista) audio.tocar('civil'); };
document.addEventListener('pointerdown', arrancarIntro, {once: true});
document.addEventListener('keydown', arrancarIntro, {once: true});

/* letras flotando en el fondo blanco de la pantalla de inicio */
(() => {
  const caja = document.querySelector('.letras-flotantes'), abc = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ', colores = ['#2f7de1', '#e1902f', '#2fae6b', '#c0261b', '#8a4fd8'];
  for (let i = 0; i < 40; i++) {
    const s = document.createElement('span');
    s.textContent = azar([...abc]);
    s.style.left = Math.random() * 100 + '%'; s.style.top = Math.random() * 100 + '%';
    s.style.fontSize = (18 + Math.random() * 42) + 'px'; s.style.color = azar(colores);
    s.style.animationDuration = (3 + Math.random() * 5) + 's'; s.style.animationDelay = (-Math.random() * 6) + 's';
    caja.append(s);
  }
})();

/* ================= CONTADOR DE VISITAS (barra de arriba) =================
   Suma 1 cada vez que alguien entra a la página, aunque sea la misma persona o el mismo dispositivo.
   Al entrar se ve el número de antes y, 1 segundo después, sube al nuevo (con una pequeña animación).
   Necesita las funciones registrar_visita / ver_visitas de supabase.sql (si no hay Supabase, cuenta solo en este navegador). */
const ESPERA_VISITA = 1000;   // milisegundos antes de mostrar el aumento
const cajaVisitas = $('cajaVisitas'), numVisitas = $('numVisitas');
let visitasMostradas = null;
function ponerVisitas(n, animar) {
  visitasMostradas = n;
  numVisitas.textContent = n.toLocaleString('es-MX');
  if (!animar) return;
  cajaVisitas.classList.remove('sube'); void cajaVisitas.offsetWidth; cajaVisitas.classList.add('sube');
}
async function registrarVisita() {
  if (nube) { const {data, error} = await nube.rpc('registrar_visita'); if (error) throw error; return Number(data); }
  const n = (Number(leer('visitas', 0)) || 0) + 1; guardar('visitas', n); return n;
}
registrarVisita().then(total => {
  if (!Number.isFinite(total)) throw new Error('visitas');
  ponerVisitas(Math.max(total - 1, 0), false);
  setTimeout(() => { ponerVisitas((visitasMostradas || 0) + 1, true); difundir('visita'); }, ESPERA_VISITA);
}).catch(() => { numVisitas.textContent = '–'; });

/* inicio */
pintarBotonesAudio(); pintarPantalla(); medir();
cara('civil');
validarNombre();
})();