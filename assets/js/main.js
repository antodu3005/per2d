import * as THREE from 'three';
import Stats from 'three/addons/libs/stats.module.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { GUI } from 'three/addons/libs/lil-gui.module.min.js';

// Variables globales
let camera, scene, renderer, stats, object, loader, guiMorphsFolder;
let mixer;

// Variables para el control de la transición suave
const animationsMap = {};
let activeAction, previousAction;

const manager = new THREE.LoadingManager();
const clock = new THREE.Clock();

const params = {
    asset: 'DancingTwerk' 
};

const assets = [

    'DancingTwerk',       // 1
    'SwingToLand',        // 2
    'LowCrawl',           // 3
    'ThrillerPart3',      // 4
    'RobotHipHopDance'    // 5
];

// Mapa de teclas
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
    // --- NUEVO FONDO 360 ---
    const envLoader = new THREE.TextureLoader(manager);
    const envTexture = envLoader.load('./assets/img/entorno.jpg');
    
    // Le decimos a Three.js que es una imagen de 360 grados
    envTexture.mapping = THREE.EquirectangularReflectionMapping;
    envTexture.colorSpace = THREE.SRGBColorSpace;
    
    // Aplicamos la textura como fondo del cielo
    scene.background = envTexture;
    
    // Opcional: También hace que la iluminación del entorno afecte al modelo
    scene.environment = envTexture;

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x444444, 5);
    hemiLight.position.set(0, 200, 0);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 5);
    dirLight.position.set(0, 200, 100);
    dirLight.castShadow = true;
    dirLight.shadow.camera.top = 180;
    dirLight.shadow.camera.bottom = -100;
    dirLight.shadow.camera.left = -120;
    dirLight.shadow.camera.right = 120;
    scene.add(dirLight);

    // 1. Creamos el cargador de texturas
const textureLoader = new THREE.TextureLoader(manager);

// 2. Cargamos la imagen de tu carpeta (asegúrate de que exista piso.jpg en assets/img/)
const groundTexture = textureLoader.load('./assets/img/piso.jpg');

// 3. Le decimos que la textura se repita como un patrón (mosaico)
groundTexture.wrapS = THREE.RepeatWrapping;
groundTexture.wrapT = THREE.RepeatWrapping;
groundTexture.repeat.set(25, 25); // Si la textura se ve muy grande, sube estos números
groundTexture.colorSpace = THREE.SRGBColorSpace; // Mejora la visualización del color

// 4. Creamos el suelo aplicando la textura al material
const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2000, 2000),
    new THREE.MeshPhongMaterial({ 
        color: 0xffffff, // IMPORTANTE: Blanco para no alterar los colores de tu imagen
        map: groundTexture, // Aquí aplicamos la imagen
        depthWrite: false 
    })
);
mesh.rotation.x = -Math.PI / 2;
mesh.receiveShadow = true;
scene.add(mesh);
    

    const grid = new THREE.GridHelper(2000, 20, 0x000000, 0x000000);
    grid.material.opacity = 0.2;
    grid.material.transparent = true;
    scene.add(grid);

    loader = new FBXLoader(manager);
    loadBaseAndAnimations();

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setAnimationLoop(animate);
    renderer.shadowMap.enabled = true;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 100, 0);
    controls.update();

    window.addEventListener('resize', onWindowResize);
    document.addEventListener('keydown', onKeyDown);

    stats = new Stats();
    container.appendChild(stats.dom);

    const gui = new GUI();
    window.guiControl = gui.add(params, 'asset', assets).onChange(function (value) {
        fadeToAction(value);
    });

    guiMorphsFolder = gui.addFolder('Morphs').hide();
}

function loadBaseAndAnimations() {
    // --- AQUÍ ESTÁ EL CAMBIO CLAVE ---
    // Ahora el modelo base (el que tiene la textura/piel) es el DancingTwerk
    const baseModelPath = './assets/jsm/models/DancingTwerk.fbx';

    loader.load(baseModelPath, function (group) {
        object = group;
        object.scale.set(1, 1, 1); 

        object.traverse(function (child) {
            if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
            }
        });

        scene.add(object);

        mixer = new THREE.AnimationMixer(object);
        
        // Configuramos la animación base (que ahora es el Twerk)
        if (object.animations && object.animations.length) {
            const clip = object.animations[0];
            const action = mixer.clipAction(clip);
            animationsMap['DancingTwerk'] = action; 
            
            activeAction = action;
            action.play();
        }

        // Cargar el resto de animaciones
        assets.forEach(animName => {
            // Saltamos el Twerk porque ya lo cargamos como base
            if (animName !== 'DancingTwerk') { 
                const animPath = `./assets/jsm/models/${animName}.fbx`;
                loader.load(animPath, function (animGroup) {
                    if (animGroup.animations && animGroup.animations.length) {
                        const clip = animGroup.animations[0];
                        
                        // Limpiador de huesos para que no se deforme al cambiar de animación
                        clip.tracks.forEach(track => {
                            track.name = track.name.replace(/.*mixamorig/, 'mixamorig');
                        });

                        const action = mixer.clipAction(clip);
                        animationsMap[animName] = action;
                    }
                }, undefined, function(e) {
                    console.error("No se encontró la animación: " + animPath, e);
                });
            }
        });

    }, undefined, (error) => {
        alert("¡ERROR! No se pudo cargar el archivo: " + baseModelPath + "\n\nRevisa la ruta.");
        console.error(error);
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
}

function animate() {
    const delta = clock.getDelta();
    if (mixer) mixer.update(delta);
    renderer.render(scene, camera);
    stats.update();
}