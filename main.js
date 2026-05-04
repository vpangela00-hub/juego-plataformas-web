//  CONFIGURACIÓN DEL JUEGO
const config = {
  type: Phaser.AUTO,         // Phaser elige automáticamente WebGL o Canvas
  width: 800,
  height: 400,
  backgroundColor: '#000',
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 600 }, // gravedad hacia abajo
      debug: false          // poner en true si se quieren ver las hitboxes
    }
  },
  scene: {
    preload: preload,
    create: create,
    update: update
  }
};
 
const game = new Phaser.Game(config);
 
//  VARIABLES 
let jugador;
let plataformas;
let meta;
let cursores;
let textoEstado;
let juegoTerminado = false;
let enSuelo = false;
 
//  PRELOAD — Cargar todos los recursos antes de empezar
function preload() {
  this.load.on('loaderror', function(file) {
    console.log('Error cargando:', file.src);
  });

  this.load.on('complete', function() {
    console.log('Todo cargado OK');
  });

  this.load.spritesheet('tiles', 'assets/images/monochrome_tilemap_packed.png', {
    frameWidth: 16,
    frameHeight: 16
  });

  this.load.spritesheet('jugador', 'assets/images/monochrome_tilemap_packed_Character.png', {
    frameWidth: 16,
    frameHeight: 16
  });
}
 
//  CREATE — Crear el escenario y los objetos del juego
function create() {
 
  // --- FONDO: texto de instrucciones arriba ---
  textoEstado = this.add.text(10, 10, '← → para moverse   ↑ para saltar   ¡Llega a la meta!', {
    fontSize: '11px',
    fill: '#ffffff',
    alpha: 0.7
  });
 
  //  PLATAFORMAS (grupo estático = no se mueven, tienen física)
  plataformas = this.physics.add.staticGroup();
 
  // -- Suelo principal --
  // Tile frame 0 = primer tile del tileset (bloque sólido)
  // Creamos una fila de bloques a lo largo del suelo
  for (let x = 0; x < 800; x += 16) {
    plataformas.create(x + 8, 392, 'tiles', 1);  // fila inferior
    plataformas.create(x + 8, 408, 'tiles', 1);  // segunda fila (relleno)
  }
 
  // -- Plataformas elevadas --
  crearPlataforma(this, 100, 300, 5);   // plataforma izquierda (5 bloques)
  crearPlataforma(this, 280, 240, 4);   // plataforma central-izq
  crearPlataforma(this, 450, 180, 4);   // plataforma central
  crearPlataforma(this, 620, 260, 4);   // plataforma derecha
  crearPlataforma(this, 720, 140, 3);   // plataforma alta final
 
  //  JUGADOR
  jugador = this.physics.add.sprite(50, 340, 'jugador', 0);
  jugador.setScale(2);                      // lo hacemos más grande (x2)
  jugador.setBounce(0.05);                  // pequeño rebote al caer
  jugador.setCollideWorldBounds(true);      // no sale de la pantalla
 
  //  ANIMACIONES DEL PERSONAJE
  // Quieto: usa solo el frame 0
  this.anims.create({
    key: 'quieto',
    frames: [{ key: 'jugador', frame: 0 }],
    frameRate: 1
  });
 
  // Caminar: frames 0, 1, 2 (primera fila del spritesheet)
  this.anims.create({
    key: 'caminar',
    frames: this.anims.generateFrameNumbers('jugador', { start: 0, end: 2 }),
    frameRate: 8,
    repeat: -1   // se repite en bucle
  });
 
  // Saltar: frame 6 (segunda fila)
  this.anims.create({
    key: 'saltar',
    frames: [{ key: 'jugador', frame: 6 }],
    frameRate: 1
  });
 
  //  META (bandera al final del nivel)
  meta = this.physics.add.staticSprite(762, 108, 'tiles', 20);
  meta.setScale(2.5);
 
  // Texto de meta
  this.add.text(735, 85, 'META', {
    fontSize: '10px',
    fill: '#ffff00'
  });
 
  //  COLISIONES
  // El jugador colisiona con las plataformas (no las atraviesa)
  this.physics.add.collider(jugador, plataformas);
 
  // Cuando el jugador toca la meta → función ganar()
  this.physics.add.overlap(jugador, meta, ganar, null, this);
 
  //  CONTROLES DE TECLADO
  cursores = this.input.keyboard.createCursorKeys();
 
  //  DECORACIÓN DE FONDO (opcional, tiles del tileset)
  // Algunas nubes/decoraciones en el fondo con baja opacidad
  this.add.image(200, 100, 'tiles', 40).setScale(2).setAlpha(0.2);
  this.add.image(500, 60, 'tiles', 40).setScale(2).setAlpha(0.2);
  this.add.image(650, 90, 'tiles', 40).setScale(2).setAlpha(0.2);
}
 
//  UPDATE — Se ejecuta ~60 veces por segundo (bucle del juego)
function update() {
  // Si el juego terminó, no hacemos nada más
  if (juegoTerminado) return;
 
  //  MOVIMIENTO HORIZONTAL
  if (cursores.left.isDown) {
    jugador.setVelocityX(-220);
    jugador.setFlipX(true);           // girar sprite hacia la izquierda
    jugador.anims.play('caminar', true);
 
  } else if (cursores.right.isDown) {
    jugador.setVelocityX(220);
    jugador.setFlipX(false);          // sprite mirando a la derecha
    jugador.anims.play('caminar', true);
 
  } else {
    // Sin tecla pulsada: parar
    jugador.setVelocityX(0);
    jugador.anims.play('quieto');
  }
 
  //  SALTO
  // Solo puede saltar si está tocando el suelo
  enSuelo = jugador.body.blocked.down;
 
  if (cursores.up.isDown && enSuelo) {
    jugador.setVelocityY(-380);       // impulso hacia arriba
    jugador.anims.play('saltar');
  }
 
  // Mientras está en el aire, mostrar animación de salto
  if (!enSuelo) {
    jugador.anims.play('saltar', true);
  }
}
 
//  FUNCIÓN AUXILIAR: crear una plataforma de N bloques
function crearPlataforma(scene, x, y, numBloques) {
  for (let i = 0; i < numBloques; i++) {
    plataformas.create(x + i * 16, y, 'tiles', 1);
  }
}
 
//  FUNCIÓN GANAR — se llama al tocar la meta
function ganar(jugador, meta) {
  juegoTerminado = true;
 
  // Parar al jugador
  jugador.setVelocityX(0);
  jugador.setVelocityY(0);
  jugador.anims.play('quieto');
 
  // Mostrar mensaje de victoria con fondo semitransparente
  const escena = jugador.scene;
 
  // Rectángulo oscuro de fondo
  const bg = escena.add.rectangle(400, 200, 400, 120, 0x000000, 0.75);
 
  // Texto de victoria
  escena.add.text(400, 175, '🎉 ¡HAS GANADO! 🎉', {
    fontSize: '28px',
    fill: '#ffff00',
    fontStyle: 'bold'
  }).setOrigin(0.5);
 
  escena.add.text(400, 220, 'Pulsa F5 para jugar de nuevo', {
    fontSize: '14px',
    fill: '#ffffff'
  }).setOrigin(0.5);
}
