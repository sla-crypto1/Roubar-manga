import * as THREE from 'three';

// --- CONFIGURAÇÃO DA CENA ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87CEEB); 
scene.fog = new THREE.Fog(0x87CEEB, 10, 50);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

// --- LUZES ---
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);

const sunLight = new THREE.DirectionalLight(0xffffff, 1);
sunLight.position.set(10, 20, 10);
sunLight.castShadow = true;
scene.add(sunLight);

// --- CENÁRIO (CHÃO E ÁRVORE SIMPLIFICADA) ---
const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(100, 100),
    new THREE.MeshStandardMaterial({ color: 0x3d9940 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// Criar uma mangueira visual básica
function createTree(x, z) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 4), new THREE.MeshStandardMaterial({color: 0x5d4037}));
    trunk.position.set(x, 2, z);
    trunk.castShadow = true;
    
    const leaves = new THREE.Mesh(new THREE.SphereGeometry(3, 8, 8), new THREE.MeshStandardMaterial({color: 0x1b5e20}));
    leaves.position.set(x, 5, z);
    leaves.castShadow = true;
    
    scene.add(trunk, leaves);
}
createTree(0, -5); // Mangueira principal

// --- JOGADOR ---
const playerGroup = new THREE.Group();
const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 1, 4, 8), new THREE.MeshStandardMaterial({ color: 0x2196F3 }));
body.position.y = 0.9;
playerGroup.add(body);
playerGroup.position.set(0, 0, 5);
scene.add(playerGroup);

// --- LÓGICA DE MOVIMENTO ---
let moveData = { x: 0, y: 0 };
let currentSpeed = 0.12;
let mangaCount = 0;

// Configurar Joystick
const manager = nipplejs.create({
    zone: document.getElementById('joystick-zone'),
    mode: 'static',
    position: { left: '80px', bottom: '80px' },
    color: 'white'
});

manager.on('move', (evt, data) => {
    moveData.x = data.vector.x;
    moveData.y = data.vector.y;
});

manager.on('end', () => {
    moveData.x = 0;
    moveData.y = 0;
});

// Botões Mobile
const btnRun = document.getElementById('btn-run');
btnRun.addEventListener('touchstart', () => currentSpeed = 0.25);
btnRun.addEventListener('touchend', () => currentSpeed = 0.12);

const btnGrab = document.getElementById('btn-grab');
btnGrab.addEventListener('touchstart', () => tryGrabManga());

// --- SISTEMA GACHA (SORTEIO) ---
const MANGA_TYPES = [
    { name: "Caroço de Manga", rarity: "Comum", color: "#8B4513", chance: 500 },
    { name: "Manga Verde", rarity: "Rara", color: "#32CD32", chance: 100 },
    { name: "Manga Rosa", rarity: "Mítica", color: "#FF69B4", chance: 10 },
    { name: "Manga OG (Pimenta e Sal)", rarity: "LENDA", color: "#FFD700", chance: 1 }
];

function tryGrabManga() {
    // Verifica distância da árvore (exemplo simples)
    const dist = playerGroup.position.distanceTo(new THREE.Vector3(0, 0, -5));
    
    if (dist < 4) {
        const sorted = sortear();
        mangaCount++;
        document.getElementById('manga-count').innerText = mangaCount;
        showPopup(sorted);
    }
}

function sortear() {
    const pool = [];
    MANGA_TYPES.forEach(m => { for(let i=0; i<m.chance; i++) pool.push(m); });
    return pool[Math.floor(Math.random() * pool.length)];
}

function showPopup(manga) {
    const popup = document.getElementById('manga-popup');
    const nameEl = document.getElementById('manga-name');
    const rarityEl = document.getElementById('manga-rarity');
    
    nameEl.innerText = manga.name;
    nameEl.style.color = manga.color;
    rarityEl.innerText = manga.rarity;
    rarityEl.style.color = "#fff";
    
    popup.style.display = 'block';
    setTimeout(() => popup.style.display = 'none', 1500);
}

// --- LOOP DE RENDERIZAÇÃO ---
function update() {
    if (moveData.x !== 0 || moveData.y !== 0) {
        // Mover jogador baseado no joystick
        playerGroup.position.x += moveData.x * currentSpeed;
        playerGroup.position.z -= moveData.y * currentSpeed;
        
        // Rotacionar jogador para a direção do movimento
        const angle = Math.atan2(moveData.x, moveData.y);
        playerGroup.rotation.y = angle;
    }

    // Câmera segue suave
    const cameraTarget = new THREE.Vector3(playerGroup.position.x, playerGroup.position.y + 6, playerGroup.position.z + 10);
    camera.position.lerp(cameraTarget, 0.1);
    camera.lookAt(playerGroup.position);

    renderer.render(scene, camera);
    requestAnimationFrame(update);
}

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

update();
