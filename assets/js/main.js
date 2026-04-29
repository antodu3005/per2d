import * as THREE from 'three';
import Stats from 'three/addons/libs/stats.module.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { GUI } from 'three/addons/libs/lil-gui.module.min.js';

// --- NUEVAS IMPORTACIONES PARA EL EFECTO BLOOM ---
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// Variables globales
let camera, scene, renderer, stats, object, loader, guiMorphsFolder;
let mixer;
let sound; 
let composer; // Nueva variable para el post-procesamiento

const animationsMap = {};
let activeAction, previousAction;

const manager = new THREE.LoadingManager();
const clock = new THREE.Clock();

const params = {
    asset: 'DancingTwerk',
    bloomStrength: 0.8 // Control del brillo desde el menú
};

const assets = [
    'DancingTwerk',
    'SwingToLand',
    'LowCrawl',
    'ThrillerPart3',
    'RobotHipHopDance'
];

const keyMap = {
    '1': 'DancingTwerk',
    '2': 'SwingToLand',
    '3': 'LowCrawl',
    '4': 'ThrillerPart3',
    '5': 'RobotHipHopDance'
};

init();

function init() {
    const container = document.createElement('div');
    container.id = 'canvas-container';
    document.body.appendChild(container);

    camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 1, 2000);
    camera.position.set(100, 200, 300);

    scene = new THREE.Scene();

    // --- FONDO 360 ---
    const envLoader = new THREE.TextureLoader(manager);
    const envTexture = envLoader.load('./assets/img/entorno.jpg');
    envTexture.mapping = THREE.EquirectangularReflectionMapping;
    envTexture.colorSpace = THREE.SRGBColorSpace;
    scene.background = envTexture;
    scene.environment = envTexture;

    // --- 1. SOMBRAS DINÁMICAS MEJORADAS ---
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x444444, 2);
    hemiLight.position.set(0, 200, 0);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 4);
    dirLight.position.set(150, 200, 150);
    dirLight.castShadow = true;
    dirLight.shadow.camera.top = 200;
    dirLight.shadow.camera.bottom = -200;
    dirLight.shadow.camera.left = -200;
    dirLight.shadow.camera.right = 200;
    dirLight.shadow.camera.near = 0.1;
    dirLight.shadow.camera.far = 1000;
    dirLight.shadow.mapSize.width = 2048; // Alta resolución de sombra
    dirLight.shadow.mapSize.height = 2048;
    scene.add(dirLight);

    // --- CONFIGURACIÓN DEL SUELO Y TEXTURA ---
    const textureLoader = new THREE.TextureLoader(manager);
    const groundTexture = textureLoader.load('./assets/img/piso.jpg');
    groundTexture.wrapS = THREE.RepeatWrapping;
    groundTexture.wrapT = THREE.RepeatWrapping;
    groundTexture.repeat.set(25, 25); 
    groundTexture.colorSpace = THREE.SRGBColorSpace; 

    const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(2000, 2000),
        new THREE.MeshStandardMaterial({ 
            color: 0x888888, 
            map: groundTexture, 
            roughness: 0.2, // Hace el piso ligeramente reflectante
            metalness: 0.1
        })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.receiveShadow = true; // El piso recibe las sombras
    scene.add(mesh);

    loader = new FBXLoader(manager);
    loadBaseAndAnimations();

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setAnimationLoop(animate);
    
    // Activar sombras suaves en el renderizador
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ReinhardToneMapping; // Ayuda con el brillo del Bloom
    container.appendChild(renderer.domElement);

    // --- 3. POST-PROCESAMIENTO (BLOOM) ---
    const renderScene = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 1.5, 0.4, 0.85);
    bloomPass.threshold = 0.2;
    bloomPass.strength = params.bloomStrength; // Intensidad del brillo
    bloomPass.radius = 0.5;
    const outputPass = new OutputPass();

    composer = new EffectComposer(renderer);
    composer.addPass(renderScene);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);

    // --- 2. CONTROLES DE CÁMARA MEJORADOS ---
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 100, 0);
    controls.enableDamping = true; // Movimiento más suave
    controls.dampingFactor = 0.05;
    
    // LÍMITES DE LA CÁMARA
    controls.minDistance = 100; // No dejar que se acerque demasiado
    controls.maxDistance = 600; // No dejar que se aleje demasiado al infinito
    controls.maxPolarAngle = Math.PI / 2 - 0.05; // Bloquea la cámara para no ir por debajo del suelo
    controls.update();

    window.addEventListener('resize', onWindowResize);
    document.addEventListener('keydown', onKeyDown);

    stats = new Stats();
    container.appendChild(stats.dom);

    // --- INTERFAZ LIL-GUI ---
    const gui = new GUI();
    window.guiControl = gui.add(params, 'asset', assets).onChange(function (value) {
        fadeToAction(value);
    });
    gui.add(params, 'bloomStrength', 0.0, 3.0).name('Brillo Neón').onChange(function (value) {
        bloomPass.strength = Number(value);
    });

    // --- CONFIGURACIÓN DE LA MÚSICA ---
    const listener = new THREE.AudioListener();
    camera.add(listener);
    sound = new THREE.Audio(listener);
    const audioLoader = new THREE.AudioLoader(manager);
    
    audioLoader.load('./assets/audio/musica.mp3', function(buffer) {
        sound.setBuffer(buffer);
        sound.setLoop(true); 
        sound.setVolume(0.4); 
    });

    const musicBtn = document.getElementById('music-btn');
    const musicText = document.getElementById('music-text');
    
    if (musicBtn) {
        musicBtn.addEventListener('click', () => {
            if (sound.isPlaying) {
                sound.pause();
                musicBtn.classList.remove('playing');
                musicText.innerText = 'Play Music';
                musicBtn.querySelector('i').className = 'fa-solid fa-music';
            } else {
                sound.play();
                musicBtn.classList.add('playing');
                musicText.innerText = 'Pause Music';
                musicBtn.querySelector('i').className = 'fa-solid fa-pause';
            }
        });
    }
}

function loadBaseAndAnimations() {
    const baseModelPath = './assets/jsm/models/DancingTwerk.fbx';

    loader.load(baseModelPath, function (group) {
        object = group;
        object.scale.set(1, 1, 1); 

        object.traverse(function (child) {
            if (child.isMesh) {
                child.castShadow = true; // El modelo proyecta sombra
                child.receiveShadow = true; // El modelo también puede recibir sombra
                
                // Si el modelo tiene materiales, aumentamos un poco el brillo para el Bloom
                if (child.material) {
                    child.material.needsUpdate = true;
                }
            }
        });

        scene.add(object);

        mixer = new THREE.AnimationMixer(object);
        
        if (object.animations && object.animations.length) {
            const clip = object.animations[0];
            const action = mixer.clipAction(clip);
            animationsMap['DancingTwerk'] = action; 
            activeAction = action;
            action.play();
        }

        assets.forEach(animName => {
            if (animName !== 'DancingTwerk') { 
                const animPath = `./assets/jsm/models/${animName}.fbx`;
                loader.load(animPath, function (animGroup) {
                    if (animGroup.animations && animGroup.animations.length) {
                        const clip = animGroup.animations[0];
                        clip.tracks.forEach(track => {
                            track.name = track.name.replace(/.*mixamorig/, 'mixamorig');
                        });
                        const action = mixer.clipAction(clip);
                        animationsMap[animName] = action;
                    }
                }, undefined, function(e) {});
            }
        });
    });
}

function fadeToAction(name, duration = 0.5) {
    previousAction = activeAction;
    activeAction = animationsMap[name];

    if (previousAction !== activeAction && activeAction) {
        if (previousAction) {
            previousAction.fadeOut(duration);
        }
        activeAction
            .reset()
            .setEffectiveTimeScale(1)
            .setEffectiveWeight(1)
            .fadeIn(duration)
            .play();
    }
}

function onKeyDown(event) {
    const key = event.key;
    if (keyMap[key] && animationsMap[keyMap[key]]) {
        const animName = keyMap[key];
        fadeToAction(animName);
        params.asset = animName;
        window.guiControl.updateDisplay(); 
    }
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight); // Actualizar composer al redimensionar
}

function animate() {
    const delta = clock.getDelta();
    if (mixer) mixer.update(delta);
    
    // IMPORTANTE: Ahora usamos composer.render() en lugar de renderer.render()
    composer.render();
    
    stats.update();
}